// T-278. Campanhas da FEAT-60 (lotes 0 e 1): usadas no E2E e, pela linha de
// comando, para criar os grupos de validação na API que o autor já subiu.
// Uso: node test/prepare-feat-60.cjs [chaves]   (FEAT60_API_URL muda a API)
/* global require, module, process, console, fetch, structuredClone, AbortSignal, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')

const BASE = {
  combat: 'base.goblin-raiders',
  sword: 'base.squire-longsword',
  potion: 'base.red-potion',
  enchantmentMaterial: '123-123-123.lingote-de-ferro',
}

/** `expected`: modificadores do primeiro jogador logo depois de preparar. */
const SCENARIOS = [
  { key: 'knight', spec: 'knight', expected: { defense: 6 } },
  {
    key: 'knight-combat',
    spec: 'knight',
    combat: true,
    expected: { defense: 9 },
  },
  {
    key: 'knight-group',
    spec: 'knight',
    combat: true,
    helper: {},
    expected: { defense: 9 },
  },
  {
    key: 'two-knights',
    spec: 'knight',
    combat: true,
    helper: { spec: 'knight' },
    expected: { defense: 9 },
  },
  {
    key: 'barbarian-14',
    spec: 'barbarian',
    health: 14,
    expected: { attack: 7 },
  },
  {
    key: 'barbarian-13',
    spec: 'barbarian',
    health: 13,
    expected: { attack: 11 },
  },
  {
    key: 'barbarian-6',
    spec: 'barbarian',
    health: 6,
    expected: { attack: 14 },
  },
  // A poção cura 5: de 9 para 14.
  {
    key: 'barbarian-heal',
    spec: 'barbarian',
    health: 9,
    potion: true,
    expected: { attack: 11 },
  },
  {
    key: 'swordsman',
    spec: 'swordsman',
    sword: true,
    combat: true,
    expected: { accuracy: 71 },
  },
  {
    key: 'swordsman-unarmed',
    spec: 'swordsman',
    combat: true,
    expected: { accuracy: 58 },
  },
  {
    key: 'gladiator',
    spec: 'gladiator',
    combat: true,
    expected: { attack: 7 },
  },
  // Quinto ciclo, com o inimigo a 1 de vida e outro combate no baralho.
  {
    key: 'gladiator-next',
    spec: 'gladiator',
    combat: true,
    cycles: 4,
    enemyHealth: 1,
    expected: { attack: 13 },
  },
  {
    key: 'locked-knight',
    spec: 'knight',
    locked: true,
    combat: true,
    expected: { defense: 6 },
  },
  {
    key: 'locked-barbarian',
    spec: 'barbarian',
    locked: true,
    health: 6,
    expected: { attack: 7 },
  },
  {
    key: 'locked-swordsman',
    spec: 'swordsman',
    locked: true,
    sword: true,
    combat: true,
    expected: { accuracy: 58 },
  },
  {
    key: 'locked-gladiator',
    spec: 'gladiator',
    locked: true,
    combat: true,
    cycles: 1,
    expected: { attack: 7 },
  },
  { key: 'arcane-smith', spec: 'arcane-smith', smith: true, expected: {} },
  {
    key: 'locked-arcane-smith',
    spec: 'arcane-smith',
    smith: true,
    locked: true,
    expected: {},
  },
]

function preparePlayer(
  player,
  { spec, locked, health, sword, potion, smith },
  ids
) {
  const playerClass = smith ? 'artificer' : 'warrior'
  const pool = [...player.hand, ...player.deck]
  Object.assign(player, {
    peak: 30,
    vigor: 30,
    health: health ?? 26,
    statuses: [],
    playerClasses: [{ playerClass, deckLockMet: true }],
    specializations: spec
      ? [{ playerClass, specializationId: spec, deckLockMet: !locked }]
      : [],
    equipment: Object.fromEntries(
      Object.keys(player.equipment).map((slot) => [slot, null])
    ),
    inventory: potion ? [{ cardId: ids.potion, quantity: 1 }] : [],
    hand: pool.slice(0, 3),
    handCopies: pool
      .slice(0, 3)
      .map((cardId, i) => ({ copyId: `c${i + 1}`, cardId })),
    deck: pool.slice(3),
    discard: [],
  })
  delete player.equipmentStates
  if (sword || smith) player.equipment.weapon = ids.sword
  if (smith) {
    player.equipmentStates = {
      weapon: {
        refinement: 0,
        enchantments: [],
        repairMarks: 0,
        broken: false,
      },
    }
    player.gold = 300
    player.inventory = [{ cardId: ids.enchantmentMaterial, quantity: 6 }]
  }
}

/** Grupo na primeira vez do jogador, com dois combates no baralho da cidade. */
function prepareState(saved, scenario, ids) {
  const state = structuredClone(saved)
  const [human, helper] = state.members
  preparePlayer(human.player, scenario, ids)
  if (helper) {
    helper.player = structuredClone(human.player)
    preparePlayer(helper.player, scenario.helper, ids)
    // A vez do jogador vem antes da do ajudante.
    helper.player.modifiers.celerity = 1
  }
  state.turnOrder = [
    human.id,
    ...state.turnOrder.filter((id) => id !== human.id),
  ]
  state.turn.memberId = human.id
  state.turn.actionPoints = 3
  state.eventDecks = [
    { zoneType: 'urban', cards: [ids.combat, ids.combat], discard: [] },
  ]
  return state
}

/** Inimigos parados: aguentam os ataques, erram e não têm desfecho. */
function calmEnemies({ combat }, health = 500) {
  const quiet = { text: '', steps: [] }
  Object.assign(combat.card, { goodOutcome: quiet, badOutcome: quiet })
  for (const enemy of combat.card.enemies) {
    enemy.abilities = []
    enemy.modifiers = Object.fromEntries(
      Object.keys(enemy.modifiers).map((name) => [name, 0])
    )
  }
  for (const enemy of combat.enemies) enemy.health = health
}

/** `api(caminho, corpo?)` devolve o JSON; `change(id, edita)` muda o save. */
async function createCampaign({ api, change, ids = BASE }, scenario) {
  const { id } = await api('/parties', {
    name: 'FEAT-60 ' + scenario.key,
    characterName: 'Lia',
    playerClass: scenario.smith ? 'artificer' : 'warrior',
    aiHelperCount: scenario.helper ? 1 : 0,
  })
  // Antes da sessão: ao abrir, o ajudante jogaria se fosse o primeiro.
  await change(id, (state) => prepareState(state, scenario, ids))
  await api(`/parties/${id}/session`, {})
  const act = (body) => api(`/parties/${id}/actions`, body)
  if (scenario.combat) {
    const started = await act({ type: 'startEvent' })
    let party = await act({
      type: 'revealEvent',
      encounterId: started.randomEventEncounter.id,
    })
    for (
      let decision = party.pendingCombatDecision;
      decision && decision.type !== 'turn';
      decision = party.pendingCombatDecision
    ) {
      const { id: decisionId, combatId } = decision
      party = await act(
        decision.type === 'roster'
          ? {
              type: 'confirmCombatRoster',
              combatId,
              decisionId,
              inviteeMemberIds: decision.candidateMemberIds,
            }
          : {
              type: 'confirmCombatOrder',
              combatId,
              decisionId,
              memberIds: decision.defaultMemberIds,
            }
      )
    }
    await change(id, (state) => {
      calmEnemies(state)
      return state
    })
    for (let i = 0; i < (scenario.cycles ?? 0); i++) {
      const { combat } = await api('/parties/' + id)
      await act({
        type: 'endCombatTurn',
        combatId: combat.id,
        turnId: combat.turn.id,
      })
    }
    await change(id, (state) => {
      calmEnemies(state, scenario.enemyHealth)
      state.members[0].player.health = scenario.health ?? 26
      return state
    })
  }
  const party = await api('/parties/' + id)
  const { effectiveModifiers } = party.members[0].player
  for (const [modifier, value] of Object.entries(scenario.expected))
    assert.equal(
      effectiveModifiers[modifier],
      value,
      `${scenario.key}: ${modifier}`
    )
  return party
}

async function main() {
  require('dotenv').config({ quiet: true })
  const { Client } = require('pg')
  const { randomUUID } = require('node:crypto')
  const base = process.env.FEAT60_API_URL ?? 'http://localhost:3333'
  const api = async (path, body) => {
    const response = await fetch(new URL(path, base), {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': randomUUID(),
      },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(30000),
    })
    const json = await response.json()
    if (!response.ok) throw new Error(path + ' ' + JSON.stringify(json))
    return json
  }
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  const change = async (id, edit) => {
    const { rows } = await db.query('select state from parties where id=$1', [
      id,
    ])
    if (!rows[0]) throw new Error('A API usa outro banco.')
    await db.query('update parties set state=$1 where id=$2', [
      edit(rows[0].state),
      id,
    ])
  }
  try {
    const keys = process.argv.slice(2)
    for (const scenario of SCENARIOS) {
      if (keys.length && !keys.includes(scenario.key)) continue
      const { id } = await createCampaign({ api, change }, scenario)
      console.log(
        JSON.stringify({ key: scenario.key, id, ...scenario.expected })
      )
    }
  } finally {
    await db.end()
  }
}

module.exports = { SCENARIOS, createCampaign }
if (require.main === module)
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
