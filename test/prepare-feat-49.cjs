// T-245 — preparador dos cenários da FEAT-49 (padrão de `prepare-feat-48.cjs`).
//   node test/prepare-feat-49.cjs content  copia as fixtures para uma pasta temporária, com as
//     coleções e dimensões dos cenários, e a imprime
//   node test/prepare-feat-49.cjs saves    grava no banco os saves S1 a S6 (repetir os regrava)
// `saves` precisa da API no ar com o conteúdo acima. API: `API_URL` (padrão http://localhost:3333).
/* global require, module, process, __dirname, console, fetch, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { cp, mkdir, mkdtemp, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { config } = require('dotenv')
const { Client } = require('pg')

// Uma coleção tem no máximo uma Carta de Dimensão, então duas se chamam "Ártico".
const FEAT_49_COLLECTIONS = [
  { id: 'arctic', name: 'Ártico' },
  { id: 'arctic-peak', name: 'Ártico' },
  { id: 'woods', name: 'Bosque' },
]
const FEAT_49_DIMENSIONS = [
  { id: 'arctic.valley', collectionId: 'arctic', name: 'Vale' },
  { id: 'arctic-peak.peak', collectionId: 'arctic-peak', name: 'Cume' },
  { id: 'woods.abyss', collectionId: 'woods', name: 'Abismo' },
]

// Milissegundos diferentes no mesmo segundo: S2 e S3 empatam em 90 s.
const FEAT_49_SAVES = [
  {
    name: 'Ordem 1',
    minute: 1,
    dimension: 'arctic.valley',
    members: ['Bia', 'Zeca'],
    round: 2,
    elapsedMs: 600_000,
    completed: 10,
  },
  {
    name: 'Ordem 2',
    minute: 2,
    dimension: 'woods.abyss',
    members: ['Ávila'],
    round: 10,
    elapsedMs: 90_900,
    completed: 2,
  },
  {
    name: 'Ordem 3',
    minute: 3,
    dimension: 'arctic-peak.peak',
    members: ['bia', 'Ana'],
    round: 2,
    elapsedMs: 90_100,
    completed: 0,
  },
  // Congelados: rodada e tempo guardados não podem entrar na ordem.
  {
    name: 'Ordem 4',
    minute: 4,
    dimension: 'arctic.valley',
    members: ['Caio'],
    round: 1,
    elapsedMs: 5_000,
    completed: 2,
    frozen: true,
  },
  {
    name: 'Ordem 5',
    minute: 4,
    dimension: 'woods.abyss',
    members: ['Caio'],
    round: 99,
    elapsedMs: 900_000,
    completed: 2,
    frozen: true,
  },
  {
    name: 'Outro',
    minute: 5,
    dimension: 'woods.abyss',
    members: ['Davi'],
    round: 1,
    elapsedMs: 0,
    completed: 0,
  },
]

/** `block` 0 = saves (S4 antes de S5); 1 a 6 = membros do save. */
const feat49Uuid = (block, n) =>
  `00000000-0000-4000-8000-${String(block * 100 + n).padStart(12, '0')}`

const savedAtOf = ({ minute }) => `2026-12-27T10:0${minute}:00.000Z`

const completedOf = ({ completed }) =>
  Array.from({ length: completed }, (_, n) => ({
    dimensionCardId: `past.dimension-${n}`,
    name: `Passada ${n}`,
    completedAt: '2026-12-01T10:00:00.000Z',
  }))

/** As três coleções dos cenários, cada uma com uma cidade e a sua dimensão. */
async function prepareFeat49Content(root) {
  for (const { id, name } of FEAT_49_COLLECTIONS) {
    await mkdir(join(root, id))
    const write = (file, value) =>
      writeFile(join(root, id, `${file}.json`), JSON.stringify(value))
    await write('collection', { name })
    await write('zone', [
      {
        id: `${id}.city`,
        title: `Porto de ${name}`,
        location: 'Costa',
        zoneType: 'urban',
        connectionArrows: 4,
        arrowLayout: null,
        zoneActions: ['startEvent', 'useVault', 'saveRespawnPoint'],
        effects: [],
      },
    ])
    await write(
      'dimension',
      FEAT_49_DIMENSIONS.filter((card) => card.collectionId === id).map(
        (card) => ({
          id: card.id,
          name: card.name,
          flavorText: null,
          releaseOrder: 10 + FEAT_49_DIMENSIONS.indexOf(card),
          arrivalZoneTitle: `Porto de ${name}`,
          effects: [],
          status: 'published',
          rewardDecks: [],
        })
      )
    )
  }
}

/** O estado de um grupo recém-criado com os valores do save da tabela. */
function stateOf(template, save, block) {
  const [human] = template.members
  const members = save.members.map((characterName, position) => ({
    ...human,
    id: feat49Uuid(block, position + 1),
    characterName,
    kind: position === 0 ? 'human' : 'aiHelper',
  }))
  const turnOrder = members.map(({ id }) => id)
  return {
    ...template,
    members,
    hostMemberId: turnOrder[0],
    turnOrder,
    turn: { ...template.turn, round: save.round, memberId: turnOrder[0] },
    dimension: { ...template.dimension, dimensionCardId: save.dimension },
    playTime: { elapsedMs: save.elapsedMs, markedAt: null },
    ...(save.completed && { completedDimensions: completedOf(save) }),
  }
}

async function prepareSaves() {
  config({ path: '.env.test', quiet: true })
  config({ path: '.env', quiet: true })
  assert(process.env.DATABASE_URL, 'Defina DATABASE_URL com o banco da API.')
  const base = process.env.API_URL ?? 'http://localhost:3333'
  async function api(path, body) {
    const response = await fetch(
      new URL(path, base),
      body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    )
    const text = await response.text()
    assert(response.ok, `${path}: ${response.status} ${text.slice(0, 500)}`)
    return JSON.parse(text)
  }
  for (const { id } of FEAT_49_DIMENSIONS) await api(`/catalog/cards/${id}`)

  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    // O grupo criado pela API só empresta um estado válido e depois é apagado.
    const { id: templateId } = await api('/parties', {
      name: 'T-245 — modelo',
      characterName: 'Lia',
      playerClass: 'warrior',
    })
    const {
      rows: [template],
    } = await db.query('select state from parties where id = $1', [templateId])
    assert(template, 'A API e o preparador precisam usar o mesmo banco.')

    const ids = FEAT_49_SAVES.map((_, index) => feat49Uuid(0, index + 1))
    await db.query('delete from parties where id = any($1::uuid[])', [
      [templateId, ...ids],
    ])
    for (const [index, save] of FEAT_49_SAVES.entries()) {
      await db.query(
        `insert into parties (id, name, status, state, created_at, saved_at)
         values ($1, $2, $3, $4, $5, $5)`,
        [
          ids[index],
          save.name,
          save.frozen ? 'frozen' : 'idle',
          stateOf(template.state, save, index + 1),
          savedAtOf(save),
        ]
      )
      await api(`/parties/${ids[index]}`)
      console.log(JSON.stringify({ key: `S${index + 1}`, id: ids[index] }))
    }
    const filter =
      'q=ordem&savedFrom=2026-12-27T10:01:00Z&savedTo=2026-12-27T10:05:00Z'
    const { total } = await api(`/parties?${filter}`)
    assert.equal(total, 5, `${filter}: esperados os cinco saves.`)
    // O banco local pode ter outros saves com "ordem" no nome; nenhum é apagado.
    const all = await api('/parties?q=ordem')
    if (all.total !== 5)
      console.warn(`q=ordem traz ${all.total} saves; use ${filter}`)
  } finally {
    await db.end()
  }
}

async function main([command]) {
  if (command === 'content') {
    const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-49-'))
    await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
    await prepareFeat49Content(root)
    console.log(root.replaceAll('\\', '/'))
  } else if (command === 'saves') await prepareSaves()
  else throw new Error('Use content ou saves.')
}

module.exports = {
  FEAT_49_COLLECTIONS,
  FEAT_49_DIMENSIONS,
  FEAT_49_SAVES,
  completedOf,
  feat49Uuid,
  prepareFeat49Content,
  prepareSaves,
  savedAtOf,
}

if (require.main === module)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
