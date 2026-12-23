import { PartyMember } from '../entities/party-member'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { expect, it, vi } from 'vitest'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'
import {
  makeZoneCard,
  makeEquipmentCard,
  makeDimensionCard,
  makeCombatEventCard,
  makeEnemy,
} from '../../../../../test/factories/make-card'
import {
  GAME_CONFIG_DEFAULTS,
  AI_PLAYER_PRIORITIES,
} from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import { movesTowardLocations } from './quest-movement'
import { aiTurnIntents } from '.'
import { turnGoal, reserveForBoss } from './goal'

it.each([
  [0.51, true, true, true, 'recover'],
  [0.5, true, true, true, 'completeDimension'],
  [0, false, true, true, 'quests'],
  [0, false, false, true, 'prepare'],
  [0, false, false, false, 'gold'],
] as const)(
  'REQ-282 goal %s %s %s %s -> %s',
  (risk, completion, quests, prepare, goal) => {
    const facts = { risk, completion, quests, prepare, gold: true }
    expect(turnGoal(AI_PLAYER_PRIORITIES, facts)).toBe(goal)
    expect(turnGoal(AI_PLAYER_PRIORITIES, facts)).toBe(goal)
    expect(turnGoal([...AI_PLAYER_PRIORITIES].reverse(), facts)).toBe('gold')
  }
)
it('REQ-282 reserves consumables and vigor for completion', () => {
  expect(
    reserveForBoss({
      action: {
        type: 'prepare',
        operation: 'activate',
        cardId: 'a',
        effectIndex: 0,
      },
    })
  ).toBe(true)
  expect(reserveForBoss({ action: { type: 'endTurn' }, vigorCost: 1 })).toBe(
    true
  )
})
it('REQ-282 routes over 70 crossings and prices the path', () => {
  const zones = Array.from({ length: 71 }, (_, x) => ({
    zoneId: String(x),
    x,
    y: 0,
    arrows: [],
  }))
  const crossings = zones
    .slice(1)
    .map(({ zoneId }, i) => ({ zoneIds: [String(i), zoneId] as const }))
  const cards = new Map(
    zones.map(({ zoneId }) => [
      zoneId,
      makeZoneCard({ id: zoneId, title: zoneId }),
    ])
  )
  expect(
    movesTowardLocations(
      { zones, crossings },
      makePlayerState({ zoneId: '0' }),
      cards,
      [{ type: 'zoneTitle', title: '70' }]
    )
  ).toEqual([{ action: { type: 'move', zoneId: '1' }, cost: 70 }])
})
const zone = makeZoneCard({ id: 'fixture.gray-harbor' })
const target = makeZoneCard({
  id: 'fixture.old-mine',
  title: 'Boss',
  zoneType: 'urban',
})
const fight = makeCombatEventCard({
  enemies: [
    makeEnemy({
      count: 1,
      modifiers: { ...makeEnemy().modifiers, attack: 10, accuracy: 100 },
    }),
  ],
  goodOutcome: { text: '', steps: [] },
  badOutcome: { text: '', steps: [] },
})
const cards = new Map<string, TCard>([
  [zone.id, zone],
  [target.id, target],
  [fight.id, fight],
])
it('REQ-283 skips event and quest forecasts with no points or free choices', () => {
  const party = makeParty({
    status: 'inSession',
    turn: { ...makeParty().turn, actionPoints: 0 },
  })
  const preview = vi.spyOn(party, 'previewEvent')
  const quests = vi.spyOn(party, 'questState')
  expect(aiTurnIntents(party, cards, null, [], true)).toEqual([
    { type: 'endTurn' },
  ])
  expect(preview).not.toHaveBeenCalled()
  expect(quests).not.toHaveBeenCalled()
})
function decide(health: number, boss: boolean, required = 0, vigor = 5) {
  const actor = PartyMember.create(
    {
      characterName: 'Lia',
      kind: 'human',
      player: makePlayerState({ health, vigor }),
    },
    new UniqueEntityID('ai')
  )
  const party = makeParty({
    status: 'inSession',
    members: [actor],
    turnOrder: [actor.id],
    rewardDecks: [{ zoneType: target.zoneType, cards: ['key'] }],
    eventDecks: [{ zoneType: zone.zoneType, cards: [fight.id], discard: [] }],
  })
  const dimension = makeDimensionCard({
    completion: boss
      ? {
          zoneTitle: target.title,
          requirement: required ? [{ cardId: 'key', count: required }] : [],
          grandPrize: { cards: [], gold: 0 },
          finalBoss: fight,
        }
      : null,
  })
  const rng = party.rngState
  const actions = aiTurnIntents(party, cards, dimension, [], !boss)
  expect(aiTurnIntents(party, cards, dimension, [], !boss)).toEqual(actions)
  expect(party.rngState).toEqual(rng)
  return actions
}
it('REQ-282 rests before moving into risky boss zone', () => {
  expect(decide(21, true)[0].type).toBe('recover')
})
it('REQ-282 skips a dangerous event', () => {
  expect(decide(1, false).map((a) => a.type)).not.toContain('startEvent')
})

it('REQ-282 seeks a reachable requirement only with enough copies', () => {
  expect(decide(21, true, 1)[0]).toEqual({ type: 'move', zoneId: target.id })
  expect(decide(21, true, 2).map((a) => a.type)).not.toContain('move')
})
it('REQ-282 avoids a lethal boss and moves when rested', () => {
  expect(decide(1, true).map((a) => a.type)).not.toContain('move')
  expect(decide(22, true, 0, 10)[0].type).toBe('move')
})
it('REQ-282 keeps a safe event exactly once', () => {
  expect(decide(21, false).filter((a) => a.type === 'startEvent')).toHaveLength(
    1
  )
})

it('REQ-283 recovery opens the route to the boss without changing the party', () => {
  const weapon = makeEquipmentCard({ modifiers: [] })
  const catalog = new Map(cards).set(weapon.id, weapon)
  const actor = PartyMember.create(
    {
      characterName: 'Lia',
      kind: 'human',
      player: makePlayerState({
        health: 1,
        vigor: 10,
        inventory: [{ cardId: weapon.id, quantity: 1 }],
      }),
    },
    new UniqueEntityID('ai')
  )
  const party = makeParty({
    status: 'inSession',
    members: [actor],
    turnOrder: [actor.id],
    config: {
      ...GAME_CONFIG_DEFAULTS,
      recoverHealthPercent: 100,
      aiPlayerPriorities: [
        'dimensionCompletion',
        'peak',
        'avoidKnockout',
        'quests',
        'gold',
      ],
    },
  })
  const dimension = makeDimensionCard({
    completion: {
      zoneTitle: target.title,
      requirement: [],
      grandPrize: { cards: [], gold: 0 },
      finalBoss: fight,
    },
  })
  const actions = aiTurnIntents(party, catalog, dimension, [], false)
  expect(actions[0].type).toBe('recover')
  expect(actions.some((a) => a.type === 'prepare')).toBe(true)
  expect(actor.player.health).toBe(1)
  expect(party.turn.actionPoints).toBe(3)
})

it.each([
  { health: 10, order: AI_PLAYER_PRIORITIES, first: 'recover' },
  { health: 11, order: AI_PLAYER_PRIORITIES, first: 'startEvent' },
  {
    health: 10,
    order: [...AI_PLAYER_PRIORITIES].reverse(),
    first: 'startEvent',
  },
])(
  'REQ-282 with $health of 22 health and a harmless event chooses $first',
  ({ health, order, first }) => {
    const harmless = makeCombatEventCard({
      enemies: [
        makeEnemy({
          count: 1,
          modifiers: { ...makeEnemy().modifiers, attack: 0 },
        }),
      ],
    })
    const actor = PartyMember.create(
      {
        characterName: 'Lia',
        kind: 'human',
        player: makePlayerState({ health, vigor: 10 }),
      },
      new UniqueEntityID('ai')
    )
    const party = makeParty({
      status: 'inSession',
      members: [actor],
      turnOrder: [actor.id],
      eventDecks: [
        { zoneType: zone.zoneType, cards: [harmless.id], discard: [] },
      ],
      config: { ...GAME_CONFIG_DEFAULTS, aiPlayerPriorities: order },
    })
    const catalog = new Map<string, TCard>([
      [zone.id, zone],
      [harmless.id, harmless],
    ])
    expect(aiTurnIntents(party, catalog, null, [], true)[0].type).toBe(first)
  }
)
