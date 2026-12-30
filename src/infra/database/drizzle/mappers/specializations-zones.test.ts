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
} from '../../../../../test/factories/make-card'
import {
  flat,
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
