import { describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import {
  PartyMember,
  type TPlayerState,
} from '@/domain/campaign/enterprise/entities/party-member'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  makeAttributeCard,
  makeEquipmentCard,
  makeMountCard,
  makeWarPonyCard,
} from '../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'

import { PartyPresenter } from '.'

// T-75: projeção da montaria (REQ-157; CONTRATO FEAT-18 `MountState`, v0.89 origem `mount`).

const PONY = makeWarPonyCard()
// Montaria com passivo (+4 de Ataque enquanto em uso); README 26: vale como equipamento em uso.
const STEED = makeMountCard({
  id: 'fixture.test-steed',
  effects: [
    {
      text: '+4 de Ataque.',
      trigger: null,
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 4 }] },
      ],
      duration: { kind: 'whileSourceActive' },
      mark: 'buff',
    },
  ],
})
// Equipamento com bônus e efeito ativável: no inventário extra não funciona (README 5.1; D-150 c).
const SWORD = makeEquipmentCard({
  id: 'fixture.short-sword',
  modifiers: [{ modifier: 'attack', value: 12 }],
  refinement: { maxLevel: 10, materials: [] },
  effects: [
    {
      text: 'Ganhe 1 de ouro.',
      trigger: null,
      cost: [{ kind: 'spendVigor', amount: 1 }],
      activation: [{ kind: 'gainGold', amount: 1 }],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ],
})
const CARDS = new Map<string, TCard>([
  [PONY.id, PONY],
  [STEED.id, STEED],
  [SWORD.id, SWORD],
])

const swordState = {
  refinement: 3,
  enchantments: [],
  repairMarks: 1,
  broken: false,
}

function present(
  overrides: Partial<TPlayerState> & { mount?: unknown },
  config: Partial<typeof GAME_CONFIG_DEFAULTS> = {},
  cards = CARDS
) {
  const host = PartyMember.create(
    {
      characterName: 'Lia',
      kind: 'human',
      player: makePlayerState(overrides as Partial<TPlayerState>),
    },
    new UniqueEntityID('member-1')
  )
  const party = makeParty({
    status: 'inSession',
    members: [host],
    hostMemberId: host.id,
    turn: { round: 1, memberId: host.id, actionPoints: 3 },
    config: { ...GAME_CONFIG_DEFAULTS, ...config },
  })
  return PartyPresenter.toHTTP(party, cards, []).members[0]
    .player as ReturnType<
    typeof PartyPresenter.toHTTP
  >['members'][number]['player'] & {
    mount?: unknown
  }
}

it('REQ-221/REQ-224: projeta a oferta publicada e limita a posse por origem', () => {
  const standard = makeAttributeCard({ id: 'standard' })
  const exclusive = makeAttributeCard({
    id: 'exclusive',
    artAssetId: 'legacy-link',
  })
  const synergy = makeAttributeCard({ id: 'synergy', attributeKind: 'synergy' })
  const enhanced = makeAttributeCard({
    id: 'enhanced',
    attributeKind: 'enhanced',
  })
  const cards = new Map(
    [standard, exclusive, synergy, enhanced].map((card) => [card.id, card])
  )
  const player = present(
    {
      build: [{ cardId: exclusive.id, copies: 2 }],
      tcgFolder: [
        { cardId: exclusive.id, copies: 3 },
        { cardId: synergy.id, copies: 5 },
      ],
      mount: {
        cardId: PONY.id,
        inventory: [],
        tcgFolder: [{ cardId: exclusive.id, copies: 2 }],
      },
      vault: {
        slots: [
          { cardId: exclusive.id, quantity: 1 },
          { cardId: enhanced.id, quantity: 5 },
        ],
        decks: [],
        gold: 0,
      },
    },
    { maxCopiesPerCard: 4 },
    cards
  )
  expect(player.buildAvailability).toEqual({
    adjustDeck: [
      { cardId: exclusive.id, maxCopies: 7 },
      { cardId: standard.id, maxCopies: null },
      { cardId: synergy.id, maxCopies: 4 },
    ],
    editBuild: [
      { cardId: enhanced.id, maxCopies: 4 },
      { cardId: exclusive.id, maxCopies: 3 },
      { cardId: standard.id, maxCopies: null },
    ],
  })
})

describe('PartyPresenter — MountState (REQ-157)', () => {
  it('REQ-157: sem montaria → mount: null', () => {
    expect(present({}).mount).toBeNull()
  })

  it('REQ-157: com montaria → cardId, inventário extra, pasta extra e capacidades do laboratório (a expansão da pasta não altera)', () => {
    const player = present(
      {
        mount: {
          cardId: PONY.id,
          inventory: [],
          tcgFolder: [{ cardId: 'fixture.strength-basic', copies: 2 }],
        },
        expansions: {
          vaultSlots: 0,
          deckSlots: 0,
          tcgFolder: 2,
          purse: 0,
          vaultGold: 0,
        },
      },
      { mountInventorySlots: 3, mountFolderCapacity: 7 }
    )

    expect(player.mount).toEqual({
      cardId: PONY.id,
      inventory: [],
      inventoryCapacity: 3,
      tcgFolder: [{ cardId: 'fixture.strength-basic', copies: 2 }],
      tcgFolderCapacity: 7,
    })
  })

  it('REQ-157: equipamento no inventário extra vem com equipmentState, como no inventário', () => {
    const slot = { cardId: SWORD.id, quantity: 1, equipmentState: swordState }
    const inMount = present({
      mount: { cardId: PONY.id, inventory: [slot], tcgFolder: [] },
    })
    const inInventory = present({ inventory: [slot] })

    expect((inMount.mount as { inventory: unknown[] }).inventory).toEqual(
      inInventory.inventory
    )
    expect(
      (inMount.mount as { inventory: { equipmentState?: unknown }[] })
        .inventory[0].equipmentState
    ).toMatchObject({ refinement: 3, repairMarks: 1, broken: false })
  })
})

describe('PartyPresenter — montaria como recurso em uso (REQ-157, D-148)', () => {
  it('REQ-157: passivo da montaria entra em effectiveModifiers, sem requisito de Pico', () => {
    const without = present({ peak: 0 })
    const withSteed = present({
      peak: 0,
      mount: { cardId: STEED.id, inventory: [], tcgFolder: [] },
    })

    expect(withSteed.effectiveModifiers.attack).toBe(
      without.effectiveModifiers.attack + 4
    )
  })

  it('D-150(c): equipamento no inventário extra não conta em effectiveModifiers nem em activatableEffects', () => {
    const without = present({})
    const withSword = present({
      mount: {
        cardId: PONY.id,
        inventory: [
          { cardId: SWORD.id, quantity: 1, equipmentState: swordState },
        ],
        tcgFolder: [],
      },
    })

    expect(withSword.effectiveModifiers).toEqual(without.effectiveModifiers)
    expect(withSword.activatableEffects).not.toContainEqual(
      expect.objectContaining({ cardId: SWORD.id })
    )
  })

  it("REQ-157: activatableEffects traz o efeito da montaria com source 'mount'", () => {
    const player = present({
      gold: 10,
      mount: { cardId: PONY.id, inventory: [], tcgFolder: [] },
    })

    expect(player.activatableEffects).toEqual([
      {
        cardId: PONY.id,
        effectIndex: 0,
        source: 'mount',
        handPayment: null,
        allyTargetIds: [],
      },
    ])
  })

  it('REQ-157: usableAbilities traz a habilidade da montaria com mountAbility: true e sem equipmentSlot', () => {
    const player = present({
      mount: { cardId: PONY.id, inventory: [], tcgFolder: [] },
    })

    expect(player.usableAbilities).toEqual([
      expect.objectContaining({ abilityId: 'pony-rest', mountAbility: true }),
    ])
    expect(player.usableAbilities[0]).not.toHaveProperty('equipmentSlot')
  })

  it('REQ-157: sem montaria, nada da montaria aparece', () => {
    const player = present({ gold: 10 })

    expect(player.activatableEffects).toEqual([])
    expect(player.usableAbilities).toEqual([])
  })
})

describe('PartyPresenter — saves de antes da T-77 (REQ-159; D-152 h)', () => {
  it('REQ-159: sem space/received/destination → o espaço principal; não ficou → null', () => {
    const player = present({
      lastRewardDelivery: {
        rewardId: 'r1',
        cardId: SWORD.id,
        origin: { type: 'fixed' },
        disposition: 'kept',
      },
      lastMarketVisit: {
        zoneId: 'fixture.gray-harbor',
        goldLost: 0,
        results: [
          {
            operation: 'buyStock',
            cardId: 'fixture.arrows',
            quantity: 2,
            copiesReceived: 20,
            gold: -8,
          },
        ],
      },
    })
    expect(player.lastRewardDelivery?.space).toBe('inventory')
    expect(player.lastMarketVisit?.results[0]).toMatchObject({
      received: [{ space: 'inventory', quantity: 20 }],
    })
    const left = present({
      lastRewardDelivery: {
        rewardId: 'r1',
        cardId: SWORD.id,
        origin: { type: 'fixed' },
        disposition: 'sentToLimbo',
      },
    })
    expect(left.lastRewardDelivery?.space).toBeNull()
  })
})

describe('PartyPresenter — moveTargets e moveRoutes com montaria (REQ-161)', () => {
  const zone = (zoneId: string, x: number) => ({
    zoneId,
    x,
    y: 0,
    arrows: [] as const,
  })
  // a—b—d e a—c—d.
  const dimension = {
    dimensionCardId: 'fixture.test-dimension',
    startingCityZoneId: 'a',
    map: {
      zones: ['a', 'b', 'c', 'd'].map(zone),
      crossings: [
        { zoneIds: ['a', 'b'] as const },
        { zoneIds: ['b', 'd'] as const },
        { zoneIds: ['a', 'c'] as const },
        { zoneIds: ['c', 'd'] as const },
      ],
    },
  }
  function presentMoves(withMount: boolean) {
    const host = PartyMember.create(
      {
        characterName: 'Lia',
        kind: 'human',
        player: makePlayerState({
          zoneId: 'a',
          mount: withMount
            ? { cardId: PONY.id, inventory: [], tcgFolder: [] }
            : null,
        }),
      },
      new UniqueEntityID('member-1')
    )
    const party = makeParty({
      status: 'inSession',
      members: [host],
      hostMemberId: host.id,
      dimension,
      turn: { round: 1, memberId: host.id, actionPoints: 3 },
    })
    return PartyPresenter.toHTTP(party, CARDS, []).members[0].player as {
      moveTargets: string[]
      moveRoutes: { zoneId: string; direct: boolean; via: string[] }[]
    }
  }

  it('REQ-161: sem montaria, moveTargets só a 1 travessia e moveRoutes com direct true e via vazio, na mesma ordem', () => {
    const player = presentMoves(false)

    expect(player.moveTargets).toEqual(['b', 'c'])
    expect(player.moveRoutes).toEqual([
      { zoneId: 'b', direct: true, via: [] },
      { zoneId: 'c', direct: true, via: [] },
    ])
  })

  it('REQ-161: com montaria, moveTargets inclui a 2 travessias e moveRoutes traz os meios, na mesma ordem', () => {
    const player = presentMoves(true)

    expect(player.moveTargets).toEqual(['b', 'c', 'd'])
    expect(player.moveRoutes).toEqual([
      { zoneId: 'b', direct: true, via: [] },
      { zoneId: 'c', direct: true, via: [] },
      { zoneId: 'd', direct: false, via: ['b', 'c'] },
    ])
  })
})
