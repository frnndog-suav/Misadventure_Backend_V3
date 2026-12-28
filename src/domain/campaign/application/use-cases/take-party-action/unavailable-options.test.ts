import { describe, expect, it, vi } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type {
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TEffect } from '@/domain/catalog/enterprise/value-objects/effect'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  PartyMember,
  type TPlayerState,
} from '../../../enterprise/entities/party-member'
import {
  makeAttributeCard,
  makeCombatEventCard,
  makeDimensionCard,
  makeEnemy,
  makeEquipmentCard,
  makeItemCard,
  makeMountCard,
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

// T-247: opções indisponíveis no combate (REQ-310, REQ-311; D-233).

const strength = makeAttributeCard()
const endurance = makeAttributeCard({
  id: 'fixture.endurance-basic',
  attributes: ['endurance'],
})
const harbor = makeUrbanZoneCard({ zoneActions: ['startEvent'] })
const emptyOutcome = { text: 'Sem efeito.', steps: [] }
const enemy = makeEnemy({ health: 30 })
const combatCard = makeCombatEventCard({
  goodOutcome: emptyOutcome,
  badOutcome: emptyOutcome,
  enemies: [enemy, enemy].map((entry) => ({
    ...entry,
    modifiers: { ...entry.modifiers, attack: 0, defense: 0, celerity: 0 },
  })),
})

const heal: TEffect = {
  text: 'Recupere 1 de vida.',
  trigger: null,
  cost: [],
  activation: [{ kind: 'heal', amount: 1 }],
  duration: { kind: 'immediate' },
  mark: null,
}

function ability(
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility {
  return {
    id: 'strike',
    name: 'Golpe',
    text: 'Golpe.',
    form: 'targeted',
    element: null,
    cost: [],
    power: null,
    effects: [heal],
    cooldown: 0,
    timing: 'combat',
    classRestriction: [],
    usesPerTurn: 1,
    target: 'self',
    duration: null,
    channel: null,
    ...override,
  }
}

const vigor = (amount: number) => ({ kind: 'spendVigor' as const, amount })

function costly(cost: TEffect['cost'], text = 'Recupere 1 de vida.'): TEffect {
  return { ...heal, text, cost }
}

/** Efeito de item em que se escolhe o inimigo. */
const bomb: TEffect = {
  text: 'Cause 2 de dano.',
  trigger: null,
  cost: [{ kind: 'consumeSelf' }],
  activation: [{ kind: 'effectDamage', amount: 2, target: 'enemy' } as never],
  duration: { kind: 'immediate' },
  mark: null,
}
const BOMB = makeItemCard({ id: 'fixture.bomb', effects: [bomb] })

type TSetup = {
  abilities?: TExecutableAbility[]
  effects?: TEffect[]
  peakRequirement?: number | null
  player?: Partial<TPlayerState>
  mountAbilities?: TExecutableAbility[]
  items?: ReturnType<typeof makeItemCard>[]
}

function setup({
  abilities = [],
  effects = [],
  peakRequirement = null,
  player = {},
  mountAbilities,
  items = [],
}: TSetup = {}) {
  const sword = makeEquipmentCard({
    id: 'fixture.sword',
    abilities,
    effects,
    peakRequirement,
    modifiers: [],
  })
  const steed = makeMountCard({
    id: 'fixture.steed',
    abilities: mountAbilities ?? [],
  })
  const dimension = makeDimensionCard({
    id: 'fixture.test-dimension',
    eventDecks: [
      { zoneType: 'urban', cards: [{ cardId: combatCard.id, copies: 1 }] },
    ],
  })
  const memberId = new UniqueEntityID('member-1')
  const base = makePlayerState()
  const member = PartyMember.create(
    {
      characterName: 'Lia',
      kind: 'human',
      player: makePlayerState({
        peak: 5,
        vigor: 5,
        health: 18,
        inventory: items.map(({ id }) => ({ cardId: id, quantity: 1 })),
        equipment: { ...base.equipment, weapon: sword.id },
        mount: mountAbilities
          ? { cardId: steed.id, inventory: [], tcgFolder: [] }
          : null,
        ...player,
      }),
    },
    memberId
  )
  let party = makeParty({
    status: 'inSession',
    members: [member],
    hostMemberId: memberId,
    turn: { round: 1, memberId, actionPoints: 1 },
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
    combatCard,
    dimension,
    harbor,
    strength,
    endurance,
    sword,
    steed,
    ...items,
  ]
  catalog.cards = cards
  const sut = new TakePartyActionUseCase(
    repository,
    fixedClock('2026-12-28T12:00:00Z'),
    catalog,
    sequentialIds()
  )
  async function accept(body: unknown) {
    const result = await sut.execute({ partyId: party.id.toString(), body })
    if (result.isLeft())
      throw new Error(`Ação recusada: ${JSON.stringify(result.value)}`)
    return result.value.party
  }
  const view = () =>
    party.describeCombat(new Map(cards.map((card) => [card.id, card])))!

  return {
    accept,
    view,
    party: () => party,
    /** O estado salvo do combate, para montar situações que pediriam várias vezes. */
    battle: () => party.combatSnapshot().combat!,
    async start() {
      const started = await accept({ type: 'startEvent' })
      await accept({
        type: 'revealEvent',
        encounterId: started.randomEventEncounter!.id,
      })
      return view()
    },
  }
}

const reasons = (combat: { unavailableOptions: readonly unknown[] }) =>
  combat.unavailableOptions.map(
    (entry) => (entry as { reasonText: string }).reasonText
  )

async function reasonFor(options: TSetup) {
  const combat = await setup(options).start()
  expect(combat.abilities).toEqual([])
  expect(combat.effects).toEqual([])
  expect(combat.unavailableOptions).toHaveLength(1)
  return combat.unavailableOptions[0].reasonText
}

describe('unavailableOptions (REQ-310)', () => {
  it('REQ-310: sem nada bloqueado, a lista é vazia', async () => {
    const combat = await setup({ abilities: [ability()] }).start()

    expect(combat.abilities).toHaveLength(1)
    expect(combat.unavailableOptions).toEqual([])
  })

  it('REQ-310: cenário 6, Vigor 1 e custo 3 → fora de abilities, com o motivo', async () => {
    const combat = await setup({
      abilities: [ability({ cost: [vigor(3)] })],
      player: { vigor: 1 },
    }).start()

    expect(combat.abilities).toEqual([])
    expect(combat.unavailableOptions).toEqual([
      {
        type: 'ability',
        abilityId: 'strike',
        equipmentSlot: 'weapon',
        targetId: null,
        reasonText: 'Faltam 2 de Vigor.',
      },
    ])
  })

  it('REQ-310: a habilidade da montaria leva mountAbility; ordem ataque, slot, montaria, efeitos', async () => {
    const game = setup({
      abilities: [ability({ cost: [vigor(9)] })],
      effects: [costly([vigor(9)], 'Efeito caro.')],
      mountAbilities: [ability({ id: 'charge', cost: [vigor(9)] })],
    })
    await game.start()
    game.battle().turn.attacksRemaining = 0

    const combat = game.view()

    expect(
      combat.unavailableOptions.map(({ type }, index) => [
        type,
        'mountAbility' in combat.unavailableOptions[index],
      ])
    ).toEqual([
      ['attack', false],
      ['ability', false],
      ['ability', true],
      ['effect', false],
    ])
    expect(combat.unavailableOptions[0]).toEqual({
      type: 'attack',
      targetId: null,
      reasonText: 'Sem ataques neste turno.',
    })
    expect(combat.unavailableOptions[3]).toMatchObject({
      type: 'effect',
      text: 'Efeito caro.',
      origin: { type: 'equipment', equipmentSlot: 'weapon', effectIndex: 0 },
      effectId: expect.any(String),
    })
  })

  it('REQ-310: passivas, outsideCombat, efeitos com gatilho e sem custo ficam de fora', async () => {
    const combat = await setup({
      abilities: [
        ability({ id: 'passive', form: 'passive' }),
        ability({
          id: 'camp',
          timing: 'outsideCombat',
          cost: [vigor(9)],
        }),
      ],
      effects: [
        heal,
        { ...costly([vigor(9)]), trigger: { kind: 'onDamageTaken' } as never },
      ],
    }).start()

    expect(combat.abilities).toEqual([])
    expect(combat.effects).toEqual([])
    expect(combat.unavailableOptions).toEqual([])
  })

  it('REQ-310: no turno do ajudante a lista é vazia', async () => {
    const game = setup({ abilities: [ability({ cost: [vigor(9)] })] })
    await game.start()
    const member = game.party().members[0]
    vi.spyOn(member, 'kind', 'get').mockReturnValue('aiHelper')

    expect(game.view().unavailableOptions).toEqual([])
  })

  it('REQ-310: no turno de um inimigo a lista é vazia', async () => {
    const game = setup({ abilities: [ability({ cost: [vigor(9)] })] })
    await game.start()
    game.battle().turn.actorId = game.battle().enemies[0].id

    expect(game.view().unavailableOptions).toEqual([])
  })

  it('REQ-310: cenário 7, inimigo derrotado gera entrada no ataque, na habilidade opponent e no efeito com alvo inimigo', async () => {
    const game = setup({
      abilities: [
        ability({ id: 'bolt', target: 'opponent' }),
        ability({ id: 'storm', target: 'allOpponents' }),
        ability({ id: 'rest' }),
      ],
      items: [BOMB],
    })
    await game.start()
    const [alive, dead] = game.battle().enemies
    dead.health = 0

    const combat = game.view()

    expect(combat.effects[0].targetIds).toEqual([alive.id])
    expect(combat.unavailableOptions).toEqual(
      [
        { type: 'attack' },
        { type: 'ability', abilityId: 'bolt', equipmentSlot: 'weapon' },
        { type: 'effect', effectId: combat.effects[0].effectId },
      ].map((option) =>
        expect.objectContaining({
          ...option,
          targetId: dead.id,
          reasonText: 'Este inimigo já foi derrotado.',
        })
      )
    )
  })

  it('REQ-310: cenário 7, depois do primeiro ataque o efeito aparece uma vez, para todos', async () => {
    const game = setup({ abilities: [ability()], items: [BOMB] })
    await game.start()
    const battle = game.battle()
    battle.enemies[1].health = 0
    battle.turn.phase = 'attack'
    battle.turn.attacksRemaining = 0

    const combat = game.view()

    expect(combat.effects).toEqual([])
    expect(combat.abilities).toEqual([])
    expect(
      combat.unavailableOptions.map(({ type, targetId, reasonText }) => [
        type,
        targetId,
        reasonText,
      ])
    ).toEqual([
      ['attack', null, 'Sem ataques neste turno.'],
      ['ability', null, 'A preparação deste turno já acabou.'],
      ['effect', null, 'A preparação deste turno já acabou.'],
    ])
  })
})

describe('unavailableOptions com ataque extra (REQ-310)', () => {
  it('REQ-310: jogado, o primeiro ataque encerra a preparação e o ataque segue disponível', async () => {
    const flurry: TEffect = {
      ...bomb,
      text: 'Ganhe 1 ataque.',
      activation: [{ kind: 'extraAttack', count: 1 }],
    }
    const FLURRY = makeItemCard({ id: 'fixture.flurry', effects: [flurry] })
    const game = setup({
      abilities: [ability({ target: 'opponent' })],
      items: [FLURRY, BOMB],
      player: {
        modifiers: {
          ...makePlayerState().modifiers,
          attack: 100,
          accuracy: 100,
        },
      },
    })
    const started = await game.start()
    const ids = { combatId: started.id, turnId: started.turn.id }
    await game.accept({
      type: 'activateCombatEffect',
      ...ids,
      effectId: started.effects[0].effectId,
    })
    const [target, alive] = started.enemies

    await game.accept({ type: 'combatAttack', ...ids, targetId: target.id })

    const combat = game.view()
    expect(combat.turn).toMatchObject({ phase: 'attack', attacksRemaining: 1 })
    expect(combat.attackTargetIds).toEqual([alive.id])
    expect(
      combat.unavailableOptions.map(({ type, targetId, reasonText }) => [
        type,
        targetId,
        reasonText,
      ])
    ).toEqual([
      ['attack', target.id, 'Este inimigo já foi derrotado.'],
      ['ability', null, 'A preparação deste turno já acabou.'],
      ['effect', null, 'A preparação deste turno já acabou.'],
    ])
  })
})

describe('reasonText (REQ-311)', () => {
  const strike = ability({ cost: [vigor(1)] })

  it('REQ-311: equipamento quebrado, na habilidade e no efeito', async () => {
    const combat = await setup({
      abilities: [strike],
      effects: [costly([vigor(1)])],
      player: { brokenEquipment: ['weapon'] },
    }).start()

    expect(reasons(combat)).toEqual([
      'Equipamento quebrado.',
      'Equipamento quebrado.',
    ])
  })

  it('REQ-311: Pico insuficiente para o equipamento', async () => {
    await expect(
      reasonFor({ abilities: [strike], peakRequirement: 12 })
    ).resolves.toBe('Precisa de 12 de Pico.')
    await expect(
      reasonFor({ effects: [costly([vigor(1)])], peakRequirement: 12 })
    ).resolves.toBe('Precisa de 12 de Pico.')
  })

  it.each([
    ['nullifyAbilities', { abilities: [strike] }],
    ['nullifyAbilities', { mountAbilities: [strike] }],
    ['nullifyEffects', { effects: [costly([vigor(1)])] }],
  ])('REQ-311: anulada por %s', async (kind, options) => {
    const status = {
      statusId: 's1',
      sourceCardId: 'fixture.curse',
      effectIndex: 0,
      text: 'Anulado.',
      mark: 'negative',
      activation: [
        kind === 'nullifyAbilities'
          ? { kind, slots: [], tags: [] }
          : { kind, target: 'equipment', slots: [], itemCategories: [] },
      ],
      duration: { kind: 'untilNextCombatEnd' },
      remaining: null,
    }

    await expect(
      reasonFor({ ...options, player: { statuses: [status as never] } })
    ).resolves.toBe('Anulada por um efeito.')
  })

  it('REQ-311: classe ou especialização não ativa', async () => {
    await expect(
      reasonFor({ abilities: [ability({ classRestriction: ['mage'] })] })
    ).resolves.toBe('Exige uma classe ou especialização ativa.')
    const specializationRestriction = [
      { classId: 'warrior' as const, specializationId: 'berserker' },
    ]
    await expect(
      reasonFor({ abilities: [ability({ specializationRestriction })] })
    ).resolves.toBe('Exige uma classe ou especialização ativa.')
  })

  it.each([
    [{ uses: 1, cooldown: 3 }, 'Já usada neste turno.'],
    [{ uses: 0, cooldown: 1 }, 'Em recarga: 1 ciclo.'],
    [{ uses: 0, cooldown: 2 }, 'Em recarga: 2 ciclos.'],
  ])('REQ-311: uso %o → %s', async (usage, expected) => {
    const game = setup({ abilities: [ability({ cooldown: 2 })] })
    await game.start()
    const battle = game.battle()
    Object.assign(battle, {
      abilityUsage: [
        {
          actorId: 'member-1',
          equipmentSlot: 'weapon',
          abilityId: 'strike',
          charges: 0,
          activeUntilCycle: 0,
          ...usage,
        },
      ],
    })

    const combat = game.view()

    expect(reasons(combat)).toEqual([expected])
    if (usage.uses === 0)
      expect(combat.abilityStates[0].cooldownRemaining).toBe(usage.cooldown)
  })

  it('REQ-311: contínua ainda ativa', async () => {
    const game = setup({
      abilities: [
        ability({
          form: 'continuous',
          usesPerTurn: 2,
          duration: { kind: 'forCombatCycles', cycles: 3 },
        }),
      ],
    })
    await game.start()
    Object.assign(game.battle(), {
      abilityUsage: [
        {
          actorId: 'member-1',
          equipmentSlot: 'weapon',
          abilityId: 'strike',
          uses: 0,
          cooldown: 0,
          charges: 0,
          activeUntilCycle: 9,
        },
      ],
    })

    expect(reasons(game.view())).toEqual(['Já está ativa.'])
  })

  it('REQ-311: sem aliado para escolher ou para reviver', async () => {
    await expect(
      reasonFor({ abilities: [ability({ target: 'ally' })] })
    ).resolves.toBe('Nenhum aliado para escolher.')
    const revive = {
      ...costly([vigor(1)]),
      activation: [{ kind: 'reviveAlly', healthPercent: 50 } as never],
    }
    await expect(
      reasonFor({
        abilities: [ability({ target: 'ally', effects: [revive] })],
      })
    ).resolves.toBe('Nenhum aliado nocauteado.')
    await expect(reasonFor({ effects: [revive] })).resolves.toBe(
      'Nenhum aliado nocauteado.'
    )
  })

  it.each<[TEffect['cost'], Partial<TPlayerState>, string]>([
    [[vigor(3)], { vigor: 2 }, 'Falta 1 de Vigor.'],
    [[vigor(3)], { vigor: 1 }, 'Faltam 2 de Vigor.'],
    [[vigor(2), vigor(2)], { vigor: 3 }, 'Falta 1 de Vigor.'],
    [[vigor(0)], { vigor: 0 }, 'Sem Vigor.'],
    [[{ kind: 'payGold', amount: 5 }], { gold: 4 }, 'Falta 1 de ouro.'],
    [[{ kind: 'donateLife', amount: 20 }], {}, 'Faltam 2 de vida.'],
    [
      [vigor(1), { kind: 'payGold', amount: 5 }],
      { gold: 0, vigor: 5 },
      'Faltam 5 de ouro.',
    ],
    [
      [
        {
          kind: 'discardFromHand',
          requirements: [{ attribute: 'strength', count: 2 }],
          constraint: 'none',
          excludeAttributes: [],
          random: false,
        },
      ],
      { hand: ['fixture.strength-basic'] },
      'Precisa de 2 cartas de Força na mão.',
    ],
    [
      [
        {
          kind: 'abandonEquipment',
          count: 1,
          slots: ['torso'],
          excludeSlots: [],
          random: false,
        },
      ],
      {},
      'Precisa de 1 equipamento em uso.',
    ],
    [
      [
        {
          kind: 'offerResources',
          requirements: [{ resource: 'any', count: 2 }],
          constraint: 'none',
          exclude: [],
        },
      ],
      {},
      'Precisa de 2 recursos do inventário.',
    ],
    [
      [{ kind: 'reducePeak', amount: 9, percent: null }],
      {},
      'Pico insuficiente.',
    ],
    [
      [{ kind: 'discardWholeHand', minimum: 9 }],
      {},
      'Não atinge o mínimo do custo.',
    ],
  ])('REQ-311: custo %o → %s', async (cost, player, expected) => {
    await expect(
      reasonFor({ abilities: [ability({ cost: cost as never })], player })
    ).resolves.toBe(expected)
  })

  it('REQ-311: só a restrição de pagamento impede', async () => {
    const status = {
      statusId: 's1',
      sourceCardId: 'fixture.curse',
      effectIndex: 0,
      text: 'Sem pagar com Vigor.',
      mark: 'negative',
      activation: [
        { kind: 'restrictPayment', costKinds: ['spendVigor'], attributes: [] },
      ],
      duration: { kind: 'untilNextCombatEnd' },
      remaining: null,
    }

    await expect(
      reasonFor({
        abilities: [strike],
        player: { statuses: [status as never] },
      })
    ).resolves.toBe('Pagamento proibido por um efeito.')
  })

  it('REQ-311: ordem origem → uso → alvo → custo', async () => {
    const everything = ability({
      target: 'ally',
      classRestriction: ['mage'],
      cost: [vigor(9)],
    })

    await expect(
      reasonFor({
        abilities: [everything],
        peakRequirement: 12,
        player: { brokenEquipment: ['weapon'] },
      })
    ).resolves.toBe('Equipamento quebrado.')
    await expect(
      reasonFor({ abilities: [everything], peakRequirement: 12 })
    ).resolves.toBe('Precisa de 12 de Pico.')
    await expect(reasonFor({ abilities: [everything] })).resolves.toBe(
      'Exige uma classe ou especialização ativa.'
    )
    await expect(
      reasonFor({ abilities: [{ ...everything, classRestriction: [] }] })
    ).resolves.toBe('Nenhum aliado para escolher.')
  })
})
