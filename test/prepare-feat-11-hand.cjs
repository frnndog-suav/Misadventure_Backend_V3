// T-217 — preparador das campanhas do aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" (padrão de `prepare-feat-42.cjs`).
//   node test/prepare-feat-11-hand.cjs content           copia as fixtures para uma pasta temporária com as cartas Aprimoradas de teste
//   node test/prepare-feat-11-hand.cjs campaigns [nomes] cria as campanhas pela API e monta mão, inventário, Vigor e ouro no save
//   node test/prepare-feat-11-hand.cjs snapshot <id>     lê a linha da campanha sem passar pela API
// Mesmas cartas dos e2e (index.hand-effects.controller.e2e-spec.ts, D-220 f).
/* global require, module, process, __dirname, console, fetch, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { cp, mkdtemp, readFile, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { config } = require('dotenv')
const { Client } = require('pg')

const POTION = 'fixture.healing-potion'
const SPARK = 'fixture.spark-enhanced'
const CHAIN = 'fixture.chain-enhanced'
const WATCH = 'fixture.watch-enhanced'
const STRENGTH = 'fixture.strength-basic'

const effect = (override) => ({
  text: 'Gaste 1 de Vigor: ganhe 5 moedas de ouro.',
  trigger: null,
  cost: [{ kind: 'spendVigor', amount: 1 }],
  activation: [{ kind: 'gainGold', amount: 5 }],
  duration: { kind: 'immediate' },
  mark: null,
  ...override,
})

async function prepareContent() {
  const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-11-hand-'))
  await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
  const file = join(root, 'fixture', 'attribute.json')
  const cards = JSON.parse(await readFile(file, 'utf8'))
  const shell = {
    flavorText: null,
    rarity: 'uncommon',
    attributeKind: 'enhanced',
    attributeArt: 'exclusive',
    attributes: ['strength'],
  }
  const base = {}
  cards.push(
    { ...shell, ...base, id: SPARK, name: 'Fagulha', effects: [effect()] },
    {
      ...shell,
      ...base,
      id: CHAIN,
      name: 'Corrente',
      effects: [
        effect({
          text: 'Descarte 1 carta: ganhe 5 moedas de ouro.',
          cost: [
            {
              kind: 'discardFromHand',
              requirements: [{ attribute: 'any', count: 1 }],
              excludeAttributes: [],
              constraint: 'none',
              random: false,
            },
          ],
        }),
      ],
    },
    {
      ...shell,
      ...base,
      id: WATCH,
      name: 'Vigia',
      effects: [
        effect({
          text: 'Ao entrar nesta zona, gaste 1 de Vigor: ganhe 5 moedas.',
          trigger: { kind: 'onEnterThisZone' },
        }),
      ],
    }
  )
  await writeFile(file, JSON.stringify(cards, null, 2))
  console.log(root)
}

// `hand` e `inventory` montados no save; Vigor 20 e ouro 0 em todas.
const scenarios = [
  { key: 'so-mao', hand: [SPARK], inventory: [] },
  { key: 'mao-e-inventario', hand: [SPARK], inventory: [POTION, POTION] },
  { key: 'duas-copias-spark', hand: [SPARK, SPARK], inventory: [] },
  { key: 'corrente-uma', hand: [CHAIN], inventory: [] },
  { key: 'corrente-duas', hand: [CHAIN, CHAIN], inventory: [] },
  { key: 'basica', hand: [STRENGTH], inventory: [] },
  { key: 'gatilho', hand: [WATCH], inventory: [] },
]

function seed(state, scenario) {
  const { player } = state.members[0]
  delete player.handCopies
  Object.assign(player, {
    hand: scenario.hand,
    discard: [],
    inventory: scenario.inventory.length
      ? [{ cardId: scenario.inventory[0], quantity: scenario.inventory.length }]
      : [],
    vigor: 20,
    gold: 0,
  })
}

function loadDatabaseUrl() {
  config({ path: '.env.test', quiet: true })
  config({ path: '.env', quiet: true })
  assert(process.env.DATABASE_URL, 'DATABASE_URL ausente.')
  const { host, pathname } = new URL(process.env.DATABASE_URL)
  console.error(`Banco usado: ${host}${pathname}`)
}

async function prepareCampaigns(keys) {
  for (const key of keys)
    assert(
      scenarios.some((s) => s.key === key),
      `Campanha desconhecida: ${key}`
    )
  const selected = keys.length
    ? scenarios.filter((s) => keys.includes(s.key))
    : scenarios
  loadDatabaseUrl()
  const base = process.env.FEAT11_API_URL ?? 'http://localhost:3333'
  async function api(path, body) {
    const response = await fetch(new URL(path, base), {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.ok)
      throw new Error(
        `${path}: ${response.status} ${(await response.text()).slice(0, 500)}`
      )
    return response.json()
  }
  await api('/health')
  for (const id of [SPARK, CHAIN, WATCH]) await api(`/catalog/cards/${id}`)

  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    for (const scenario of selected) {
      const { id } = await api('/parties', {
        name: `T-217 — ${scenario.key}`,
        characterName: 'Lia',
        playerClass: 'warrior',
      })
      const path = `/parties/${id}`
      await api(`${path}/session`, {})
      const {
        rows: [row],
      } = await db.query('select state from parties where id = $1', [id])
      assert(row, 'A API e o preparador precisam usar o mesmo banco.')
      seed(row.state, scenario)
      await db.query('update parties set state = $1 where id = $2', [
        row.state,
        id,
      ])
      const party = await api(path)
      const [{ id: memberId, player }] = party.members
      console.log(
        JSON.stringify({
          scenario: scenario.key,
          id,
          memberId,
          hand: player.hand,
          activatableEffects: player.activatableEffects,
          availableActions: player.availableActions,
        })
      )
    }
  } finally {
    await db.end()
  }
}

async function readSnapshot(id) {
  assert(id, 'Informe o ID da campanha.')
  loadDatabaseUrl()
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    const {
      rows: [row],
    } = await db.query('select state, saved_at from parties where id = $1', [
      id,
    ])
    assert(row, 'Campanha não encontrada.')
    const { hand, discard, gold, vigor } = row.state.members[0].player
    console.log(
      JSON.stringify({ savedAt: row.saved_at, hand, discard, gold, vigor })
    )
  } finally {
    await db.end()
  }
}

async function main() {
  if (process.argv[2] === 'content') return prepareContent()
  if (process.argv[2] === 'campaigns')
    return prepareCampaigns(process.argv.slice(3))
  if (process.argv[2] === 'snapshot') return readSnapshot(process.argv[3])
  throw new Error('Use content, campaigns ou snapshot <id>.')
}

module.exports = { scenarios, seed }

if (require.main === module)
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
