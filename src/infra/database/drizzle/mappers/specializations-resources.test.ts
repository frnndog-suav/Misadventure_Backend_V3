import { describe, expect, it } from 'vitest'

import type { TItemCard } from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TActivation,
  TEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'

import {
  makeEffect,
  makeItemCard,
} from '../../../../../test/factories/make-card'
import {
  ability,
  flat,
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
