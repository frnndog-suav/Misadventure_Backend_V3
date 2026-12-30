// T-269. Campanhas para validar as FEAT-56, 58 e 59 na API que o autor já subiu.
// Uso: node test/prepare-feat-59.cjs
/* global require, process, console, fetch, structuredClone, AbortSignal */
/* eslint-disable @typescript-eslint/no-require-imports */
const { prepareTechniqueState } = require('./prepare-feat-53.cjs')

const COLLECTION = '123-123-123'
const KING = COLLECTION + '.coroa-no-escuro'
const IDS = { basic: 'base.strength-basic' }

async function api(path, body) {
  const response = await fetch('http://localhost:3333' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': require('node:crypto').randomUUID(),
    },
    ...(body && { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(30000),
  })
  const json = await response.json()
  if (!response.ok) throw new Error(path + ' ' + JSON.stringify(json))
  return json
}

async function main() {
  require('dotenv').config({ quiet: true })
  const { Client } = require('pg')
  const cards = await api(`/catalog/collections/${COLLECTION}/cards`)
  const pair = cards.find(
    (card) =>
      card.type === 'combatEvent' &&
      card.enemies.length === 2 &&
      card.enemies.every(({ enemyCategory }) => enemyCategory === 'common')
  )
  const treasure = cards.find((card) => card.itemCategory === 'treasure')
  const classes = await api('/catalog/classes')
  const presence = (
    await api('/catalog/cards/' + KING)
  ).enemies[0].abilities.filter(({ id }) => id === 'presenca-opressora')
  const twin = classes.find(
    ({ playerClass, essentialAttributes }) =>
      playerClass !== 'warrior' && essentialAttributes[0] === 'strength'
  )
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  const change = async (id, edit) => {
    const { rows } = await db.query('select state from parties where id=$1', [
      id,
    ])
    if (!rows[0]) throw new Error('A API usa outro banco.')
    const state = structuredClone(rows[0].state)
    await db.query('update parties set state=$1 where id=$2', [
      edit(state) ?? state,
      id,
    ])
  }
  const create = async (name, aiHelperCount = 0) => {
    const { id } = await api('/parties', {
      name: 'FEAT-59 ' + name,
      characterName: 'Lia',
      playerClass: 'warrior',
      aiHelperCount,
    })
    return id
  }
  const fight = async (name, combatEvent) => {
    const id = await create(name)
    await api(`/parties/${id}/session`, {})
    await change(id, (state) => {
      const next = prepareTechniqueState(state, 'combat', {
        ...IDS,
        combatEvent,
      })
      const { player } = next.members[0]
      Object.assign(player, { baseHealth: 500, health: 500 })
      player.modifiers.celerity = 500
      return next
    })
    const started = await api(`/parties/${id}/actions`, { type: 'startEvent' })
    await api(`/parties/${id}/actions`, {
      type: 'revealEvent',
      encounterId: started.randomEventEncounter.id,
    })
    return id
  }
  try {
    const classesId = await create('duas classes')
    await api(`/parties/${classesId}/session`, {})
    await change(classesId, (state) => {
      const next = prepareTechniqueState(state, 'ready', IDS)
      next.members[0].player.playerClasses.push({
        playerClass: twin ? twin.playerClass : 'rogue',
        deckLockMet: true,
      })
      return next
    })
    const mixedId = await fight('um inimigo protegido', pair.id)
    await change(mixedId, ({ combat }) => {
      combat.card.enemies[0].abilities.push(...presence)
    })
    const kingId = await fight('Rei das Catacumbas', KING)
    // A sessão fica fechada: abrir com chave mostra os avisos do ajudante.
    const helperId = await create('avisos do ajudante', 1)
    await change(helperId, (state) => {
      const helper = state.members.find(({ kind }) => kind === 'aiHelper')
      helper.player.inventory = [{ cardId: treasure.id, quantity: 1 }]
      helper.player.health = 16
      state.turnOrder = [
        helper.id,
        ...state.turnOrder.filter((id) => id !== helper.id),
      ]
      state.turn.memberId = helper.id
      state.turn.actionPoints = 2
      // Sem eventos nem missões em nenhuma zona, para sobrar mercado e Recuperar.
      const types = new Set(
        cards.filter(({ type }) => type === 'zone').map((zone) => zone.zoneType)
      )
      for (const zone of state.dimension.map.zones)
        Object.assign(zone, {
          questDeck: [],
          questBoard: [],
          questDrawPile: [],
        })
      state.eventDecks = [...types].map((zoneType) => ({
        zoneType,
        cards: [],
        discard: [],
      }))
    })
    for (const id of [classesId, mixedId, kingId, helperId]) {
      const { name, members, combat } = await api('/parties/' + id)
      console.log(
        JSON.stringify({
          name,
          id,
          techniques: members[0].player.classTechniques.map(
            ({ playerClass, available }) => [playerClass, available]
          ),
          attackTargetIds: combat?.attackTargetIds,
          boostTargetIds: combat?.boostTargetIds,
        })
      )
    }
  } finally {
    await db.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
