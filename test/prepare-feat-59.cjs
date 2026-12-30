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

// --extra cria somente grupos novos para as pendencias de integracao.
async function main() {
  const extra = process.argv.includes('--extra')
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
  const helperScenario = async (name, setup) => {
    const id = await create(name, 1)
    await change(id, (state) => {
      const helper = state.members.find((m) => m.kind === 'aiHelper')
      state.turnOrder = [
        helper.id,
        ...state.turnOrder.filter((id) => id !== helper.id),
      ]
      state.turn.memberId = helper.id
      state.turn.actionPoints = 1
      for (const zone of state.dimension.map.zones)
        Object.assign(zone, {
          questDeck: [],
          questBoard: [],
          questDrawPile: [],
        })
      state.eventDecks = [
        ...new Set(
          cards.filter((c) => c.type === 'zone').map((c) => c.zoneType)
        ),
      ].map((zoneType) => ({ zoneType, cards: [], discard: [] }))
      setup(helper.player, state)
    })
    return id
  }
  const prepareDiscard = async () => {
    const crumb = COLLECTION + '.migalha-de-sorte'
    await api('/catalog/cards/' + crumb)
    const pile = await create('Migalha de Sorte')
    await api('/parties/' + pile + '/session', {})
    await change(pile, (state) => {
      const p = state.members[0].player
      // A mao inicial tambem pode conter todas as copias de um atributo.
      p.deck.push(...p.hand)
      const entries = ['strength', 'luck', 'dexterity'].map((attr) => {
        const id = 'base.' + attr + '-basic'
        const index = p.deck.indexOf(id)
        if (index < 0) throw new Error('Carta ausente: ' + id)
        return p.deck.splice(index, 1)[0]
      })
      p.inventory = [{ cardId: crumb, quantity: 2 }]
      p.discard = entries
      p.hand = p.deck.splice(0, 7)
      p.handCopies = p.hand.map((cardId, i) => ({
        cardId,
        copyId: 'c' + (i + 1),
      }))
    })

    return pile
  }
  try {
    if (process.argv.includes('--discard')) {
      console.log(JSON.stringify({ pile: await prepareDiscard() }))
      return
    }
    // Cenario 5: revelar em jogo. Exige a carta publicada.
    if (process.argv.includes('--reveal')) {
      const report = COLLECTION + '.laudo-em-branco'
      await api('/catalog/cards/' + report)
      const reveal = await fight('Laudo em Branco', KING)
      await change(reveal, (state) => {
        state.members[0].player.inventory = [{ cardId: report, quantity: 2 }]
      })
      const { combat } = await api('/parties/' + reveal)
      console.log(
        JSON.stringify({
          reveal,
          revealedInfo: combat.enemies[0].revealedInfo,
          boostTargetIds: combat.boostTargetIds,
          effects: combat.effects.map(({ effectId, origin, targetIds }) => ({
            effectId,
            origin,
            targetIds,
          })),
        })
      )
      return
    }
    if (extra) {
      if (
        !pair ||
        !presence.length ||
        !cards.some((c) => c.id === COLLECTION + '.adaga-serrilhada-de-latao')
      )
        throw new Error('Catalogo incompleto para os cenarios extras')
      const same = await create('duas Tecnicas de Destreza')
      await api('/parties/' + same + '/session', {})
      await change(same, (state) => {
        const next = prepareTechniqueState(state, 'ready', {
          basic: 'base.dexterity-basic',
        })
        const p = next.members[0].player
        p.playerClasses = ['rogue', 'ranger'].map((playerClass) => ({
          playerClass,
          deckLockMet: true,
        }))
        p.techniqueAttribute = 'dexterity'
        return next
      })
      const attack = await fight('dois ataques e revelacao', pair.id)
      await change(attack, ({ combat }) => {
        combat.card.enemies[0].abilities.push(...presence)
        // Projeta o resultado da revelacao sem publicar a carta em rascunho.
        combat.enemies[0].revealedInfo = ['abilities']
        combat.turn.attacksRemaining = 2
      })
      const pile = await prepareDiscard()
      const full = await helperScenario('Recuperar sem cura', (p) => {
        p.vigor = 0
        p.deck.push(...p.hand)
        p.hand = []
        p.handCopies = []
      })
      const smith = await helperScenario('conserto do ajudante', (p) => {
        p.gold = 100
        p.equipment.weapon = COLLECTION + '.adaga-serrilhada-de-latao'
        p.equipmentStates = {
          weapon: {
            refinement: 0,
            enchantments: [],
            repairMarks: 0,
            broken: true,
          },
        }
      })
      const guest = await helperScenario('combate do ajudante', (p, state) => {
        state.members[0].player.modifiers.celerity = 500
        state.members[0].player.health = 500
        state.members[0].player.baseHealth = 500
        state.eventDecks = [
          { zoneType: 'urban', cards: [pair.id], discard: [] },
        ]
      })
      console.log(JSON.stringify({ same, attack, full, smith, guest, pile }))
      return
    }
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
    const helperId = await helperScenario('avisos do ajudante', (p, state) => {
      p.inventory = [{ cardId: treasure.id, quantity: 1 }]
      p.health = 16
      state.turn.actionPoints = 2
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
