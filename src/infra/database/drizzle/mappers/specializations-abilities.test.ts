import { describe, expect, it } from 'vitest'

import type { TPlayerState } from '@/domain/campaign/enterprise/entities/party-member'
import type {
  TElement,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TEffect,
  TTrigger,
} from '@/domain/catalog/enterprise/value-objects/effect'

import {
  makeEffect,
  makeMountCard,
} from '../../../../../test/factories/make-card'
import {
  ability,
  caster,
  damages,
  flat,
  passive,
  setup,
  spec,
} from '../../../../../test/factories/make-specialization-game'

// FEAT-60, lote 4: efeitos sobre habilidades (REQ-371 a REQ-376).

const using = (
  filters: Partial<Extract<TTrigger, { kind: 'whileUsingAbility' }>>,
  activation: TEffect['activation']
) =>
  passive(activation, {
    trigger: {
      kind: 'whileUsingAbility',
      forms: [],
      elements: [],
      sourceTags: [],
      maxHealthPercent: null,
      ...filters,
    },
  })
const cheaper = (percent: number) =>
  ({ kind: 'abilityVigorCostModifier', percent }) as const

const archer = spec('archer', 'Arqueiro', [
  using({ forms: ['projectile'] }, [flat('attack', 4), cheaper(-15)]),
])
const fist = spec('elemental-fist', 'Punho Elemental', [
  using({ elements: ['fire', 'frost'], sourceTags: ['manopla', 'garra'] }, [
    flat('attack', 5),
    cheaper(-20),
  ]),
])
const fiendish = spec('fiendish', 'Trevoso', [
  using({ elements: ['dark'], maxHealthPercent: 50 }, [flat('attack', 6)]),
])
const summoner = spec('summoner', 'Invocador', [
  passive([{ kind: 'channelChargeModifier', amount: -1 }]),
])

const vigor = (amount: number) => [{ kind: 'spendVigor', amount }] as const
const channel = (chargesRequired: number): Partial<TExecutableAbility> => ({
  form: 'channeled',
  channel: { chargesRequired, releaseForm: 'projectile' },
  usesPerTurn: 5,
  power: 10,
})
/** Precisão de sobra: o golpe à distância não erra. */
const sure: Partial<TPlayerState> = caster({ accuracy: 1000 })

async function strike(
  specialization: ReturnType<typeof spec>,
  override: Partial<TExecutableAbility>,
  options: Partial<Parameters<typeof setup>[0]> = {}
) {
  const game = setup({
    specializations: [specialization],
    player: sure,
    ...options,
    weapon: { ...options.weapon, abilities: [ability(override)] },
  })
  await game.start()
  const updates = await game.useAbility(
    'strike',
    override.target === 'allOpponents' ? undefined : 0
  )
  return { game, dealt: damages(updates) }
}

describe('REQ-371: bônus pela habilidade usada', () => {
  // (4 + 10) × 1,3 = 18 e (4 + 4 + 10) × 1,3 = 23.
  it.each<[TExecutableAbility['form'], number]>([
    ['projectile', 23],
    ['targeted', 18],
  ])('REQ-373: Arqueiro com a forma %s causa %i', async (form, damage) => {
    const { dealt } = await strike(archer, { form, power: 10 })
    expect(dealt).toEqual([damage])
  })

  it('REQ-371: a Canalizada conta pela forma de liberação', async () => {
    const { dealt } = await strike(archer, channel(1))
    expect(dealt).toEqual([23])
  })

  it('REQ-371: na Área, vale em todos os alvos', async () => {
    const area = spec('archer', 'Arqueiro', [
      using({ forms: ['area'] }, [flat('attack', 4)]),
    ])
    const { dealt } = await strike(
      area,
      { form: 'area', target: 'allOpponents', power: 10 },
      { enemies: 2 }
    )
    // Metade de 23 em cada um.
    expect(dealt).toEqual([11, 11])
  })

  it('REQ-371: fica fora do ataque básico, da ficha e dos status', async () => {
    const game = setup({
      specializations: [archer],
      player: sure,
      weapon: { abilities: [ability({ form: 'projectile' })] },
    })
    await game.start()
    const { effectiveModifiers, modifierBreakdown, statuses } = game.view()

    expect(effectiveModifiers.attack).toBe(5)
    expect(
      modifierBreakdown.attack.some(({ label }) => label === 'Arqueiro')
    ).toBe(false)
    expect(statuses).toEqual([])
    expect(damages(await game.attack())).toEqual([5])
  })

  it('REQ-371: sem a trava, nada vale', async () => {
    const { game, dealt } = await strike(
      archer,
      { form: 'projectile', power: 10, cost: vigor(20) },
      { deckLockMet: false }
    )
    expect(dealt).toEqual([18])
    expect(game.player().vigor).toBe(10)
  })

  // (4 + 10) × 1,3 = 18 e (4 + 5 + 10) × 1,3 = 24.
  it.each<[TElement | null, string[], number]>([
    ['fire', ['Manopla'], 24],
    ['frost', ['garra'], 24],
    ['fire', ['espada'], 18],
    [null, ['manopla'], 18],
    ['dark', ['manopla'], 18],
  ])(
    'REQ-373: Punho Elemental com %s e %j causa %i',
    async (element, tags, damage) => {
      const { dealt } = await strike(
        fist,
        { element, power: 10 },
        { weapon: { tags } }
      )
      expect(dealt).toEqual([damage])
    }
  )

  it('REQ-371: vale o elemento trocado', async () => {
    const { dealt } = await strike(
      fist,
      { element: 'dark', power: 10 },
      {
        weapon: { tags: ['manopla'] },
        player: {
          ...sure,
          statuses: [
            {
              statusId: 'swap',
              sourceCardId: 'fixture.sword',
              effectIndex: 0,
              text: 'Troca.',
              mark: 'buff',
              activation: [
                { kind: 'changeNextAbilityElement', element: 'fire' },
              ],
              duration: { kind: 'infinite' },
              remaining: null,
            },
          ],
        },
      }
    )
    expect(dealt).toEqual([24])
  })

  // (4 + 10) × 1,3 = 18 e (4 + 6 + 10) × 1,3 = 26. Vida máxima 26.
  it.each([
    [14, 18],
    [13, 26],
  ])('REQ-373: Trevoso com %i de vida causa %i', async (health, damage) => {
    const { dealt } = await strike(
      fiendish,
      { element: 'dark', power: 10 },
      { player: { ...sure, health } }
    )
    expect(dealt).toEqual([damage])
  })

  it('REQ-371: a vida conta depois do custo', async () => {
    const { dealt } = await strike(
      fiendish,
      {
        element: 'dark',
        power: 10,
        cost: [{ kind: 'donateLife', amount: 2 }],
      },
      { player: { ...sure, health: 15 } }
    )
    expect(dealt).toEqual([26])
  })

  it('REQ-371: a mesma condição vale num equipamento', async () => {
    const game = setup({
      specializations: [],
      player: sure,
      weapon: {
        abilities: [ability({ form: 'projectile', power: 10 })],
        effects: archer.effects,
      },
    })
    await game.start()
    expect(damages(await game.useAbility('strike', 0))).toEqual([23])
  })

  it('REQ-371: a montaria não tem etiqueta', async () => {
    const mount = makeMountCard({
      id: 'fixture.steed',
      effects: [],
      abilities: [ability({ element: 'fire', power: 10 })],
    })
    const tagless = spec('elemental-fist', 'Punho Elemental', [
      using({ elements: ['fire'] }, [flat('attack', 5)]),
    ])
    for (const [specialization, damage] of [
      [fist, 18],
      [tagless, 24],
    ] as const) {
      const game = setup({
        specializations: [specialization],
        cards: [mount],
        player: {
          ...sure,
          mount: { cardId: mount.id, inventory: [], tcgFolder: [] },
        },
      })
      await game.start()
      const updates = await game.accept({
        type: 'useAbility',
        ...game.turn(),
        abilityId: 'strike',
        mountAbility: true,
        targetId: game.enemies()[0].id,
      })
      expect(damages(updates)).toEqual([damage])
    }
  })

  it('REQ-371: a simulação da IA usa o mesmo bônus', async () => {
    const game = setup({ specializations: [archer], player: sure })
    await game.start()
    const { forecastPlayer } = game.forecast()
    const used = { forms: ['projectile'], element: null, tags: [] } as const

    expect(forecastPlayer(game.player(), 10, true).modifiers.attack).toBe(18)
    expect(
      forecastPlayer(game.player(), 10, true, undefined, used).modifiers.attack
    ).toBe(23)
  })
})

describe('REQ-372: custo em Vigor', () => {
  it.each<[string, Partial<TExecutableAbility>, number]>([
    ['archer', { form: 'projectile' }, 17],
    ['archer', { form: 'targeted' }, 20],
    ['elemental-fist', { element: 'fire' }, 16],
    ['elemental-fist', { element: null }, 20],
  ])('REQ-372: %s com %j paga %i', async (id, override, cost) => {
    const game = setup({
      specializations: [archer, fist].filter((entry) => entry.id === id),
      player: sure,
      weapon: {
        tags: ['manopla'],
        abilities: [ability({ ...override, cost: vigor(20) })],
      },
    })
    await game.start()

    expect(game.combat().abilities[0].vigorCost).toBe(cost)
    await game.useAbility('strike', 0)
    expect(game.player().vigor).toBe(30 - cost)
  })

  it('REQ-372: o desconto torna possível uma habilidade cara', async () => {
    const { game } = await strike(
      archer,
      { form: 'projectile', cost: vigor(20) },
      { player: { ...sure, vigor: 17 } }
    )
    expect(game.player().vigor).toBe(0)
  })

  it('REQ-372: soma com o desconto do elemento', async () => {
    const game = setup({
      specializations: [archer],
      player: {
        ...sure,
        statuses: [
          {
            statusId: 'discount',
            sourceCardId: 'fixture.sword',
            effectIndex: 0,
            text: 'Desconto.',
            mark: 'buff',
            activation: [
              {
                kind: 'elementVigorCostModifier',
                element: 'fire',
                percent: -10,
              },
            ],
            duration: { kind: 'infinite' },
            remaining: null,
          },
        ],
      },
      weapon: {
        abilities: [
          ability({ form: 'projectile', element: 'fire', cost: vigor(10) }),
        ],
      },
    })
    await game.start()

    // 10 × 0,75 = 7,5.
    expect(game.combat().abilities[0].vigorCost).toBe(7)
  })

  it('REQ-372: vale fora de combate', async () => {
    const focus = spec('focus', 'Foco', [
      using({ elements: ['fire'] }, [cheaper(-20)]),
    ])
    const game = setup({
      specializations: [focus],
      weapon: {
        abilities: [
          ability({
            element: 'fire',
            timing: 'outsideCombat',
            target: 'self',
            power: null,
            cost: vigor(20),
            effects: [
              makeEffect({
                cost: [],
                activation: [{ kind: 'heal', amount: 1 }],
              }),
            ],
          }),
        ],
      },
    })
    await game.accept({
      type: 'prepare',
      operation: 'useAbility',
      equipmentSlot: 'weapon',
      abilityId: 'strike',
    })
    expect(game.player().vigor).toBe(14)
  })
})

describe('REQ-375: Invocador', () => {
  it.each([
    [3, 2],
    [1, 1],
  ])('REQ-375: %i cargas viram %i', async (printed, required) => {
    const game = setup({
      specializations: [summoner],
      player: sure,
      weapon: { abilities: [ability(channel(printed))] },
    })
    await game.start()

    expect(game.combat().abilityStates[0].chargesRequired).toBe(required)
    for (let charge = 1; charge < required; charge++)
      expect(damages(await game.useAbility('strike', 0))).toEqual([])
    expect(damages(await game.useAbility('strike', 0))).toEqual([18])
  })

  it('REQ-375: sem a trava, pede as cargas da carta', async () => {
    const game = setup({
      specializations: [summoner],
      deckLockMet: false,
      weapon: { abilities: [ability(channel(3))] },
    })
    await game.start()
    expect(game.combat().abilityStates[0].chargesRequired).toBe(3)
  })

  it('REQ-375: fora da Canalizada, é nulo', async () => {
    const game = setup({
      specializations: [summoner],
      weapon: { abilities: [ability()] },
    })
    await game.start()
    expect(game.combat().abilityStates[0].chargesRequired).toBeNull()
  })

  it('REQ-375: o Amplificar aparece no uso que completa as cargas', async () => {
    const game = setup({
      specializations: [summoner],
      player: { ...sure, gold: 100 },
      weapon: {
        abilities: [
          ability({
            ...channel(2),
            amplify: {
              unitCost: [{ kind: 'payGold', amount: 1 }],
              maxUnits: 1,
              powerPerUnit: 1,
              effectsPerUnit: [],
              text: 'Amplificar.',
            },
          }),
        ],
      },
    })
    await game.start()
    expect(game.combat().abilities[0].amplify).not.toBeNull()
  })
})

const draconic = spec('draconic', 'Dracônico', [
  passive([{ kind: 'gainBaseHealth', amount: 4 }]),
])

describe('REQ-374: vida base da especialização', () => {
  const maxHealth = (options: Partial<Parameters<typeof setup>[0]>) =>
    setup({ specializations: [draconic], ...options }).view().maxHealth

  it('REQ-374: soma antes do Pico, sem mudar a vida nem a base', () => {
    const { baseHealth, health, maxHealth } = setup({
      specializations: [draconic],
    }).view()
    // (20 + 4) × 1,3 = 31,2.
    expect({ baseHealth, health, maxHealth }).toEqual({
      baseHealth: 20,
      health: 26,
      maxHealth: 31,
    })
  })

  it('REQ-374: com Pico 0 são 4, e sem a trava nada muda', () => {
    expect(maxHealth({ player: { peak: 0, health: 20 } })).toBe(24)
    expect(maxHealth({ deckLockMet: false })).toBe(26)
  })

  it('REQ-374: num equipamento não vale', () => {
    expect(
      maxHealth({ specializations: [], weapon: { effects: draconic.effects } })
    ).toBe(26)
  })

  it('REQ-374: a cura usa o teto novo', async () => {
    const game = setup({
      specializations: [draconic],
      weapon: {
        abilities: [
          ability({
            target: 'self',
            power: null,
            effects: [
              makeEffect({
                cost: [],
                activation: [{ kind: 'heal', amount: 50 }],
              }),
            ],
          }),
        ],
      },
    })
    await game.start()
    await game.useAbility('strike')
    expect(game.player().health).toBe(31)
  })

  it('REQ-374: a condição de vida usa o teto novo', async () => {
    const wounded = spec('wounded', 'Ferido', [
      passive([flat('attack', 3)], {
        trigger: { kind: 'whileHealthPercent', percent: 50, op: 'lte' },
      }),
    ])
    // 15 de 31 é metade; de 26, não.
    for (const [specializations, attack] of [
      [[wounded, draconic], 9],
      [[wounded], 5],
    ] as const) {
      const game = setup({
        specializations: [...specializations],
        player: { ...sure, health: 15 },
      })
      await game.start()
      expect(game.modifiers().attack).toBe(attack)
    }
  })

  it('REQ-374: perder a trava limita a vida; recuperá-la não cura', () => {
    const game = setup({
      specializations: [draconic],
      player: { health: 31, build: [] },
    })
    game.view()
    game.adjustDeck('charisma')
    expect(game.view()).toMatchObject({ health: 26, maxHealth: 26 })
    game.adjustDeck('strength')
    expect(game.view()).toMatchObject({ health: 26, maxHealth: 31 })
  })
})

const occultist = spec('occultist', 'Ocultista', [
  passive([{ kind: 'enemyDebuffBoost', amount: 2, cycles: 1 }]),
])
const curse = (override: Partial<TEffect> = {}) =>
  makeEffect({
    text: 'Maldição.',
    cost: [],
    activation: [flat('defense', -3)],
    duration: { kind: 'forCombatCycles', cycles: 2 },
    mark: 'debuff',
    ...override,
  })

describe('REQ-376: Ocultista', () => {
  const cursed = async (
    effect: TEffect,
    options: Partial<Parameters<typeof setup>[0]> = {},
    form: Partial<TExecutableAbility> = {}
  ) => {
    const game = setup({
      specializations: [occultist],
      enemy: { modifiers: { ...caster().modifiers, defense: 10 } },
      weapon: {
        abilities: [ability({ power: null, effects: [effect], ...form })],
      },
      ...options,
    })
    await game.start()
    await game.useAbility('strike', 0)
    return game.enemies()[0]
  }

  it('REQ-376: −3 por 2 ciclos vira −5 por 3', async () => {
    const enemy = await cursed(curse())
    expect(enemy.effectiveModifiers.defense).toBe(5)
    expect(enemy.statuses).toEqual([
      expect.objectContaining({
        text: 'Maldição.',
        duration: { kind: 'forCombatCycles', cycles: 3 },
        remaining: 3,
      }),
    ])
  })

  it('REQ-376: sem a trava, vale o impresso', async () => {
    const enemy = await cursed(curse(), { deckLockMet: false })
    expect(enemy.effectiveModifiers.defense).toBe(7)
    expect(enemy.statuses[0].remaining).toBe(2)
  })

  it('REQ-376: a Contínua dura mais e reduz mais', async () => {
    const enemy = await cursed(
      curse(),
      {},
      { form: 'continuous', duration: { kind: 'forOwnCombatTurns', turns: 1 } }
    )
    expect(enemy.effectiveModifiers.defense).toBe(5)
    expect(enemy.statuses[0].remaining).toBe(2)
  })

  it('REQ-376: aumento, percentual e buff não mudam', async () => {
    const enemy = await cursed(
      curse({
        activation: [
          flat('attack', 1),
          {
            kind: 'modifierPercent',
            changes: [{ modifier: 'defense', percent: -10 }],
          },
        ],
        duration: { kind: 'infinite' },
      })
    )
    expect(enemy.statuses[0]).toMatchObject({
      activation: [
        flat('attack', 1),
        { changes: [{ modifier: 'defense', percent: -10 }] },
      ],
      duration: { kind: 'infinite' },
    })
    const blessed = await cursed(curse({ mark: 'buff' }))
    expect(blessed.effectiveModifiers.defense).toBe(7)
  })

  it('REQ-376: o debuff que o dono aplica em si mesmo não muda', async () => {
    const game = setup({
      specializations: [occultist],
      weapon: {
        abilities: [
          ability({ target: 'self', power: null, effects: [curse()] }),
        ],
      },
    })
    await game.start()
    await game.useAbility('strike')
    expect(game.player().statuses[0]).toMatchObject({
      activation: [flat('defense', -3)],
      remaining: 2,
    })
  })
})
