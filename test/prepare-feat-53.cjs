// T-256. Estados da FEAT-53: usados no E2E e, pela linha de comando, para criar
// os grupos de validação no banco da API que o autor já subiu.
/* global require, module, process, console, fetch, structuredClone, AbortSignal */
/* eslint-disable @typescript-eslint/no-require-imports */
const FIXTURE = {
  basic: 'fixture.strength-basic',
  randomEvent: 'fixture.wounded-traveler',
  combatEvent: 'fixture.howling-wolves',
}
const REAL = {
  basic: 'base.strength-basic',
  randomEvent: 'base.lost-merchant',
}

/** Mão de 7 (c1 a c7, com 4 básicas) e o resto no deck; depois, o cenário. */
function prepareTechniqueState(state, scenario, ids = FIXTURE) {
  const next = structuredClone(state)
  const { player } = next.members[0]
  const pool = [...player.hand, ...player.deck]
  const basics = pool.filter((id) => id === ids.basic)
  const others = pool.filter((id) => id !== ids.basic)
  const setHand = (hand) => {
    player.hand = hand
    player.handCopies = hand.map((cardId, i) => ({
      copyId: `c${i + 1}`,
      cardId,
    }))
  }
  Object.assign(player, {
    peak: 10,
    vigor: 10,
    deck: [...others.slice(3), ...basics.slice(4)],
    discard: [],
  })
  setHand([0, 1, 2, 3].flatMap((i) => [basics[i], ...others.slice(i, i + 1)]))
  setHand(player.hand.slice(0, 7))
  switch (scenario) {
    case 'ready':
      break
    case 'encounter':
    case 'combat': {
      const card = scenario === 'combat' ? ids.combatEvent : ids.randomEvent
      next.eventDecks = [{ zoneType: 'urban', cards: [card], discard: [] }]
      break
    }
    case 'noVigor':
      player.vigor = 0
      break
    case 'shortHand':
      player.discard = player.hand.slice(1)
      setHand(player.hand.slice(0, 1))
      break
    case 'locked':
      player.playerClasses = player.playerClasses.map((entry) => ({
        ...entry,
        deckLockMet: false,
      }))
      break
    case 'noBasic':
      player.discard = player.deck.filter((id) => id === ids.basic)
      player.deck = player.deck.filter((id) => id !== ids.basic)
      break
    default:
      throw new Error('Cenário desconhecido: ' + scenario)
  }
  return next
}

async function main() {
  require('dotenv').config({ quiet: true })
  const { Client } = require('pg')
  const api = async (path, body) => {
    const response = await fetch('http://localhost:3333' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15000),
    })
    const json = await response.json()
    if (!response.ok) throw new Error(path + ' ' + JSON.stringify(json))
    return json
  }
  const combatEvent = process.argv[2]
  if (!combatEvent) throw new Error('Informe o id da carta de combate.')
  await api('/catalog/cards/' + combatEvent)
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    for (const scenario of [
      'ready',
      'encounter',
      'combat',
      'noVigor',
      'shortHand',
      'locked',
      'noBasic',
    ]) {
      const name = 'FEAT-53 ' + scenario
      const { id } = await api('/parties', {
        name,
        characterName: 'Lia',
        playerClass: 'warrior',
      })
      await api(`/parties/${id}/session`, {})
      const { rows } = await db.query('select state from parties where id=$1', [
        id,
      ])
      if (!rows[0]) throw new Error('A API usa outro banco.')
      await db.query('update parties set state=$1 where id=$2', [
        prepareTechniqueState(rows[0].state, scenario, {
          ...REAL,
          combatEvent,
        }),
        id,
      ])
      const { members } = await api('/parties/' + id)
      const { handCopies, vigor, peak, classTechniques } = members[0].player
      console.log(
        JSON.stringify({
          name,
          id,
          peak,
          vigor,
          hand: handCopies.length,
          technique: classTechniques[0],
        })
      )
    }
  } finally {
    await db.end()
  }
}

module.exports = { prepareTechniqueState }
if (require.main === module)
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
