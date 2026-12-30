import { describe, expect, it } from 'vitest'

import {
  ZONE_TYPES,
  type TModifier,
  type TZoneType,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TEffect,
  TTrigger,
} from '@/domain/catalog/enterprise/value-objects/effect'

import {
  makeEffect,
  makeMountCard,
  makeZoneEffect,
} from '../../../../../test/factories/make-card'
import {
  ability,
  flat,
  neighbor,
  passive,
  setup,
  spec,
} from '../../../../../test/factories/make-specialization-game'

// FEAT-60, lote 5: zonas e ações (REQ-380 a REQ-385).

const zoneFilter = (
  override: Partial<Extract<TTrigger, { kind: 'onEnterZoneFilter' }>>
): TTrigger => ({
  kind: 'onEnterZoneFilter',
  zoneTypes: [],
  excludeZoneTypes: [],
  locations: [],
  excludeLocations: [],
  ...override,
})
const inZone = (
  override: Parameters<typeof zoneFilter>[0],
  activation: TEffect['activation']
) =>
  makeEffect({
    text: 'Na zona.',
    trigger: zoneFilter(override),
    cost: [],
    activation,
    duration: { kind: 'whileInThisZone' },
    mark: 'buff',
  })

const GROUPS: [TZoneType[], TModifier, number][] = [
  [['forest', 'grassland', 'rural'], 'evasion', 10],
  [['mountainous', 'underground', 'fortified'], 'defense', 3],
  [['volcanic', 'desert', 'industrial'], 'attack', 3],
  [['coastal', 'lacustrine', 'fluvial', 'swamp'], 'celerity', 5],
  [['urban', 'inhabited', 'religious'], 'accuracy', 20],
]
const shapeshifter = spec(
  'shapeshifter',
  'Metamorfo',
  GROUPS.map(([zoneTypes, modifier, amount]) =>
    inZone({ zoneTypes }, [flat(modifier, amount)])
  )
)
const guardian = spec('guardian', 'Guardião', [
  inZone({ excludeZoneTypes: ['urban', 'fortified', 'industrial'] }, [
    { kind: 'combatAuraFlat', changes: [{ modifier: 'defense', amount: 3 }] },
  ]),
])

type TGame = ReturnType<typeof setup>
const parcels = (game: TGame, label: string, index = 0) =>
  Object.entries(game.view(index).modifierBreakdown).flatMap(
    ([modifier, components]) =>
      components
        .filter((component) => component.label === label)
        .map(({ amount }) => [modifier, amount])
  )

describe('REQ-380 e REQ-383: condição de zona', () => {
  it.each(ZONE_TYPES)(
    'REQ-383: Metamorfo tem um bônus só em zona %s',
    (zoneType) => {
      const game = setup({
        specializations: [shapeshifter],
        zone: { zoneType },
      })
      const [, modifier, amount] = GROUPS.find(([types]) =>
        types.includes(zoneType)
      )!
      expect(parcels(game, 'Metamorfo')).toEqual([[modifier, amount]])
      expect(game.view().statuses).toEqual([])
    }
  )

  it('REQ-383: o bônus muda ao mover', async () => {
    const game = setup({ specializations: [shapeshifter] })
    await game.move()
    expect(parcels(game, 'Metamorfo')).toEqual([['evasion', 10]])
  })

  it('REQ-383: Metamorfo vale em combate', async () => {
    const game = setup({
      specializations: [shapeshifter],
      zone: { zoneType: 'volcanic' },
    })
    const calm = setup({ specializations: [], zone: { zoneType: 'volcanic' } })
    await game.start()
    await calm.start()
    expect(game.modifiers().attack).toBeGreaterThan(calm.modifiers().attack)
    expect(
      game.breakdown().attack.some(({ label }) => label === 'Metamorfo')
    ).toBe(true)
  })

  it('REQ-380: sem a trava, nada vale', () => {
    const game = setup({ specializations: [shapeshifter], deckLockMet: false })
    expect(parcels(game, 'Metamorfo')).toEqual([])
  })

  it('REQ-383: Guardião dá a aura só em combate e fora das zonas excluídas', async () => {
    for (const [zoneType, expected] of [
      ['forest', [['defense', 3]]],
      ['urban', []],
      ['fortified', []],
      ['industrial', []],
    ] as [TZoneType, unknown[]][]) {
      const game = setup({ specializations: [guardian], zone: { zoneType } })
      expect(parcels(game, 'Guardião')).toEqual([])
      await game.start()
      expect(parcels(game, 'Guardião')).toEqual(expected)
    }
  })

  it('REQ-383: a aura do Guardião chega aos aliados', async () => {
    const game = setup({
      specializations: [guardian],
      zone: { zoneType: 'forest' },
    })
    await game.start()
    game.joinAllies({})
    expect(parcels(game, 'Guardião', 1)).toEqual([['defense', 3]])
  })

  it('REQ-380: o local filtra e exclui, sem diferenciar maiúsculas', () => {
    const at = (filter: Parameters<typeof zoneFilter>[0]) =>
      parcels(
        setup({
          specializations: [
            spec('local', 'Local', [inZone(filter, [flat('attack', 1)])]),
          ],
          zone: { location: 'Oásis' },
        }),
        'Local'
      )
    expect(at({ locations: ['oásis'] })).toHaveLength(1)
    expect(at({ locations: ['Porto'] })).toEqual([])
    expect(at({ excludeLocations: ['oásis'] })).toEqual([])
  })

  it('REQ-380: vale no equipamento em uso e na montaria', () => {
    const effects = [inZone({ zoneTypes: ['urban'] }, [flat('attack', 7)])]
    const worn = setup({
      specializations: [],
      weapon: { name: 'Carimbo', effects },
    })
    expect(parcels(worn, 'Carimbo')).toEqual([['attack', 7]])

    const mount = makeMountCard({
      id: 'fixture.steed',
      name: 'Corcel',
      effects,
      abilities: [],
    })
    const ridden = setup({
      specializations: [],
      cards: [mount],
      player: { mount: { cardId: mount.id, inventory: [], tcgFolder: [] } },
    })
    expect(parcels(ridden, 'Corcel')).toEqual([['attack', 7]])
  })
})

const after = (
  action: 'move' | 'recover',
  override: Partial<TEffect>
): TEffect =>
  makeEffect({
    text: 'Depois da ação.',
    trigger: { kind: 'onZoneActionUsed', action, times: 1, consecutive: false },
    cost: [],
    duration: { kind: 'immediate' },
    mark: null,
    ...override,
  })
const tracker = spec('tracker', 'Rastreador', [
  after('move', {
    activation: [flat('accuracy', 10), flat('celerity', 4)],
    duration: { kind: 'untilCombatOrTurnEnd' },
    mark: 'buff',
  }),
])
const shaman = spec('shaman', 'Xamã', [
  makeEffect({
    text: 'Ao entrar.',
    trigger: zoneFilter({ zoneTypes: ['religious', 'forest', 'swamp'] }),
    cost: [],
    activation: [{ kind: 'restoreVigor', amount: 5 }],
    duration: { kind: 'immediate' },
    mark: null,
  }),
  passive([{ kind: 'abilityVigorCostModifier', percent: -20 }], {
    trigger: {
      kind: 'whileUsingAbility',
      forms: [],
      elements: ['spiritual'],
      sourceTags: [],
      maxHealthPercent: null,
    },
  }),
])
const troubadour = spec('troubadour', 'Trovador', [
  after('recover', {
    activation: [{ kind: 'restoreVigorInZone', amount: 4 }],
  }),
])

describe('REQ-381 e REQ-382: Rastreador', () => {
  it('REQ-382: mover dá um status só, renovado ao mover de novo', async () => {
    const game = setup({ specializations: [tracker] })
    await game.move()
    const [first] = game.player().statuses
    expect(first).toMatchObject({
      sourceCardId: null,
      mark: 'buff',
      duration: { kind: 'untilCombatOrTurnEnd' },
    })
    expect(parcels(game, 'Rastreador')).toEqual([
      ['accuracy', 10],
      ['celerity', 4],
    ])
    await game.move('fixture.gray-harbor')
    expect(game.player().statuses).toHaveLength(1)
    expect(game.player().statuses[0].statusId).not.toBe(first.statusId)
  })

  it('REQ-382: vale no combate da mesma vez e some no fim dele', async () => {
    const game = setup({ specializations: [tracker], enemy: { health: 1 } })
    await game.move()
    await game.start()
    game.reopen()
    expect(game.player().statuses).toHaveLength(1)
    for (let i = 0; i < 9 && game.party().combatSnapshot().combat; i++)
      await (i % 2 ? game.endTurn() : game.attack())
    expect(game.party().combatSnapshot().combat).toBeFalsy()
    expect(game.player().statuses).toEqual([])
  })

  it('REQ-382: some no fim da vez', async () => {
    const game = setup({ specializations: [tracker] })
    await game.move()
    await game.accept({ type: 'endTurn' })
    expect(game.player().statuses).toEqual([])
  })

  it('REQ-381: recuperar, a ação recusada e a trava aberta não dão nada', async () => {
    const game = setup({ specializations: [tracker] })
    await game.accept({ type: 'recover', option: 'none' })
    await expect(game.move('fixture.gray-harbor')).rejects.toThrow()
    expect(game.player().statuses).toEqual([])

    const locked = setup({ specializations: [tracker], deckLockMet: false })
    await locked.move()
    expect(locked.player().statuses).toEqual([])
  })
})

describe('REQ-384: Xamã e Trovador', () => {
  it('REQ-384: Xamã recupera Vigor só nas zonas do filtro', async () => {
    for (const [zoneType, vigor, expected] of [
      ['forest', 10, 15],
      ['religious', 28, 30],
      ['rural', 10, 10],
    ] as [TZoneType, number, number][]) {
      const game = setup({
        specializations: [shaman],
        nextZone: { zoneType },
        player: { vigor },
      })
      await game.move()
      expect(game.player().vigor).toBe(expected)
    }
  })

  it('REQ-384: a habilidade Espiritual do Xamã custa menos', async () => {
    const game = setup({
      specializations: [shaman],
      weapon: {
        abilities: [
          ability({
            element: 'spiritual',
            cost: [{ kind: 'spendVigor', amount: 20 }],
          }),
        ],
      },
    })
    await game.start()
    await game.useAbility('strike', 0)
    expect(game.player().vigor).toBe(14)
  })

  it('REQ-384: Trovador restaura para si e para quem está na zona', async () => {
    const vigors = async (specializations: (typeof troubadour)[]) => {
      const game = setup({
        specializations,
        player: { vigor: 1 },
        helpers: [
          { vigor: 10 },
          { vigor: 28 },
          { vigor: 10, zoneId: neighbor },
          { vigor: 10, health: 0 },
        ],
      })
      await game.accept({ type: 'recover', option: 'none' })
      return game.party().members.map(({ player }) => player.vigor)
    }
    const [own, ...helpers] = await vigors([troubadour])
    const [plain] = await vigors([])
    expect(own - plain).toBe(4)
    expect(helpers).toEqual([14, 30, 10, 10])
  })
})
// REQ-385
const harmful = {
  zoneType: 'swamp' as const,
  effects: [
    makeZoneEffect({
      text: 'Perca 3 de vida.',
      trigger: { kind: 'onEnterThisZone' },
      cost: [],
      activation: [{ kind: 'loseLife', amount: 3 }],
      duration: { kind: 'immediate' },
      polarity: 'negative',
    }),
    makeZoneEffect({
      text: 'Reduza Defesa em 2 nesta zona.',
      trigger: { kind: 'onEnterThisZone' },
      cost: [],
      activation: [flat('defense', -2)],
      duration: { kind: 'whileInThisZone' },
      polarity: 'negative',
    }),
    makeZoneEffect({
      text: 'Ganhe 1 de ouro.',
      trigger: { kind: 'onEnterThisZone' },
      cost: [],
      activation: [{ kind: 'gainGold', amount: 1 }],
      duration: { kind: 'immediate' },
      polarity: 'positive',
    }),
  ],
}
const explorer = spec('explorer', 'Explorador', [
  passive([{ kind: 'ignoreZoneEntryHarm' }]),
])

describe('REQ-385: efeitos ao entrar na zona', () => {
  it('REQ-385: quem entra sofre os negativos e recebe os positivos', async () => {
    const game = setup({ specializations: [], nextZone: harmful })
    await game.move()
    expect(game.player()).toMatchObject({ health: 23, gold: 11 })
    expect(game.player().statuses).toMatchObject([
      { sourceCardId: neighbor, mark: 'debuff' },
    ])
    await game.move('fixture.gray-harbor')
    expect(game.player().statuses).toEqual([])
    expect(game.player().health).toBe(23)
  })

  it('REQ-385: Explorador ignora só os negativos', async () => {
    const game = setup({ specializations: [explorer], nextZone: harmful })
    await game.move()
    expect(game.player()).toMatchObject({ health: 26, gold: 11, statuses: [] })

    const locked = setup({
      specializations: [explorer],
      deckLockMet: false,
      nextZone: harmful,
    })
    await locked.move()
    expect(locked.player().health).toBe(23)
  })

  it('REQ-385: a vida em 0 ao entrar é um nocaute', async () => {
    const game = setup({
      specializations: [tracker],
      nextZone: harmful,
      player: { health: 2 },
    })
    await game.move()
    expect(game.player().zoneId).toBe('fixture.gray-harbor')
    expect(game.player().health).toBeGreaterThan(0)
    expect(game.player().lastKnockout).toBeTruthy()
    expect(game.player().statuses).toEqual([])
  })
})
