// Aditivo "Um inimigo por bloco" (CONTRATO v1.155), cenário 6: o save de antes da mudança.
//   node test/prepare-one-enemy-per-block.cjs content     copia as fixtures para uma pasta temporária e a imprime
//   node test/prepare-one-enemy-per-block.cjs save        cria o combate de Lobos Uivantes com um lobo ferido
//   node test/prepare-one-enemy-per-block.cjs show <id>   imprime o combate de um save, para comparar antes e depois
// O bloco continua com `count: 2`, como na fixture. API: `API_URL` (padrão http://localhost:3333).
/* global require, module, process, __dirname, console, fetch, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { cp, mkdtemp, readFile, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { Client } = require('pg')
const base = require('./prepare-feat-47.cjs')

const WOLVES = 'fixture.howling-wolves'

/** O Cajado de Ensaio da FEAT-47 e os desfechos com `steps`, sem os quais o evento não abre. */
async function writeContent(root) {
  await base.writeContent(root)
  const path = join(root, 'fixture', 'combatEvent.json')
  const cards = JSON.parse(await readFile(path, 'utf8'))
  const card = cards.find(({ id }) => id === WOLVES)
  card.goodOutcome.steps = []
  card.badOutcome.steps = []
  await writeFile(path, JSON.stringify(cards))
}

async function api(path, body) {
  const response = await fetch(
    new URL(path, process.env.API_URL ?? 'http://localhost:3333'),
    body && {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': randomUUID(),
      },
      body: JSON.stringify(body),
    }
  )
  const text = await response.text()
  assert(response.ok, `${path}: ${response.status} ${text.slice(0, 500)}`)
  return JSON.parse(text)
}

async function show(id) {
  const { combat } = await api(`/parties/${id}`)
  assert(combat, 'O save não tem combate em andamento.')
  return {
    id,
    cardEnemies: combat.card.enemies.map(({ name, count }) => ({
      name,
      count,
    })),
    enemies: combat.enemies.map(
      ({ id, blockIndex, copyIndex, health, vigor }) => ({
        id,
        blockIndex,
        copyIndex,
        health,
        vigor,
      })
    ),
    order: combat.order,
  }
}

async function save() {
  assert(process.env.DATABASE_URL, 'Defina DATABASE_URL com o banco da API.')
  await api(`/catalog/cards/${WOLVES}`)
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const { id } = await api('/parties', {
      name: 'Um inimigo por bloco — cenário 6',
      characterName: 'Lia',
      playerClass: 'warrior',
    })
    const {
      rows: [row],
    } = await db.query('select state from parties where id = $1', [id])
    assert(row, 'A API e o preparador precisam usar o mesmo banco.')
    base.seed(row.state, { event: WOLVES })
    await db.query('update parties set state = $1 where id = $2', [
      row.state,
      id,
    ])
    await api(`/parties/${id}/session`, {})
    const act = (body) => api(`/parties/${id}/actions`, body)
    const { combat } = await base.openCombat(act)
    await act(base.actionOf({ use: 'fixture.t47-hit-1' }, combat))
    return await show(id)
  } finally {
    await db.end()
  }
}

async function main([command, id]) {
  if (command === 'content') {
    const root = await mkdtemp(join(tmpdir(), 'misadventures-one-enemy-'))
    await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
    await writeContent(root)
    console.log(root.replaceAll('\\', '/'))
  } else if (command === 'save')
    console.log(JSON.stringify(await save(), null, 2))
  else if (command === 'show' && id)
    console.log(JSON.stringify(await show(id), null, 2))
  else throw new Error('Use content, save ou show <id>.')
}

module.exports = { writeContent }

if (require.main === module)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
