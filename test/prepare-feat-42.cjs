// T-202 — preparador das campanhas da FEAT-42 (padrão de `prepare-feat-18.cjs`).
//   node test/prepare-feat-42.cjs content           copia as fixtures para uma pasta temporária, com o inimigo de 200 de vida e a `fixture.plain-axe`
//   node test/prepare-feat-42.cjs campaigns [nomes] cria as campanhas pela API, grava o estado de combate e abre o combate (startEvent + revealEvent)
//   node test/prepare-feat-42.cjs snapshot <id>     lê a linha da campanha sem passar pela API
// Combate: Machado Rúnico em uso, mão com 2 `S` + 1 `D`, Vigor 10, inimigo com 200 de vida e RNG fixo.
// Script CommonJS do Node: globais e require declarados para o ESLint.
/* global require, module, process, __dirname, console, fetch, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { cp, mkdtemp, readFile, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { config } = require('dotenv')
const { Client } = require('pg')

const wolves = 'fixture.howling-wolves'
const runeAxe = 'fixture.rune-axe'
const plainAxe = 'fixture.plain-axe'
const strength = 'fixture.strength-basic'
const dexterity = 'fixture.dexterity-basic'

// Mesmo conteúdo dos e2e de T-200: um inimigo parado, de 200 de vida, e a mesma arma sem Amplificar.
async function prepareContent() {
  const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-42-'))
  await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
  const combatPath = join(root, 'fixture', 'combatEvent.json')
  const [card] = JSON.parse(await readFile(combatPath, 'utf8'))
  const [enemy] = card.enemies
  await writeFile(
    combatPath,
    JSON.stringify([
      {
        ...card,
        enemies: [
          {
            ...enemy,
            count: 1,
            health: 200,
            modifiers: {
              ...enemy.modifiers,
              attack: 0,
              defense: 0,
              evasion: 0,
              celerity: 0,
            },
          },
        ],
        goodOutcome: { text: 'Fim.', steps: [] },
        badOutcome: { text: 'Derrota.', steps: [] },
      },
    ])
  )
  const equipmentPath = join(root, 'fixture', 'equipment.json')
  const equipment = JSON.parse(await readFile(equipmentPath, 'utf8'))
  const rune = equipment.find(({ id }) => id === runeAxe)
  // Habilidades ficam na lista global (FEAT-43, D-208): a variação sem Amplificar
  // entra em `abilities.json`, como em `test/library-abilities.ts` (`addLibraryVariants`).
  const abilitiesPath = join(root, 'abilities.json')
  const abilities = JSON.parse(await readFile(abilitiesPath, 'utf8'))
  const base = abilities.find(
    ({ ability }) => ability.id === rune.abilityIds[0]
  )
  assert(base, `Habilidade ${rune.abilityIds[0]} fora da fixture.`)
  abilities.push({
    ...base,
    ability: { ...base.ability, id: 'plain-cleave', amplify: null },
  })
  await writeFile(abilitiesPath, JSON.stringify(abilities))
  equipment.push({
    ...rune,
    id: plainAxe,
    name: 'Machado Comum',
    abilityIds: ['plain-cleave'],
  })
  await writeFile(equipmentPath, JSON.stringify(equipment))
  console.log(root)
}

// `weapon`: arma em uso. As quatro campanhas começam no mesmo estado de combate.
const scenarios = [
  { key: 'opcao-e-recusas', weapon: runeAxe },
  { key: 'amplificado', weapon: runeAxe },
  { key: 'sem-amplificar', weapon: runeAxe },
  { key: 'sem-amplify', weapon: plainAxe },
]

function seed(saved, scenario) {
  saved.rngState = [0, 0, 0, 10]
  saved.eventDecks = [{ zoneType: 'urban', cards: [wolves], discard: [] }]
  // Como `withoutMarkets` dos e2e: o mercado não faz parte do cenário.
  delete saved.markets
  delete saved.marketPool
  for (const member of saved.members) {
    const { player } = member
    delete player.expansions
    delete player.handCopies
    Object.assign(player, {
      health: 18,
      vigor: 10,
      hand: [strength, strength, dexterity],
      equipment: { ...player.equipment, weapon: scenario.weapon },
      modifiers: { ...player.modifiers, accuracy: 500 },
    })
  }
}

function loadDatabaseUrl() {
  config({ path: '.env.test', quiet: true })
  config({ path: '.env', quiet: true })
  assert(
    process.env.DATABASE_URL,
    'DATABASE_URL ausente: defina no ambiente, no .env.test ou no .env.'
  )
  const { host, pathname } = new URL(process.env.DATABASE_URL)
  console.error(`Banco usado: ${host}${pathname}`)
}

async function prepareCampaigns(keys) {
  for (const key of keys)
    assert(
      scenarios.some((scenario) => scenario.key === key),
      `Campanha desconhecida: ${key}`
    )
  const selected = keys.length
    ? scenarios.filter((scenario) => keys.includes(scenario.key))
    : scenarios
  loadDatabaseUrl()
  const base = process.env.FEAT42_API_URL ?? 'http://localhost:3333'
  async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
    const response = await fetch(new URL(path, base), {
      method,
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
  await api(`/catalog/cards/${runeAxe}`)
  await api(`/catalog/cards/${plainAxe}`)
  // Um ponto de ação por vez, como nos e2e (o `startEvent` gasta o único ponto da vez).
  // O grupo guarda a configuração da criação; o laboratório volta ao valor anterior no fim.
  const { values: previousConfig } = await api('/lab/config')
  await api('/lab/config', { actionPointsPerTurn: 1 }, 'PATCH')

  const db = new Client({ connectionString: process.env.DATABASE_URL })
  try {
    await db.connect()
    for (const scenario of selected) {
      const { id } = await api('/parties', {
        name: `T-202 — ${scenario.key}`,
        characterName: 'Lia',
        playerClass: 'warrior',
      })
      const path = `/parties/${id}`
      const url = new URL(path, base).href
      try {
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
        const started = await api(`${path}/actions`, { type: 'startEvent' })
        const revealed = await api(`${path}/actions`, {
          type: 'revealEvent',
          encounterId: started.randomEventEncounter.id,
        })
        const { combat } = revealed
        const [{ id: memberId, player }] = revealed.members
        assert(combat, 'O combate não abriu.')
        assert.equal(player.vigor, 10, 'Vigor inicial')
        assert.equal(player.hand.length, 3, 'mão inicial')
        assert.equal(player.equipment.weapon, scenario.weapon, 'arma em uso')
        const copies = player.handCopies.map(({ cardId, copyId }) => ({
          cardId,
          copyId,
        }))
        console.log(
          JSON.stringify({
            scenario: scenario.key,
            id,
            url,
            memberId,
            combatId: combat.id,
            turnId: combat.turn.id,
            enemyId: combat.enemies[0].id,
            amplify: combat.abilities[0].amplify,
            strengthCopyIds: copies
              .filter(({ cardId }) => cardId === strength)
              .map(({ copyId }) => copyId),
            dexterityCopyId: copies.find(({ cardId }) => cardId === dexterity)
              ?.copyId,
          })
        )
      } catch (error) {
        throw new Error(`${scenario.key} (${url}): ${error.message}`)
      }
    }
  } finally {
    await db.end().catch(() => {})
    await api('/lab/config', previousConfig, 'PATCH')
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
    const { rngState, members } = row.state
    const { vigor, hand, attributeDiscardPile } = members[0].player
    console.log(
      JSON.stringify({
        savedAt: row.saved_at,
        rngState,
        vigor,
        hand,
        attributeDiscardPile,
      })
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
