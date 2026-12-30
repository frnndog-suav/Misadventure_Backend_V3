import { describe, expect, it, vi } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type {
  TCard,
  TEnemy,
  TExecutableAbility,
  TCombatEventCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TEffect,
  TZoneEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import type { TCombatUpdate } from '../../../enterprise/combat'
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
  makeUrbanZoneCard,
  makeZoneEffect,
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

// T-249: alvos e texto nas transições e mudança de vida (REQ-313, REQ-314; D-234).

const strength = makeAttributeCard()
const emptyOutcome = { text: 'Sem efeito.', steps: [] }

const effect = (
  activation: TEffect['activation'],
  override: Partial<TEffect> = {}
) => makeEffect({ text: 'Efeito de teste.', cost: [], activation, ...override })
const heal = (amount: number) => effect([{ kind: 'heal', amount }])
const loseLife = (amount: number) => effect([{ kind: 'loseLife', amount }])

function ability(
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility {
  return {
    id: 'skill',
    name: 'Habilidade',
    text: 'Habilidade.',
    form: 'targeted',
    element: null,
    cost: [],
    power: null,
    effects: [],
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

type TSetup = {
  abilities?: TExecutableAbility[]
  effects?: TEffect[]
  item?: TEffect
  enemy?: Partial<TEnemy>
  enemies?: number
  player?: Partial<TPlayerState>
  zoneEffects?: TZoneEffect[]
  goodOutcome?: TCombatEventCard['goodOutcome']
  maxCombatCycles?: number
}

function setup({
  abilities = [],
  effects = [],
  item,
  enemy = {},
  enemies = 2,
  player = {},
  zoneEffects = [],
  goodOutcome = emptyOutcome,
  maxCombatCycles = GAME_CONFIG_DEFAULTS.maxCombatCycles,
}: TSetup = {}) {
  const harbor = makeUrbanZoneCard({
    zoneActions: ['startEvent'],
    effects: zoneEffects,
  })
  const sword = makeEquipmentCard({
    id: 'fixture.sword',
    abilities,
    effects,
    peakRequirement: null,
    modifiers: [],
  })
  const potion = item
    ? makeItemCard({
        id: 'fixture.potion',
        effects: [{ ...item, cost: [...item.cost, { kind: 'consumeSelf' }] }],
      })
    : null
  const block = makeEnemy({ health: 30, ...enemy })
  const combatCard = makeCombatEventCard({
    goodOutcome,
    badOutcome: emptyOutcome,
    enemies: Array.from({ length: enemies }, () => ({
      ...block,
      modifiers: {
        ...block.modifiers,
        attack: 0,
        defense: 0,
        evasion: 0,
        celerity: 0,
        accuracy: 500,
      },
    })),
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
        deck: [strength.id],
        peak: 0,
        vigor: 10,
        health: 10,
        equipment: { ...base.equipment, weapon: sword.id },
        inventory: potion ? [{ cardId: potion.id, quantity: 1 }] : [],
        modifiers: { ...base.modifiers, accuracy: 500, celerity: 500 },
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
    config: { ...GAME_CONFIG_DEFAULTS, maxCombatCycles },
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
    sword,
    ...(potion ? [potion] : []),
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
    return {
      party: result.value.party,
      combatUpdates: [...result.value.party.combatUpdates],
    }
  }
  const battle = () => party.combatSnapshot().combat!
  const base_ = () => ({ combatId: battle().id, turnId: battle().turn.id })
  const view = () =>
    party.describeCombat(new Map(cards.map((card) => [card.id, card])))!

  return {
    accept,
    view,
    battle,
    party: () => party,
    enemyId: (index = 0) => battle().enemies[index].id,
    async start() {
      const started = await accept({ type: 'startEvent' })
      await accept({
        type: 'revealEvent',
        encounterId: started.party.randomEventEncounter!.id,
      })
      return view()
    },
    /** Usa uma habilidade e devolve as transições só desta ação. */
    async use(abilityId: string, extra: Record<string, unknown> = {}) {
      const { combatUpdates } = await accept({
        type: 'useAbility',
        ...base_(),
        abilityId,
        equipmentSlot: 'weapon',
        ...extra,
      })
      return relevant(combatUpdates)
    },
    async activate(targetId?: string) {
      const option = view().effects[0]
      const { combatUpdates } = await accept({
        type: 'activateCombatEffect',
        ...base_(),
        effectId: option.effectId,
        ...(targetId !== undefined && { targetId }),
      })
      return relevant(combatUpdates)
    },
    async endTurn() {
      const { combatUpdates } = await accept({
        type: 'endCombatTurn',
        ...base_(),
      })
      return relevant(combatUpdates)
    },
  }
}

const relevant = (updates: readonly TCombatUpdate[]) =>
  updates.filter(({ type }) => type !== 'combatTurnStarted')

const health = (updates: readonly TCombatUpdate[]) =>
  updates.flatMap((update) =>
    update.type === 'combatHealthChanged'
      ? [
          {
            actorId: update.actorId,
            targetId: update.targetId,
            amount: update.amount,
            targetHealth: update.targetHealth,
          },
        ]
      : []
  )

const me = 'member-1'
const own = (amount: number, targetHealth: number) => ({
  actorId: me,
  targetId: me,
  amount,
  targetHealth,
})

async function started(options: TSetup) {
  const game = setup(options)
  await game.start()
  return game
}

describe('REQ-313: alvos nas transições de habilidade', () => {
  it('REQ-313: em si mesmo, targetIds traz o próprio ator', async () => {
    const game = await started({
      abilities: [ability({ effects: [heal(1)] })],
    })

    const updates = await game.use('skill')

    expect(updates[0]).toMatchObject({
      type: 'combatAbilityUsed',
      actorId: me,
      targetIds: [me],
    })
  })

  it('REQ-313: contra um oponente, o escolhido; a área, todos os vivos', async () => {
    const one = await started({
      abilities: [ability({ target: 'opponent', power: 1 })],
    })
    const chosen = one.enemyId(1)
    expect((await one.use('skill', { targetId: chosen }))[0]).toMatchObject({
      targetIds: [chosen],
    })

    const area = await started({
      abilities: [ability({ target: 'allOpponents', form: 'area', power: 1 })],
      enemies: 3,
    })
    area.battle().enemies[1].health = 0
    const living = [area.enemyId(0), area.enemyId(2)]

    expect((await area.use('skill'))[0]).toMatchObject({ targetIds: living })
  })

  it('REQ-313: carga de Canalizada que ainda não libera sai com targetIds vazio', async () => {
    const game = await started({
      abilities: [
        ability({
          target: 'opponent',
          form: 'channeled',
          power: 5,
          channel: { chargesRequired: 2, releaseForm: 'targeted' },
        }),
      ],
    })

    const updates = await game.use('skill', { targetId: game.enemyId() })

    expect(updates[0]).toMatchObject({ targetIds: [] })
  })
})

describe('REQ-313: texto, carta e alvos do efeito ativado', () => {
  it('REQ-313: efeito em si mesmo traz text, cardId e o próprio ator', async () => {
    const game = await started({ item: heal(1) })

    const updates = await game.activate()

    expect(updates[0]).toEqual({
      type: 'combatEffectActivated',
      combatId: game.battle().id,
      actorId: me,
      effectId: expect.any(String),
      text: 'Efeito de teste.',
      cardId: 'fixture.potion',
      targetIds: [me],
    })
  })

  it('REQ-313: efeito com inimigo escolhido traz o inimigo', async () => {
    const game = await started({
      item: effect([{ kind: 'skipEnemyTurn', count: 1 }]),
    })
    const target = game.enemyId(1)

    const updates = await game.activate(target)

    expect(updates[0]).toMatchObject({
      type: 'combatEffectActivated',
      targetIds: [target],
    })
  })

  it('REQ-313: efeito com gatilho automático também traz text, cardId e targetIds', async () => {
    const onUse = effect([{ kind: 'heal', amount: 2 }], {
      text: 'Ao usar, recupere 2.',
      trigger: {
        kind: 'onAbilityUsed',
        slots: [],
        excludeSlots: [],
        tags: [],
        cardId: null,
      },
    })
    const game = await started({ abilities: [ability()], effects: [onUse] })

    const updates = await game.use('skill')

    expect(updates.slice(1)).toEqual([
      expect.objectContaining({
        type: 'combatEffectActivated',
        text: 'Ao usar, recupere 2.',
        cardId: 'fixture.sword',
        targetIds: [me],
      }),
      expect.objectContaining({ type: 'combatHealthChanged', amount: 2 }),
    ])
  })

  it('REQ-313 e REQ-314: efeito opcional pago emite a ativação, o custo e depois o efeito', async () => {
    const optional = effect([{ kind: 'heal', amount: 5 }], {
      cost: [{ kind: 'donateLife', amount: 2 }],
      trigger: {
        kind: 'onAbilityUsed',
        slots: [],
        excludeSlots: [],
        tags: [],
        cardId: null,
      },
    })
    const game = await started({
      abilities: [ability()],
      effects: [optional],
    })
    await game.use('skill')
    const choice = game.party().triggeredEffectChoice!

    const { combatUpdates } = await game.accept({
      type: 'resolveTriggeredEffect',
      choiceId: choice.choiceId,
      effectId: choice.effects[0].effectId,
      decision: 'pay',
    })

    expect(relevant(combatUpdates).map(({ type }) => type)).toEqual([
      'combatEffectActivated',
      'combatHealthChanged',
      'combatHealthChanged',
    ])
    expect(health(combatUpdates)).toEqual([own(-2, 8), own(5, 13)])
  })
})

describe('REQ-314: mudança de vida', () => {
  it('REQ-314 (cenário 8): vida 10 de 20, cura 15 → amount 10 e targetHealth 20', async () => {
    const game = await started({
      abilities: [ability({ effects: [heal(15)] })],
    })

    const updates = await game.use('skill')

    expect(updates.map(({ type }) => type)).toEqual([
      'combatAbilityUsed',
      'combatHealthChanged',
    ])
    expect(health(updates)).toEqual([own(10, 20)])
  })

  it('REQ-314: cura sem efeito (vida cheia) não gera transição', async () => {
    const game = await started({
      abilities: [ability({ effects: [heal(5)] })],
      player: { health: 20 },
    })

    expect(health(await game.use('skill'))).toEqual([])
  })

  it('REQ-314: cura e perda no mesmo efeito saem pelo saldo; saldo 0 não gera', async () => {
    const game = await started({
      abilities: [
        ability({
          effects: [
            effect([
              { kind: 'heal', amount: 5 },
              { kind: 'loseLife', amount: 5 },
            ]),
          ],
        }),
      ],
    })

    expect(health(await game.use('skill'))).toEqual([])
  })

  it('REQ-314: uma transição por efeito, na ordem', async () => {
    const game = await started({
      abilities: [ability({ effects: [heal(3), loseLife(1)] })],
    })

    expect(health(await game.use('skill'))).toEqual([own(3, 13), own(-1, 12)])
  })

  it('REQ-314: o custo em vida vem logo depois de combatAbilityUsed, uma vez com o total', async () => {
    const game = await started({
      abilities: [
        ability({
          target: 'opponent',
          power: 5,
          cost: [{ kind: 'donateLife', amount: 3 }],
        }),
      ],
    })

    const updates = await game.use('skill', { targetId: game.enemyId() })

    expect(updates.map(({ type }) => type)).toEqual([
      'combatAbilityUsed',
      'combatHealthChanged',
      'combatDamageResolved',
    ])
    expect(health(updates)).toEqual([own(-3, 7)])
  })

  it('REQ-314: o custo em vida vem logo depois de combatEffectActivated', async () => {
    const game = await started({
      item: effect([{ kind: 'heal', amount: 6 }], {
        cost: [{ kind: 'donateLife', amount: 4 }],
      }),
    })

    const updates = await game.activate()

    expect(updates.map(({ type }) => type)).toEqual([
      'combatEffectActivated',
      'combatHealthChanged',
      'combatHealthChanged',
    ])
    expect(health(updates)).toEqual([own(-4, 6), own(6, 12)])
  })

  it('REQ-314: cura, loseLife e defeatEnemy em inimigo', async () => {
    const lost = await started({
      abilities: [ability({ target: 'opponent', effects: [loseLife(7)] })],
    })
    const target = lost.enemyId()
    expect(health(await lost.use('skill', { targetId: target }))).toEqual([
      { actorId: me, targetId: target, amount: -7, targetHealth: 23 },
    ])

    const killed = await started({ item: effect([{ kind: 'defeatEnemy' }]) })
    const victim = killed.enemyId()
    expect(health(await killed.activate(victim))).toEqual([
      { actorId: me, targetId: victim, amount: -30, targetHealth: 0 },
    ])

    const healed = await started({
      abilities: [ability({ target: 'opponent', effects: [heal(9)] })],
    })
    healed.battle().enemies[0].health = 25
    const wounded = healed.enemyId()
    expect(health(await healed.use('skill', { targetId: wounded }))).toEqual([
      { actorId: me, targetId: wounded, amount: 5, targetHealth: 30 },
    ])
  })

  it('REQ-314: defeatEnemy que encerra o combate gera a perda antes de combatEnded', async () => {
    const game = await started({
      item: effect([{ kind: 'defeatEnemy' }]),
      enemies: 1,
    })
    const target = game.enemyId()

    const updates = await game.activate(target)

    expect(updates.map(({ type }) => type)).toEqual([
      'combatEffectActivated',
      'combatHealthChanged',
      'combatEnded',
    ])
  })

  it('REQ-314 (D-238): Pico pago como custo corta a vida, com autor', async () => {
    const game = await started({
      abilities: [
        ability({ cost: [{ kind: 'reducePeak', amount: 2, percent: null }] }),
      ],
      player: { peak: 10, health: 22 },
    })

    expect(health(await game.use('skill'))).toEqual([own(-1, 21)])
  })

  it('REQ-314 (D-235): no mesmo efeito, o dano vem antes da vida', async () => {
    const game = await started({
      abilities: [
        ability({
          target: 'opponent',
          effects: [
            effect([
              { kind: 'loseLife', amount: 4 },
              { kind: 'effectDamage', amount: 5 },
            ]),
          ],
        }),
      ],
    })
    const target = game.enemyId()

    const updates = await game.use('skill', { targetId: target })

    const damage = updates[1]
    if (damage.type !== 'combatDamageResolved') throw new Error(damage.type)
    expect(health(updates.slice(2))).toEqual([
      {
        actorId: me,
        targetId: target,
        amount: -4,
        targetHealth: damage.targetHealth - 4,
      },
    ])
  })

  it('REQ-313 e REQ-314: gatilho de habilidade contra oponente traz os atingidos', async () => {
    const game = await started({
      abilities: [
        ability({
          target: 'opponent',
          element: 'fire',
          power: 1,
          effects: [
            effect([{ kind: 'loseLife', amount: 4 }], {
              trigger: { kind: 'onElementalAdvantageHit' },
            }),
          ],
        }),
      ],
      enemy: { element: 'frost' },
    })
    const target = game.enemyId(1)

    const updates = await game.use('skill', { targetId: target })

    expect(updates.map(({ type }) => type)).toEqual([
      'combatAbilityUsed',
      'combatDamageResolved',
      'combatEffectActivated',
      'combatHealthChanged',
    ])
    expect(updates[2]).toMatchObject({ targetIds: [target] })
    expect(updates[3]).toMatchObject({ targetId: target, amount: -4 })
  })

  it('REQ-314: efeito de zona com gatilho muda a vida sem autor', async () => {
    const game = await started({
      abilities: [ability()],
      zoneEffects: [
        makeZoneEffect({
          trigger: {
            kind: 'onAbilityUsed',
            slots: [],
            excludeSlots: [],
            tags: [],
            cardId: null,
          },
          activation: [{ kind: 'loseLife', amount: 3 }],
          duration: { kind: 'immediate' },
        }),
      ],
    })

    expect(health(await game.use('skill'))).toEqual([
      { ...own(-3, 7), actorId: null },
    ])
  })

  it('REQ-314: solo, o limite de ciclos reduz o Pico e corta a vida, sem autor', async () => {
    const game = await started({
      enemies: 1,
      maxCombatCycles: 1,
      player: { peak: 10, health: 22 },
    })

    const updates = await game.endTurn()

    expect(updates.slice(-2).map(({ type }) => type)).toEqual([
      'combatHealthChanged',
      'combatEnded',
    ])
    expect(health(updates)).toEqual([{ ...own(-1, 21), actorId: null }])
  })

  it('REQ-314 (D-238): a perda de vida do desfecho não gera transição', async () => {
    const game = await started({
      enemies: 1,
      item: effect([{ kind: 'defeatEnemy' }]),
      goodOutcome: {
        text: '',
        steps: [{ type: 'effect', effect: loseLife(2) }],
      },
    })
    const target = game.enemyId()

    const updates = await game.activate(target)

    expect(game.party().members[0].player.health).toBe(8)
    expect(health(updates).map(({ targetId }) => targetId)).toEqual([target])
  })

  it('REQ-314: fora do combate não há transição', async () => {
    const game = setup({
      abilities: [ability({ timing: 'outsideCombat', effects: [heal(5)] })],
    })

    const { combatUpdates } = await game.accept({
      type: 'prepare',
      operation: 'useAbility',
      abilityId: 'skill',
      equipmentSlot: 'weapon',
    })

    expect(health(combatUpdates)).toEqual([])
  })
})

describe('REQ-313 e REQ-314: turno do inimigo', () => {
  const foe = (override: Partial<TExecutableAbility>) => ({
    enemies: 1,
    enemy: {
      abilities: [ability({ id: 'foe-skill', ...override })],
      abilityIds: ['foe-skill'],
    },
  })

  it('REQ-313 (cenário 4): habilidade do inimigo contra o jogador → targetIds [jogador]', async () => {
    const game = await started(
      foe({ target: 'opponent', power: 0, effects: [loseLife(4)] })
    )
    const enemyId = game.enemyId()

    const updates = await game.endTurn()

    const used = updates.findIndex(({ type }) => type === 'combatAbilityUsed')
    expect(updates[used]).toMatchObject({ actorId: enemyId, targetIds: [me] })
    expect(health(updates)).toEqual([
      { actorId: enemyId, targetId: me, amount: -4, targetHealth: 6 },
    ])
  })

  it('REQ-314: inimigo que se cura e paga com a própria vida: custo logo depois do uso', async () => {
    const game = await started(
      foe({
        target: 'self',
        power: 0,
        cost: [{ kind: 'donateLife', amount: 2 }],
        effects: [{ ...heal(9), mark: 'buff' }],
      })
    )
    game.battle().enemies[0].health = 20
    const enemyId = game.enemyId()

    const updates = await game.endTurn()

    const used = updates.findIndex(({ type }) => type === 'combatAbilityUsed')
    expect(updates[used]).toMatchObject({ targetIds: [enemyId] })
    expect(updates[used + 1]).toMatchObject({
      type: 'combatHealthChanged',
      amount: -2,
      targetHealth: 18,
    })
    expect(updates[used + 2]).toMatchObject({
      type: 'combatHealthChanged',
      actorId: enemyId,
      targetId: enemyId,
      amount: 9,
      targetHealth: 27,
    })
  })

  it('REQ-313 e REQ-314: inimigo que cura um aliado traz o aliado', async () => {
    const game = await started({
      ...foe({
        target: 'ally',
        power: 0,
        effects: [{ ...heal(9), mark: 'buff' }],
      }),
      enemies: 2,
    })
    game.battle().enemies[1].health = 20
    const [healer, wounded] = [game.enemyId(0), game.enemyId(1)]

    const updates = await game.endTurn()

    expect(
      updates.find(
        (update) =>
          update.type === 'combatAbilityUsed' && update.actorId === healer
      )
    ).toMatchObject({ targetIds: [wounded] })
    expect(health(updates)).toContainEqual({
      actorId: healer,
      targetId: wounded,
      amount: 9,
      targetHealth: 29,
    })
  })

  it('REQ-313: anúncio executado traz os anunciados ainda de pé', async () => {
    const game = await started(
      foe({ target: 'opponent', power: 1, telegraphed: true })
    )
    await game.endTurn()

    const updates = await game.endTurn()

    expect(
      updates.find(({ type }) => type === 'combatAbilityUsed')
    ).toMatchObject({ targetIds: [me] })
  })

  it('REQ-314 (D-234): o golpe sai com a vida logo após o dano e o gatilho gera a própria transição', async () => {
    const regrow = effect([{ kind: 'heal', amount: 4 }], {
      cost: [{ kind: 'donateLife', amount: 1 }],
      trigger: { kind: 'onElementDamageTaken', element: 'fire' },
    })
    const game = await started({
      abilities: [ability({ target: 'opponent', power: 10, element: 'fire' })],
      enemies: 1,
      enemy: {
        abilities: [
          ability({ id: 'regrow', form: 'passive', effects: [regrow] }),
        ],
        abilityIds: ['regrow'],
      },
    })
    const enemyId = game.enemyId()

    const updates = await game.use('skill', { targetId: enemyId })

    const strike = updates[1]
    if (strike.type !== 'combatDamageResolved') throw new Error(strike.type)
    expect(strike.targetHealth).toBe(30 - strike.damage)
    expect(updates[2]).toMatchObject({
      type: 'combatHealthChanged',
      actorId: enemyId,
      targetId: enemyId,
      amount: -1,
      targetHealth: 29 - strike.damage,
    })
    expect(updates[3]).toMatchObject({
      type: 'combatHealthChanged',
      amount: 4,
      targetHealth: 33 - strike.damage,
    })
    expect(game.battle().enemies[0].health).toBe(33 - strike.damage)
  })
})

describe('REQ-316: informações do inimigo', () => {
  const single = {
    kind: 'revealEnemyInfo',
    target: 'enemy',
    info: ['modifiers'],
  } as const
  const all = {
    ...single,
    target: 'allEnemies',
    info: ['vigor', 'abilities'],
  } as const
  const infos = (game: Awaited<ReturnType<typeof started>>) =>
    game.battle().enemies.map((e) => e.revealedInfo)
  it('cenários 1, 2, 3 e 5: escolhe um, acumula para todos e reinicia', async () => {
    const setup = {
      item: effect([single]),
      abilities: [ability({ effects: [effect([all, all])] })],
    }
    const game = await started(setup)
    expect(infos(game)).toEqual([[], []])
    const targetIds = [game.enemyId()]
    expect(await game.activate(targetIds[0])).toMatchObject([
      { type: 'combatEffectActivated', targetIds },
      {
        type: 'combatEnemyInfoRevealed',
        targetIds,
        info: single.info,
        actorId: me,
      },
    ])
    expect(infos(game)).toEqual([single.info, []])
    const updates = await game.use('skill')
    expect(updates.slice(1)).toEqual(
      [1, 2].map(() =>
        expect.objectContaining({
          type: 'combatEnemyInfoRevealed',
          info: all.info,
          targetIds: [game.enemyId(), game.enemyId(1)],
        })
      )
    )
    expect(infos(game)).toEqual([
      ['modifiers', 'abilities', 'vigor'],
      ['abilities', 'vigor'],
    ])
    expect(infos(await started(setup))).toEqual([[], []])
  })
  it('REQ-338 — FEAT-59 5: revelar as habilidades de quem impede o Reforço', async () => {
    const presence = ability({
      id: 'presence',
      form: 'passive',
      effects: [
        {
          ...effect([{ kind: 'forbidAttackBoost' }]),
          duration: { kind: 'infinite' },
          mark: 'buff',
        },
      ],
    })
    const game = await started({
      item: effect([{ ...single, info: ['abilities'] }]),
      enemy: { abilities: [presence] },
    })
    expect(game.view().boostTargetIds).toEqual([])
    await game.activate(game.enemyId())
    expect(infos(game)[0]).toEqual(['abilities'])
    expect(game.view().card.enemies[0].abilities.map(({ id }) => id)).toContain(
      'presence'
    )
  })
  it('todos sem escolha, exceto derrotados', async () => {
    const game = await started({ item: effect([all]) })
    game.battle().enemies[1].health = 0
    expect((await game.activate())[1]).toMatchObject({
      targetIds: [game.enemyId()],
    })
    expect(infos(game)).toEqual([['abilities', 'vigor'], []])
  })
  it('área revela cada atingido e emite uma transição para todos', async () => {
    const game = await started({
      abilities: [
        ability({
          target: 'allOpponents',
          form: 'area',
          power: 1,
          effects: [effect([single, all])],
        }),
      ],
    })
    const updates = await game.use('skill')
    expect(
      updates.filter(
        (u) => u.type === 'combatEnemyInfoRevealed' && u.info.includes('vigor')
      )
    ).toHaveLength(1)
    expect(infos(game)).toEqual(
      [0, 1].map(() => ['modifiers', 'abilities', 'vigor'])
    )
  })
  it.each([0, 500])(
    'ataque com precisão %i só revela se acertar',
    async (accuracy) => {
      const game = await started({
        player: {
          modifiers: {
            ...makePlayerState().modifiers,
            accuracy,
            celerity: 500,
          },
        },
        abilities: [
          ability({
            target: 'opponent',
            power: 1,
            effects: [effect([single, all])],
          }),
        ],
      })
      const updates = await game.use('skill', { targetId: game.enemyId() })
      expect(
        updates.filter((u) => u.type === 'combatEnemyInfoRevealed')
      ).toHaveLength(accuracy ? 2 : 0)
      expect(infos(game)).toEqual(
        accuracy
          ? [
              ['modifiers', 'abilities', 'vigor'],
              ['abilities', 'vigor'],
            ]
          : [[], []]
      )
    }
  )
  it('gatilho allEnemies após golpe fatal revela os sobreviventes', async () => {
    const game = await started({
      abilities: [
        ability({
          target: 'opponent',
          power: 500,
          element: 'fire',
          effects: [
            effect([all], { trigger: { kind: 'onElementalAdvantageHit' } }),
          ],
        }),
      ],
      enemy: { element: 'frost' },
    })
    const updates = await game.use('skill', { targetId: game.enemyId() })
    expect(updates).toContainEqual(
      expect.objectContaining({
        type: 'combatEnemyInfoRevealed',
        targetIds: [game.enemyId(1)],
      })
    )
    expect(infos(game)).toEqual([[], ['abilities', 'vigor']])
  })
  it('gatilho de zona revela todos os vivos', async () => {
    const game = await started({
      abilities: [ability()],
      zoneEffects: [
        makeZoneEffect({
          trigger: {
            kind: 'onAbilityUsed',
            slots: [],
            excludeSlots: [],
            tags: [],
            cardId: null,
          },
          activation: [all],
          duration: { kind: 'immediate' },
        }),
      ],
    })
    await game.use('skill')
    expect(infos(game)).toEqual([
      ['abilities', 'vigor'],
      ['abilities', 'vigor'],
    ])
  })
  it('gatilho no atingido após a perda de vida', async () => {
    const game = await started({
      abilities: [
        ability({
          target: 'opponent',
          power: 1,
          element: 'fire',
          effects: [
            effect([single, { kind: 'loseLife', amount: 1 }], {
              trigger: { kind: 'onElementalAdvantageHit' },
            }),
          ],
        }),
      ],
      enemy: { element: 'frost' },
    })
    const updates = await game.use('skill', { targetId: game.enemyId(1) })
    expect(updates.slice(-2).map((u) => u.type)).toEqual([
      'combatHealthChanged',
      'combatEnemyInfoRevealed',
    ])
    expect(infos(game)).toEqual([[], single.info])
  })
})
