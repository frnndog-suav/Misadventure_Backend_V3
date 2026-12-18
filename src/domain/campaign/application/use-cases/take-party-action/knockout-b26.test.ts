import { describe, expect, it, vi } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { SeededRng } from '@/core/rng/seeded-rng'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import { effectiveModifiers } from '../../../enterprise/effective-modifiers'
import type { TPlayerStatus } from '../../../enterprise/player-status'
import {
  PartyMember,
  type TPlayerState,
} from '../../../enterprise/entities/party-member'
import {
  makeAttributeCard,
  makeCombatEventCard,
  makeDimensionCard,
  makeEffect,
  makeEnemy,
  makeEquipmentCard,
  makeItemCard,
  makeRandomEventCard,
  makeUrbanZoneCard,
} from '../../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { sequentialIds } from '../../../../../../test/fakes/sequential-ids'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'
import { TakePartyActionUseCase } from '.'

// T-196: cenários de ponta a ponta do aditivo B.26 pelo caso de uso.

const harbor = makeUrbanZoneCard({ zoneActions: ['startEvent'] })
const endurance = makeAttributeCard({
  id: 'fixture.endurance-basic',
  attributes: ['endurance'],
})
const empty = { text: '', steps: [] }

// Mesmos dados de test/fixtures/content/fixture/item.json e equipment.json.
const tonic = makeItemCard({
  id: 'fixture.strength-tonic',
  name: 'Tônico de Força',
  effects: [
    makeEffect({
      text: '+3 de Ataque durante 2 vezes suas.',
      cost: [{ kind: 'consumeSelf' }],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 3 }] },
      ],
      duration: { kind: 'forOwnTurns', turns: 2 },
      mark: 'buff',
    }),
  ],
})
const armor = makeEquipmentCard({
  id: 'fixture.guardian-armor',
  name: 'Armadura do Guardião',
  slot: 'torso',
  modifiers: [{ modifier: 'defense', value: 10 }],
  abilities: [],
  effects: [
    makeEffect({
      text: '+20% de Defesa enquanto estiver em uso.',
      cost: [],
      activation: [
        {
          kind: 'modifierPercent',
          changes: [{ modifier: 'defense', percent: 20 }],
        },
      ],
      duration: { kind: 'whileSourceActive' },
      mark: 'buff',
    }),
  ],
})
const curse = makeItemCard({ id: 'fixture.curse' })

const tonicStatus: TPlayerStatus = {
  statusId: 'tonic-1',
  sourceCardId: tonic.id,
  effectIndex: 0,
  text: '+3 de Ataque durante 2 vezes suas.',
  mark: 'buff',
  activation: [
    { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 3 }] },
  ],
  duration: { kind: 'forOwnTurns', turns: 2 },
  remaining: 2,
}
const debuffStatus: TPlayerStatus = {
  statusId: 'curse-1',
  sourceCardId: curse.id,
  effectIndex: 0,
  text: '-1 de Celeridade.',
  mark: 'debuff',
  activation: [
    { kind: 'modifierFlat', changes: [{ modifier: 'celerity', amount: -1 }] },
  ],
  duration: { kind: 'forRounds', rounds: 5 },
  remaining: 5,
}

function setup({
  combatCard,
  eventCard,
  player = {},
}: {
  combatCard?: ReturnType<typeof makeCombatEventCard>
  eventCard?: ReturnType<typeof makeRandomEventCard>
  player?: Partial<TPlayerState>
}) {
  const eventId = (combatCard ?? eventCard)!.id
  const dimension = makeDimensionCard({
    id: 'fixture.test-dimension',
    eventDecks: [
      { zoneType: 'urban', cards: [{ cardId: eventId, copies: 1 }] },
    ],
  })
  const memberId = new UniqueEntityID('member-1')
  const member = PartyMember.create(
    {
      characterName: 'Lia',
      kind: 'human',
      player: makePlayerState({ deck: [endurance.id], ...player }),
    },
    memberId
  )
  let party = makeParty({
    status: 'inSession',
    members: [member],
    turnOrder: [memberId],
    hostMemberId: memberId,
    turn: { round: 1, memberId, actionPoints: 1 },
    rngState: SeededRng.fromSeed(42).state(),
    config: GAME_CONFIG_DEFAULTS,
    rewardDecks: [{ zoneType: 'urban', cards: [] }],
  })
  const repository = new InMemoryPartiesRepository()
  vi.spyOn(repository, 'findById').mockImplementation(async () => party)
  vi.spyOn(repository, 'save').mockImplementation(async (updated) => {
    party = updated
  })
  const catalog = new InMemoryCardCatalog()
  const cards: TCard[] = [
    dimension,
    harbor,
    endurance,
    tonic,
    armor,
    curse,
    ...(combatCard ? [combatCard] : []),
    ...(eventCard ? [eventCard] : []),
  ]
  catalog.cards = cards
  const sut = new TakePartyActionUseCase(
    repository,
    fixedClock('2026-12-16T12:00:00Z'),
    catalog,
    sequentialIds()
  )
  async function accept(body: unknown) {
    const result = await sut.execute({ partyId: party.id.toString(), body })
    if (result.isLeft())
      throw new Error(`Ação recusada: ${JSON.stringify(result.value)}`)
    return result.value.party
  }
  async function reveal() {
    const started = await accept({ type: 'startEvent' })
    const encounterId = started.randomEventEncounter!.id
    await accept({ type: 'revealEvent', encounterId })
    return encounterId
  }
  const playerState = () => party.members[0].player
  const turn = () => {
    const battle = party.combat!
    return { combatId: battle.id, turnId: battle.turn.id }
  }
  // O mesmo cálculo do presenter fora de combate (README 7.4).
  const modifiers = () => {
    const p = playerState()
    return effectiveModifiers({
      modifiers: p.modifiers,
      peak: p.peak,
      equipment: p.equipment.torso === armor.id ? [armor] : [],
      statuses: p.statuses,
    })
  }
  return { accept, reveal, playerState, turn, modifiers, party: () => party }
}

function knockoutState(): Partial<TPlayerState> {
  const base = makePlayerState()
  return {
    peak: 0,
    health: 1,
    statuses: [tonicStatus, debuffStatus],
    equipment: { ...base.equipment, torso: armor.id },
    modifiers: { ...base.modifiers, attack: 2, defense: 0, evasion: 0 },
  }
}

describe('TakePartyActionUseCase — aditivo B.26 de ponta a ponta (T-196)', () => {
  it('REQ-257 e REQ-258: sem montaria mantém o debuff de fuga e descarta o chefe na derrota', async () => {
    const enemy = makeEnemy({ count: 1, health: 500, enemyCategory: 'boss' })
    const card = makeCombatEventCard({
      goodOutcome: empty,
      badOutcome: {
        text: 'Perca a montaria e aumente a dificuldade de fuga.',
        steps: [
          {
            type: 'effect',
            effect: makeEffect({
              cost: [],
              activation: [{ kind: 'loseMount' }],
            }),
          },
          {
            type: 'effect',
            effect: makeEffect({
              cost: [],
              activation: [{ kind: 'fleeTargetModifier', amount: 2 }],
              // Dura mais que a espera do nocaute solo (soloKnockoutWaitRounds).
              duration: { kind: 'forOwnTurns', turns: 5 },
              mark: 'debuff',
            }),
          },
        ],
      },
      enemies: [
        {
          ...enemy,
          modifiers: { ...enemy.modifiers, attack: 500, accuracy: 100 },
        },
      ],
    })
    const game = setup({ combatCard: card, player: knockoutState() })
    await game.reveal()
    await game.accept({ type: 'endCombatTurn', ...game.turn() })
    expect(game.party().lastCombatResult?.resolution).toBe('defeat')
    expect(game.party().eventDecks[0].discard).toEqual([card.id])
    expect(game.playerState().statuses).toContainEqual(
      expect.objectContaining({
        mark: 'debuff',
        activation: [{ kind: 'fleeTargetModifier', amount: 2 }],
      })
    )
  })

  it('REQ-242: combate solo vencido com goodOutcome vazio só encerra o combate', async () => {
    const enemy = makeEnemy({ count: 1, health: 1 })
    const game = setup({
      combatCard: makeCombatEventCard({
        goodOutcome: empty,
        badOutcome: empty,
        noEscape: true,
        enemies: [
          {
            ...enemy,
            modifiers: { ...enemy.modifiers, defense: 0, evasion: 0 },
          },
        ],
      }),
      player: {
        inventory: [{ cardId: curse.id, quantity: 1 }],
        modifiers: {
          ...makePlayerState().modifiers,
          attack: 50,
          accuracy: 100,
        },
      },
    })
    await game.reveal()
    const before = game.playerState()
    const pendingBefore = game.party().pendingRewards
    await game.accept({
      type: 'combatAttack',
      ...game.turn(),
      targetId: game.party().combat!.enemies[0].id,
    })
    expect(game.party().combat).toBeNull()
    expect(game.party().lastCombatResult).toMatchObject({
      resolution: 'victory',
    })
    expect(game.playerState().gold).toBe(before.gold)
    expect(game.playerState().inventory).toEqual(before.inventory)
    expect(game.party().pendingRewards).toEqual(pendingBefore)
  })

  it('REQ-241: nocaute em combate tira o Tônico, mantém o debuff e o +20% da Armadura', async () => {
    const enemy = makeEnemy({ count: 1, health: 500 })
    const game = setup({
      combatCard: makeCombatEventCard({
        goodOutcome: empty,
        badOutcome: empty,
        noEscape: true,
        enemies: [
          {
            ...enemy,
            modifiers: {
              ...enemy.modifiers,
              attack: 500,
              accuracy: 100,
              defense: 0,
            },
          },
        ],
      }),
      player: knockoutState(),
    })
    const before = game.modifiers()
    expect(before.attack).toBeGreaterThanOrEqual(5)
    await game.reveal()
    await game.accept({ type: 'endCombatTurn', ...game.turn() })
    expect(game.party().lastCombatResult).toMatchObject({
      resolution: 'defeat',
    })
    expect(game.playerState().down).toBe(false)
    expect(game.playerState().statuses).toEqual([
      expect.objectContaining({
        statusId: debuffStatus.statusId,
        mark: 'debuff',
      }),
    ])
    const after = game.modifiers()
    expect(after.attack).toBe(2)
    // Defesa 10 da armadura +20% (Pico 0): o passivo segue em uso.
    expect(after.defense).toBe(12)
    expect(game.playerState().equipment.torso).toBe(armor.id)
  })

  it('REQ-241: nocaute por loseLife de evento aleatório tem o mesmo efeito', async () => {
    const eventCard = makeRandomEventCard({
      requirements: [
        {
          id: 'min',
          text: 'Vigor mínimo 5.',
          kind: 'minimum',
          stat: 'vigor',
          value: 5,
        },
      ],
      goodOutcome: { text: 'Nada.', steps: [] },
      badOutcome: {
        text: 'Perca 5 PV.',
        steps: [
          {
            type: 'effect',
            effect: {
              text: 'Perca 5 PV.',
              activation: [{ kind: 'loseLife', amount: 5 }],
              duration: { kind: 'immediate' },
              mark: null,
            },
          },
        ],
      },
      escapeThreshold: 10,
      noEscape: false,
    })
    const game = setup({ eventCard, player: knockoutState() })
    const encounterId = await game.reveal()
    await game.accept({ type: 'giveUpEvent', encounterId })
    expect(game.party().randomEventEncounter).toBeNull()
    expect(game.playerState().down).toBe(false)
    expect(game.playerState().statuses).toEqual([
      expect.objectContaining({
        statusId: debuffStatus.statusId,
        mark: 'debuff',
      }),
    ])
    const after = game.modifiers()
    expect(after.attack).toBe(2)
    expect(after.defense).toBe(12)
  })
})
