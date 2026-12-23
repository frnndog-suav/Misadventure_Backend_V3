// T-236 — preparador dos cenários de combate da FEAT-47 (padrão de `prepare-feat-42.cjs`).
//   node test/prepare-feat-47.cjs content           copia as fixtures para uma pasta temporária, com três chefes de 100 de vida e o Cajado de Ensaio
//   node test/prepare-feat-47.cjs campaigns [nomes] cria as campanhas pela API, abre o combate de cada uma e imprime ids e ações
// O conteúdo com `phases` e `telegraphed: true` só existe na pasta temporária.
// Script CommonJS do Node: globais e require declarados para o ESLint.
/* global require, module, process, __dirname, console, fetch, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { cp, mkdtemp, readFile, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { config } = require('dotenv')
const { Client } = require('pg')

const staff = 'fixture.t47-staff'
const slam = 'fixture.t47-slam'
const PHASES = 'fixture.t47-phases'
const ANNOUNCED = 'fixture.t47-announced'
const AMBUSH = 'fixture.t47-ambush'

const effect = (activation, over = {}) => ({
  text: 'Efeito de ensaio.',
  trigger: null,
  cost: [],
  activation: [activation],
  duration: { kind: 'immediate' },
  mark: null,
  ...over,
})
/** Efeitos sem sorteio nem Defesa: a vida do chefe muda no valor exato. */
const staffAbilities = {
  'fixture.t47-hit-30': effect({ kind: 'effectDamage', amount: 30 }),
  'fixture.t47-hit-1': effect({ kind: 'effectDamage', amount: 1 }),
  'fixture.t47-hit-75': effect({ kind: 'effectDamage', amount: 75 }),
  'fixture.t47-heal-50': effect({ kind: 'heal', amount: 50 }),
  'fixture.t47-silence': effect(
    { kind: 'nullifyAbilities', slots: [], tags: [] },
    { duration: { kind: 'forCombatCycles', cycles: 1 }, mark: 'debuff' }
  ),
  'fixture.t47-stun': effect({ kind: 'skipEnemyTurn', count: 1 }),
}

/** Acrescenta os chefes, a arma e as habilidades a uma cópia das fixtures. */
async function writeContent(root) {
  const read = async (path) => JSON.parse(await readFile(path, 'utf8'))
  const abilitiesPath = join(root, 'abilities.json')
  const abilities = await read(abilitiesPath)
  const base = abilities.find(({ ability }) => ability.id === 'fixture.shatter')
  const add = (ability) =>
    abilities.push({ ...base, ability: { ...base.ability, ...ability } })
  for (const [id, entry] of Object.entries(staffAbilities))
    add({
      id,
      name: id.replace('fixture.t47-', 'Ensaio '),
      text: entry.text,
      power: null,
      usesPerTurn: 9,
      holder: 'player',
      effects: [entry],
    })
  add({
    id: slam,
    name: 'Golpe Anunciado',
    text: 'Ergue o martelo e golpeia no próximo turno.',
    cost: [{ kind: 'spendVigor', amount: 3 }],
    telegraphed: true,
  })
  await writeFile(abilitiesPath, JSON.stringify(abilities))

  const equipmentPath = join(root, 'fixture', 'equipment.json')
  const equipment = await read(equipmentPath)
  equipment.push({
    ...equipment.find(({ id }) => id === 'fixture.arcane-wand'),
    id: staff,
    name: 'Cajado de Ensaio',
    modifiers: [],
    classRestriction: [],
    abilityIds: Object.keys(staffAbilities),
  })
  await writeFile(equipmentPath, JSON.stringify(equipment))

  const combatPath = join(root, 'fixture', 'combatEvent.json')
  const combats = await read(combatPath)
  const [card] = combats
  const boss = (id, title, enemy, celerity = 0) => ({
    ...card,
    id,
    title,
    escapeThreshold: 0,
    goodOutcome: { text: 'Fim.', steps: [] },
    badOutcome: { text: 'Derrota.', steps: [] },
    enemies: [
      {
        ...card.enemies[0],
        name: title,
        count: 1,
        health: 100,
        enemyCategory: 'boss',
        modifiers: {
          ...card.enemies[0].modifiers,
          attack: 6,
          accuracy: 500,
          defense: 3,
          evasion: 0,
          celerity,
        },
        ...enemy,
      },
    ],
  })
  const announcing = { vigor: 10, abilityIds: [slam] }
  combats.push(
    boss(PHASES, 'Guardião das Fases', {
      phases: [
        {
          healthBelowPercent: 70,
          behavior: 'hunter',
          modifiers: { attack: 2, defense: -1 },
        },
        { healthBelowPercent: 30, modifiers: { attack: 3 } },
      ],
    }),
    boss(ANNOUNCED, 'Guardião do Martelo', announcing),
    boss(
      AMBUSH,
      'Caçador do Martelo',
      { ...announcing, behavior: 'hunter' },
      99
    )
  )
  await writeFile(combatPath, JSON.stringify(combats))
}

/**
 * `steps`: ações dentro do combate, em ordem. `use` = `useAbility` do Cajado no
 * chefe; `end` = `endCombatTurn`; `escape` = `escapeCombat`.
 */
const use = (name) => ({ use: `fixture.t47-${name}` })
const end = { end: true }
const scenarios = [
  {
    key: 'limite-exato',
    scene: 4,
    event: PHASES,
    steps: [use('hit-30'), use('hit-1')],
  },
  {
    key: 'duas-fases',
    scene: 5,
    event: PHASES,
    steps: [use('hit-75'), use('heal-50')],
  },
  { key: 'anuncio', scene: 6, event: ANNOUNCED, steps: [end, end] },
  { key: 'silencio', scene: 7, event: ANNOUNCED, steps: [end, use('silence')] },
  { key: 'perde-turno', scene: 7, event: ANNOUNCED, steps: [end, use('stun')] },
  {
    key: 'alvo-fugiu',
    scene: 8,
    event: AMBUSH,
    helper: true,
    steps: [{ escape: true }],
  },
]

function seed(saved, scenario) {
  saved.rngState = [0, 0, 0, 10]
  saved.eventDecks = [
    { zoneType: 'urban', cards: [scenario.event], discard: [] },
  ]
  // Como `withoutMarkets` dos e2e: o mercado não faz parte do cenário.
  delete saved.markets
  delete saved.marketPool
  const human = saved.members.find(({ kind }) => kind === 'human')
  saved.turnOrder = [
    human.id,
    ...saved.turnOrder.filter((id) => id !== human.id),
  ]
  saved.turn.memberId = human.id
  for (const { kind, player } of saved.members) {
    delete player.expansions
    // Cenário 8: chefe (99), ajudante, humano (8). Se o ajudante agir
    // depois da fuga do humano, pode fugir antes da execução do anúncio.
    if (scenario.helper && kind === 'aiHelper') player.modifiers.celerity = 50
    Object.assign(player, {
      zoneId: human.player.zoneId,
      // No grupo, o humano é o de menor vida: o Caçador o anuncia como alvo.
      health: scenario.helper && kind === 'human' ? 17 : 18,
      vigor: 9,
      // Só o humano: com o Cajado, o ajudante atordoaria o chefe.
      ...(kind === 'human' && {
        equipment: { ...player.equipment, weapon: staff },
      }),
    })
  }
}

/** Abre o combate da campanha; `act(body)` envia a ação e devolve a resposta. */
async function openCombat(act) {
  const started = await act({ type: 'startEvent' })
  let party = await act({
    type: 'revealEvent',
    encounterId: started.randomEventEncounter.id,
  })
  const decision = party.pendingCombatDecision
  if (decision?.type === 'roster')
    party = await act({
      type: 'confirmCombatRoster',
      combatId: decision.combatId,
      decisionId: decision.id,
      inviteeMemberIds: decision.candidateMemberIds,
    })
  assert(party.combat, 'O combate não abriu.')
  return party
}

/** O corpo exato de um passo sobre o estado atual do combate. */
function actionOf(step, combat) {
  const turn = { combatId: combat.id, turnId: combat.turn.id }
  if (step.use)
    return {
      type: 'useAbility',
      ...turn,
      equipmentSlot: 'weapon',
      abilityId: step.use,
      targetId: combat.enemies[0].id,
    }
  return { type: step.escape ? 'escapeCombat' : 'endCombatTurn', ...turn }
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
    ? scenarios.filter(({ key }) => keys.includes(key))
    : scenarios
  loadDatabaseUrl()
  const base = process.env.FEAT47_API_URL ?? 'http://localhost:3333'
  async function api(path, body) {
    const response = await fetch(new URL(path, base), {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': randomUUID(),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.ok)
      throw new Error(
        `${path}: ${response.status} ${(await response.text()).slice(0, 500)}`
      )
    return response.json()
  }
  await api(`/catalog/cards/${staff}`)

  const db = new Client({ connectionString: process.env.DATABASE_URL })
  try {
    await db.connect()
    for (const scenario of selected) {
      const { id } = await api('/parties', {
        name: `T-236 — ${scenario.key}`,
        characterName: 'Lia',
        playerClass: 'warrior',
        ...(scenario.helper && { aiHelperCount: 1 }),
      })
      // Semeia antes da sessão: com ajudante, abrir a sessão já pode avançar a IA.
      const {
        rows: [row],
      } = await db.query('select state from parties where id = $1', [id])
      assert(row, 'A API e o preparador precisam usar o mesmo banco.')
      seed(row.state, scenario)
      await db.query('update parties set state = $1 where id = $2', [
        row.state,
        id,
      ])
      await api(`/parties/${id}/session`, {})
      const { combat } = await openCombat((body) =>
        api(`/parties/${id}/actions`, body)
      )
      console.log(
        JSON.stringify({
          scenario: scenario.scene,
          key: scenario.key,
          id,
          // O `turnId` muda a cada turno: use sempre o `combat.turn.id` da última resposta.
          actions: scenario.steps.map((step) => actionOf(step, combat)),
        })
      )
    }
  } finally {
    await db.end().catch(() => {})
  }
}

async function main() {
  if (process.argv[2] === 'content') {
    const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-47-'))
    await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
    await writeContent(root)
    console.log(root)
    return
  }
  if (process.argv[2] === 'campaigns')
    return prepareCampaigns(process.argv.slice(3))
  throw new Error('Use content ou campaigns [nomes].')
}

module.exports = { scenarios, writeContent, seed, openCombat, actionOf }

if (require.main === module)
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
