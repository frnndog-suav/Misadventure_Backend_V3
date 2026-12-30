import { describe, expect, it } from 'vitest'

import type { TCombatUpdate } from '@/domain/campaign/enterprise/combat'
import type { TPlayerState } from '@/domain/campaign/enterprise/entities/party-member'
import { DEFAULT_EQUIPMENT_STATE } from '@/domain/campaign/enterprise/equipment-state'
import type { TItemCard } from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TActivation,
  TEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'

import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'

import {
  makeEffect,
  makeEquipmentCard,
  makeItemCard,
} from '../../../../../test/factories/make-card'
import { makePlayerState } from '../../../../../test/factories/make-party'
import {
  ability,
  caster,
  flat,
  granted,
  neighbor,
  passive,
  setup,
  spec,
  type TSetup,
} from '../../../../../test/factories/make-specialization-game'

// FEAT-60, lote 6: recursos e serviços (REQ-387 a REQ-395).

const consumable = (
  id: string,
  tags: string[],
  activation: TEffect['activation'],
  override: Partial<TEffect> = {}
): TItemCard =>
  makeItemCard({
    id: `fixture.${id}`,
    name: id,
    itemCategory: 'consumable',
    tags,
    effects: [
      makeEffect({
        text: 'Use.',
        trigger: null,
        cost: [{ kind: 'consumeSelf' }],
        activation,
        duration: { kind: 'immediate' },
        mark: null,
        ...override,
      }),
    ],
  })
const heal = (amount: number): TActivation => ({ kind: 'heal', amount })
const potion = consumable('potion', ['poção'], [heal(5)])
const tonic = consumable(
  'tonic',
  ['Elixir'],
  [{ kind: 'restoreVigor', amount: 5 }]
)
const herb = consumable(
  'herb',
  ['Erva'],
  [heal(3), { kind: 'restoreVigor', amount: 5 }]
)
const balm = consumable(
  'balm',
  ['Unguento'],
  [flat('defense', 4), flat('attack', -2)],
  { duration: { kind: 'untilEndOfTurn' }, mark: 'buff' }
)
const bread = consumable('bread', ['Comida'], [heal(5)])
const bomb = consumable('bomb', [], [{ kind: 'effectDamage', amount: 10 }])
const items = [potion, tonic, herb, balm, bread, bomb]

const priest = spec('priest', 'Sacerdote', [
  passive([{ kind: 'healingBonus', percent: 30 }]),
])
const pharmacist = spec('pharmacist', 'Farmacêutico', [
  passive([
    {
      kind: 'consumableBonus',
      tags: ['Poção', 'Elixir', 'Unguento', 'Infusão', 'Antídoto'],
      percent: 50,
      modifiers: true,
      allies: true,
    },
  ]),
])
const naturalist = spec('naturalist', 'Naturalista', [
  passive([
    {
      kind: 'consumableBonus',
      tags: ['Erva', 'Planta'],
      percent: 50,
      modifiers: false,
      allies: false,
    },
  ]),
])
const bomber = spec('bomber', 'Bombardeiro', [
  passive([{ kind: 'damageConsumableBonus', percent: 50, allEnemies: true }]),
])

const stocked = ({ player, ...rest }: TSetup) =>
  setup({
    cards: items,
    ...rest,
    player: {
      health: 10,
      vigor: 10,
      inventory: items.map(({ id }) => ({ cardId: id, quantity: 2 })),
      ...player,
    },
  })
type TGame = ReturnType<typeof setup>
const use = (game: TGame, card: TItemCard, extra: object = {}) =>
  game.accept({
    type: 'prepare',
    operation: 'activate',
    cardId: card.id,
    effectIndex: 0,
    ...extra,
  })
const inCombat = (game: TGame, card: TItemCard, targetId?: string) =>
  game.accept({
    type: 'activateCombatEffect',
    ...game.turn(),
    effectId: game
      .combat()
      .effects.find(
        ({ origin }) => 'cardId' in origin && origin.cardId === card.id
      )!.effectId,
    ...(targetId && { targetId }),
  })

describe('REQ-387 e REQ-388: curas e consumíveis mais fortes', () => {
  it('REQ-387: Sacerdote cura 30% mais com item, dentro e fora de combate', async () => {
    const game = stocked({ specializations: [priest] })
    await use(game, potion)
    expect(game.player().health).toBe(16)
    await game.start()
    await inCombat(game, bread)
    expect(game.player().health).toBe(22)
  })

  it('REQ-387: Recuperar cura o mesmo com e sem o Sacerdote', async () => {
    const recovered = async (specializations: (typeof priest)[]) => {
      const game = stocked({ specializations })
      await game.accept({ type: 'recover', option: 'none' })
      return game.player().health
    }
    expect(await recovered([priest])).toBe(await recovered([]))
  })

  it('REQ-387: a cura de uma habilidade e a de outra especialização aumentam', async () => {
    const game = stocked({
      specializations: [
        priest,
        spec('celestial', 'Celestial', [
          makeEffect({
            text: 'Cura.',
            trigger: { kind: 'onElementAbilityDamage', element: 'celestial' },
            cost: [],
            activation: [heal(4)],
            duration: { kind: 'immediate' },
            mark: null,
          }),
        ]),
      ],
      weapon: {
        abilities: [
          ability({
            id: 'mend',
            target: 'self',
            power: null,
            effects: [
              makeEffect({
                text: 'Cura.',
                trigger: null,
                cost: [],
                activation: [heal(5)],
                duration: { kind: 'immediate' },
                mark: null,
              }),
            ],
          }),
          ability({ element: 'celestial' }),
        ],
      },
    })
    await game.start()
    await game.useAbility('mend')
    expect(game.player().health).toBe(16)
    await game.useAbility('strike', 0)
    expect(game.player().health).toBe(21)
  })

  it('REQ-388: Farmacêutico aumenta cura, Vigor e modificadores das etiquetas', async () => {
    const game = stocked({ specializations: [pharmacist] })
    await use(game, potion)
    expect(game.player().health).toBe(17)
    await use(game, bread)
    expect(game.player().health).toBe(22)
    await use(game, tonic)
    expect(game.player().vigor).toBe(17)
    await use(game, balm)
    expect(game.player().statuses[0].activation).toEqual([
      flat('defense', 6),
      flat('attack', -2),
    ])
  })

  it('REQ-388: os percentuais do mesmo efeito se somam', async () => {
    const game = stocked({ specializations: [priest, pharmacist] })
    await use(game, potion)
    // ⌊5 × 1,8⌋
    expect(game.player().health).toBe(19)
  })

  it('REQ-388: Naturalista aumenta Erva, e não Poção', async () => {
    const game = stocked({ specializations: [naturalist] })
    await use(game, herb)
    expect(game.player()).toMatchObject({ health: 14, vigor: 17 })
    await use(game, potion)
    expect(game.player().health).toBe(19)
  })

  it('REQ-396: sem a trava, nada aumenta', async () => {
    const game = stocked({
      specializations: [priest, pharmacist, naturalist, bomber],
      deckLockMet: false,
    })
    await use(game, potion)
    expect(game.player().health).toBe(15)
    await game.start()
    expect(
      game
        .combat()
        .effects.find(
          ({ origin }) => 'cardId' in origin && origin.cardId === bomb.id
        )!.targetIds
    ).toHaveLength(1)
  })
})

describe('REQ-390: Bombardeiro', () => {
  it('REQ-390: a bomba atinge todos os inimigos, sem alvo, com 50% a mais', async () => {
    const game = stocked({ specializations: [bomber], enemies: 3 })
    await game.start()
    const option = game
      .combat()
      .effects.find(
        ({ origin }) => 'cardId' in origin && origin.cardId === bomb.id
      )!
    expect(option.targetIds).toEqual([])
    await expect(inCombat(game, bomb, game.enemies()[0].id)).rejects.toThrow()
    const updates = await inCombat(game, bomb)
    expect(game.enemies().map(({ health }) => health)).toEqual([485, 485, 485])
    expect(
      updates.find(({ type }) => type === 'combatEffectActivated')
    ).toMatchObject({ targetIds: game.enemies().map(({ id }) => id) })
  })

  it('REQ-390: sem a especialização, a bomba atinge só o alvo', async () => {
    const game = stocked({ specializations: [], enemies: 2 })
    await game.start()
    await inCombat(game, bomb, game.enemies()[1].id)
    expect(game.enemies().map(({ health }) => health)).toEqual([500, 490])
  })
})

describe('REQ-389: consumível em aliado', () => {
  const allies = (game: TGame, card: TItemCard) =>
    game.view().activatableEffects.find(({ cardId }) => cardId === card.id)!
      .allyTargetIds
  const group = (over: Partial<TSetup> = {}) =>
    stocked({
      specializations: [pharmacist],
      helpers: [
        { health: 10 },
        { health: 10, zoneId: neighbor },
        { health: 0, down: true },
      ],
      ...over,
    })

  it('REQ-389: só quem está de pé na mesma zona, e só nas etiquetas', async () => {
    const game = group()
    expect(allies(game, potion)).toEqual(['helper-1'])
    expect(allies(game, bread)).toEqual([])
    expect(allies(group({ deckLockMet: false }), potion)).toEqual([])
  })

  it('REQ-389: quem usa paga e o aliado recebe a cura e o status', async () => {
    const game = group()
    await use(game, potion, { targetMemberId: 'helper-1' })
    await use(game, balm, { targetMemberId: 'helper-1' })
    const [owner, ally] = game.party().members.map(({ player }) => player)
    expect(owner).toMatchObject({ health: 10, statuses: [] })
    expect(owner.inventory[0].quantity).toBe(1)
    expect(ally.health).toBe(17)
    expect(ally.statuses).toMatchObject([{ sourceCardId: balm.id }])
  })

  it('REQ-389: alvo fora da lista é recusado, sem mudança', async () => {
    for (const [card, targetMemberId] of [
      [potion, 'helper-2'],
      [potion, 'helper-3'],
      [potion, 'ninguém'],
      [bread, 'helper-1'],
    ] as const) {
      const game = group()
      await expect(use(game, card, { targetMemberId })).rejects.toThrow(
        'targetUnavailable'
      )
      expect(game.player().inventory).toHaveLength(items.length)
      expect(game.player().inventory[0].quantity).toBe(2)
    }
    const game = group()
    await use(game, potion, { targetMemberId: 'member-1' })
    expect(game.player().health).toBe(17)
  })

  it('REQ-389: em combate, o alvo é quem usa ou um aliado de pé', async () => {
    const game = stocked({ specializations: [pharmacist] })
    await game.start()
    const targets = () =>
      game
        .combat()
        .effects.find(
          ({ origin }) => 'cardId' in origin && origin.cardId === potion.id
        )!.targetIds
    expect(targets()).toEqual([])
    game.joinAllies({ health: 10 })
    expect(targets()).toEqual(['member-1', 'ally-1'])
    await expect(inCombat(game, potion)).rejects.toThrow()
    const updates = await inCombat(game, potion, 'ally-1')
    expect(game.party().members.map(({ player }) => player.health)).toEqual([
      10, 17,
    ])
    expect(
      updates.find(({ type }) => type === 'combatHealthChanged')
    ).toMatchObject({ actorId: 'member-1', targetId: 'ally-1', amount: 7 })
    await inCombat(game, potion, 'member-1')
    expect(game.player().health).toBe(17)
  })
})

const thief = spec('thief', 'Ladrão', [
  passive([{ kind: 'marketPriceModifier', buyPercent: -15, sellPercent: 0 }]),
  makeEffect({
    text: 'Role um D20 pelo ouro.',
    trigger: { kind: 'onCombatWon' },
    cost: [],
    activation: [{ kind: 'rollGold', minimum: 15, amount: 10 }],
    duration: { kind: 'immediate' },
    mark: null,
  }),
])

describe('REQ-391: Construtor', () => {
  const builder = spec('builder', 'Construtor', [
    passive([
      {
        kind: 'refinedEquipmentBonus',
        modifier: 'defense',
        amount: 1,
        slots: ['head', 'torso', 'legs', 'feet', 'shield'],
        max: 2,
      },
    ]),
  ])
  const armor = (['head', 'torso', 'legs', 'feet'] as const).map((slot) =>
    makeEquipmentCard({
      id: `fixture.armor-${slot}`,
      slot,
      abilities: [],
      effects: [],
      modifiers: [],
      peakRequirement: slot === 'feet' ? 99 : null,
    })
  )
  const refined = { ...DEFAULT_EQUIPMENT_STATE, refinement: 1 }
  const bonus = (
    slots: ('head' | 'torso' | 'legs' | 'feet' | 'weapon')[],
    over: Partial<TSetup> = {},
    player: Partial<TPlayerState> = {}
  ) => {
    const game = setup({
      specializations: [builder],
      cards: armor,
      weapon: {},
      ...over,
      player: {
        equipment: {
          ...makePlayerState().equipment,
          weapon: 'fixture.sword',
          head: armor[0].id,
          torso: armor[1].id,
          legs: armor[2].id,
          feet: armor[3].id,
        },
        equipmentStates: Object.fromEntries(
          slots.map((slot) => [slot, refined])
        ),
        ...player,
      },
    })
    return {
      game,
      amount:
        game
          .view()
          .modifierBreakdown.defense.find(({ label }) => label === 'Construtor')
          ?.amount ?? 0,
    }
  }

  it('REQ-391: conta o refinado em uso nos slots, até o teto', () => {
    expect(bonus([]).amount).toBe(0)
    expect(bonus(['head']).amount).toBe(1)
    expect(bonus(['head', 'torso']).amount).toBe(2)
    expect(bonus(['head', 'torso', 'legs']).amount).toBe(2)
  })

  it('REQ-391: arma, sem Pico, quebrado e trava não cumprida não contam', () => {
    expect(bonus(['weapon', 'feet']).amount).toBe(0)
    expect(bonus(['head'], {}, { brokenEquipment: ['head'] }).amount).toBe(0)
    expect(bonus(['head'], { deckLockMet: false }).amount).toBe(0)
  })

  it('REQ-391: vale também em combate', async () => {
    const { game } = bonus(['head', 'torso'])
    const outside = game.view().effectiveModifiers.defense
    await game.start()
    expect(game.modifiers().defense).toBe(outside)
    expect(
      game.breakdown().defense.find(({ label }) => label === 'Construtor')
    ).toMatchObject({ amount: 2 })
  })
})

describe('REQ-395: Ladrão na vitória', () => {
  const won = async (seed: number, over: Partial<TSetup> = {}) => {
    const game = setup({
      specializations: [thief],
      seed,
      enemy: { health: 1 },
      ...over,
      player: { ...caster(), gold: 5, ...over.player },
    })
    await game.start()
    const updates = await game.attack()
    return {
      game,
      rolls: updates.filter(({ type }) => type === 'combatGoldRolled'),
      types: updates.map(({ type }) => type),
    }
  }
  const seeds = Array.from({ length: 30 }, (_, seed) => seed + 1)

  it('REQ-395: 15 ou mais dá 10 de ouro, com aviso antes do fim do combate', async () => {
    const seen = new Set<boolean>()
    for (const seed of seeds) {
      const { game, rolls, types } = await won(seed)
      expect(rolls).toHaveLength(1)
      const [roll] = rolls as Extract<
        TCombatUpdate,
        { type: 'combatGoldRolled' }
      >[]
      const gold = roll.roll >= 15 ? 10 : 0
      expect(roll).toMatchObject({
        memberId: 'member-1',
        text: 'Role um D20 pelo ouro.',
        minimum: 15,
        gold,
      })
      expect(game.player().gold).toBe(5 + gold)
      expect(types.indexOf('combatGoldRolled')).toBeLessThan(
        types.indexOf('combatEnded')
      )
      expect((await won(seed)).rolls).toEqual(rolls)
      seen.add(gold > 0)
    }
    expect(seen.size).toBe(2)
  })

  it('REQ-395: a bolsa cheia limita o ganho, e a trava não cumprida não rola', async () => {
    const lucky = await Promise.all(seeds.map((seed) => won(seed))).then(
      (all) => seeds[all.findIndex(({ game }) => game.player().gold === 15)]
    )
    const purse = GAME_CONFIG_DEFAULTS.purseCapacity
    const { game, rolls } = await won(lucky, { player: { gold: purse - 3 } })
    expect(rolls).toMatchObject([{ gold: 3 }])
    expect(game.player().gold).toBe(purse)
    expect((await won(lucky, { deckLockMet: false })).rolls).toEqual([])
  })

  it('REQ-395: em grupo, cada dono de pé rola o seu', async () => {
    const game = setup({
      specializations: [thief],
      enemy: { health: 1 },
      player: caster(),
    })
    await game.start()
    game.joinAllies(
      { specializations: [granted('thief')], gold: 0 },
      { gold: 0 }
    )
    const updates = await game.attack()
    const rolls = updates.flatMap((update) =>
      update.type === 'combatGoldRolled' ? [update.memberId] : []
    )
    expect(rolls.sort()).toEqual(['ally-1', 'member-1'])
  })
})

describe('REQ-393: Vasculhar', () => {
  const perTurn = (activation: TActivation) =>
    passive([activation], {
      limit: { uses: 1, per: 'turn' },
    })
  const forager = spec('forager', 'Naturalista', [
    perTurn({ kind: 'extraScavenge', count: 1 }),
  ])
  const gadgeteer = spec('gadgeteer', 'Engenhoqueiro', [
    perTurn({ kind: 'freeScavenge' }),
  ])
  const rod = makeItemCard({
    id: 'fixture.rod',
    itemCategory: 'tool',
    toolKind: 'fishing-rod',
    scavengeZoneTypes: ['urban'],
  })
  const fish = makeItemCard({
    id: 'fixture.fish',
    itemCategory: 'material',
    scavengeTool: 'fishing-rod',
  })
  const shell = makeItemCard({ id: 'fixture.shell', itemCategory: 'material' })
  const filler = Array.from(
    { length: GAME_CONFIG_DEFAULTS.inventoryCapacity },
    (_, index) =>
      makeItemCard({ id: `fixture.filler-${index}`, itemCategory: 'material' })
  )
  const full = (free: number) => [
    { cardId: rod.id, quantity: 1 },
    ...filler
      .slice(0, GAME_CONFIG_DEFAULTS.inventoryCapacity - 1 - free)
      .map(({ id }) => ({ cardId: id, quantity: 1 })),
  ]
  const scavenger = (
    specializations: TSetup['specializations'],
    { player, ...over }: Partial<TSetup> = {}
  ) =>
    setup({
      specializations,
      cards: [rod, fish, shell, ...filler],
      zone: { zoneActions: ['scavenge'] },
      reward: [fish.id, shell.id],
      ...over,
      player: { inventory: [{ cardId: rod.id, quantity: 1 }], ...player },
    })
  const scavenge = (game: TGame) =>
    game.accept({ type: 'scavenge', cardId: fish.id })
  it('REQ-409: Vasculhar válido quebra uma ferramenta, recusa preserva o estoque', async () => {
    const game = scavenger([], {
      cards: [{ ...rod, breakOnScavenge: true }, fish, shell],
      player: { inventory: [{ cardId: rod.id, quantity: 2 }] },
    })
    await expect(
      game.accept({ type: 'scavenge', cardId: shell.id })
    ).rejects.toThrow()
    expect(game.player().inventory[0].quantity).toBe(2)
    await scavenge(game)
    expect(game.player().inventory[0]).toEqual({ cardId: rod.id, quantity: 1 })
    await scavenge(game)
    expect(game.player().inventory.some((s) => s.cardId === rod.id)).toBe(false)
  })
  const points = (game: TGame) => game.party().turn.actionPoints
  const deckOf = (game: TGame) => game.party().rewardDecks[0].cards

  it('REQ-393: o Engenhoqueiro poupa o ponto uma vez por vez', async () => {
    const game = scavenger([gadgeteer])
    const start = points(game)
    expect(game.view().freeScavenge).toBe(true)
    await scavenge(game)
    expect(points(game)).toBe(start)
    expect(game.view().freeScavenge).toBe(false)
    game.reopen()
    expect(game.view().freeScavenge).toBe(false)
    await scavenge(game)
    expect(points(game)).toBe(start - 1)
  })

  it('REQ-393: grátis mesmo com 0 pontos; sem o uso, a ação sai da lista', async () => {
    const game = scavenger([gadgeteer], { actionPoints: 0 })
    expect(game.view().availableActions).toContain('scavenge')
    await scavenge(game)
    expect(points(game)).toBe(0)
    expect(game.view().availableActions).not.toContain('scavenge')
    await expect(scavenge(game)).rejects.toThrow('noActionPoints')
  })

  it('REQ-393: a vez seguinte devolve os usos', async () => {
    const game = scavenger([gadgeteer, forager])
    await scavenge(game)
    expect(game.party().turn.effectUsage).toHaveLength(2)
    await game.accept({ type: 'endTurn' })
    expect(game.party().turn.effectUsage).toBeUndefined()
    expect(game.view().freeScavenge).toBe(true)
  })

  it('REQ-393: recusado, nenhum uso é gasto; trava não cumprida não ajuda', async () => {
    const game = scavenger([gadgeteer, forager])
    await expect(
      game.accept({ type: 'scavenge', cardId: shell.id })
    ).rejects.toThrow('notScavengeable')
    expect(game.party().turn.effectUsage).toBeUndefined()
    const locked = scavenger([gadgeteer, forager], { deckLockMet: false })
    const start = points(locked)
    expect(locked.view().freeScavenge).toBe(false)
    await scavenge(locked)
    expect(points(locked)).toBe(start - 1)
    expect(locked.view().lastScavenge!.extra).toBeNull()
  })

  it('REQ-393: o Naturalista leva a carta do topo, uma vez por vez', async () => {
    const game = scavenger([forager], {
      reward: [fish.id, shell.id, shell.id],
    })
    await scavenge(game)
    expect(game.view().lastScavenge).toEqual({
      cardId: fish.id,
      found: true,
      delivery: 'inventory',
      extra: { cardId: shell.id, delivery: 'inventory' },
    })
    expect(game.player().inventory).toHaveLength(3)
    expect(deckOf(game)).toEqual([shell.id])
    await scavenge(game)
    expect(game.view().lastScavenge).toMatchObject({
      found: false,
      extra: null,
    })
    expect(deckOf(game)).toEqual([shell.id])
  })

  it('REQ-393: sem a carta procurada, a extra ainda vem; deck vazio não dá nada', async () => {
    const game = scavenger([forager], { reward: [fish.id] })
    await scavenge(game)
    expect(game.view().lastScavenge).toMatchObject({ found: true, extra: null })
    await game.accept({ type: 'endTurn' })

    const other = scavenger([forager])
    Object.assign(other.party().rewardDecks[0], { cards: [shell.id] })
    await scavenge(other)
    expect(other.view().lastScavenge).toMatchObject({
      found: false,
      delivery: 'none',
      extra: { cardId: shell.id, delivery: 'inventory' },
    })
  })

  it('REQ-393: sem espaço só para a extra, abre a escolha', async () => {
    for (const choice of ['leave', 'keep'] as const) {
      const game = scavenger([forager], { player: { inventory: full(1) } })
      await scavenge(game)
      const [reward] = game.party().pendingRewards
      expect(reward.cardId).toBe(shell.id)
      expect(game.view().lastScavenge).toMatchObject({
        delivery: 'inventory',
        extra: { cardId: shell.id, delivery: 'pending' },
      })
      game.reopen()
      await game.accept({
        type: 'resolveReward',
        rewardId: reward.id,
        choice,
        ...(choice === 'keep' && {
          discard: [{ cardId: filler[0].id, space: 'inventory', copies: 1 }],
        }),
      })
      expect(game.view().lastScavenge).toEqual({
        cardId: fish.id,
        found: true,
        delivery: 'inventory',
        extra: {
          cardId: shell.id,
          delivery: choice === 'keep' ? 'inventory' : 'left',
        },
      })
      expect(deckOf(game)).toEqual(choice === 'keep' ? [] : [shell.id])
    }
  })

  it('REQ-393: sem espaço para as duas, a extra volta ao fundo', async () => {
    const game = scavenger([forager], { player: { inventory: full(0) } })
    await scavenge(game)
    const [reward, ...others] = game.party().pendingRewards
    expect(others).toEqual([])
    expect(reward.cardId).toBe(fish.id)
    expect(deckOf(game)).toEqual([shell.id])
    await game.accept({
      type: 'resolveReward',
      rewardId: reward.id,
      choice: 'leave',
    })
    expect(game.view().lastScavenge).toEqual({
      cardId: fish.id,
      found: true,
      delivery: 'left',
      extra: { cardId: shell.id, delivery: 'returned' },
    })
  })
})
