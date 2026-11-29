import { describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  makeAttributeCard,
  makeEquipmentCard,
  makeItemCard,
} from '../../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'

import { DEFAULT_EQUIPMENT_STATE } from '../../equipment-state'
import { PartyMember, type TPlayerState } from '../party-member'
import type { TPartyProps } from '.'

const initiator = new UniqueEntityID('initiator')
const invitee = new UniqueEntityID('invitee')
const at = fixedClock().now()
const sword = makeEquipmentCard({ id: 'fixture.short-sword' })
const shield = makeEquipmentCard({ id: 'fixture.shield' })
const attribute = makeAttributeCard({ id: 'fixture.attribute' })
const fragment = makeItemCard({ id: 'fixture.fragment' })
const context = {
  cards: new Map(
    [sword, shield, attribute, fragment].map((card) => [card.id, card])
  ),
  zoneAllowsTrade: () => true,
}
const goldOffer = {
  offered: { gold: 1, items: [] },
  requested: { gold: 0, items: [] },
}

function setup(
  sender: Partial<TPlayerState> = {},
  receiver: Partial<TPlayerState> = {},
  props: Partial<TPartyProps> = {}
) {
  return makeParty({
    status: 'inSession',
    revision: 4,
    hostMemberId: initiator,
    turnOrder: [initiator, invitee],
    turn: { round: 1, memberId: initiator, actionPoints: 0 },
    members: [
      PartyMember.create(
        {
          characterName: 'Lia',
          kind: 'human',
          player: makePlayerState(sender),
        },
        initiator
      ),
      PartyMember.create(
        {
          characterName: 'Ivo',
          kind: 'aiHelper',
          player: makePlayerState(receiver),
        },
        invitee
      ),
    ],
    config: {
      ...GAME_CONFIG_DEFAULTS,
      inventoryCapacity: 1,
      tcgFolderCapacity: 1,
      purseCapacity: 10,
    },
    ...props,
  })
}

describe('T-119 — negociação no domínio', () => {
  it('REQ-192: abre com zero PA e só o iniciador cancela a oferta corrente', () => {
    const party = setup({}, { gold: 9 })
    const before = party.members.map(({ player }) => player)
    expect(party.pendingTrade).toBeNull()
    expect(
      party
        .openTrade(initiator, invitee, 'trade-1', 4, goldOffer, context, at)
        .isRight()
    ).toBe(true)
    expect(
      party.resolveTrade(invitee, 'old', 'cancelled', context, at).value
    ).toBe('staleTrade')
    expect(
      party.resolveTrade(invitee, 'trade-1', 'cancelled', context, at).value
    ).toBe('choicePending')
    expect(
      party.openTrade(initiator, invitee, 'trade-2', 4, goldOffer, context, at)
        .value
    ).toBe('choicePending')
    expect(party.eventActionBlock({ type: 'endTurn' })).toBe('choicePending')
    expect(
      party
        .resolveTrade(initiator, 'trade-1', 'cancelled', context, at)
        .isRight()
    ).toBe(true)
    expect(party.eventActionBlock({ type: 'endTurn' })).toBeNull()
    expect(party.pendingTrade).toBeNull()
    expect(party.members.map(({ player }) => player)).toEqual(before)
    expect(party.turn.actionPoints).toBe(0)
  })

  it('REQ-192: aplica a precedência de vez, revisão, efeito da zona e alvo', () => {
    const party = setup({}, { zoneId: 'fixture.old-mine' })
    const forbidden = { ...context, zoneAllowsTrade: () => false }
    expect(
      party.openTrade(invitee, initiator, 'id', 3, goldOffer, forbidden, at)
        .value
    ).toBe('notYourTurn')
    expect(
      party.openTrade(initiator, invitee, 'id', 3, goldOffer, forbidden, at)
        .value
    ).toBe('staleTradeRevision')
    expect(
      party.openTrade(initiator, invitee, 'id', 4, goldOffer, forbidden, at)
        .value
    ).toBe('zoneActionUnavailable')
    expect(
      party.openTrade(initiator, invitee, 'id', 4, goldOffer, context, at).value
    ).toBe('tradeTargetUnavailable')
  })

  it('REQ-193: troca inventários cheios, mantém estado e usa pasta extra e área de conclusão', () => {
    const equipmentState = {
      ...DEFAULT_EQUIPMENT_STATE,
      refinement: 4,
      repairMarks: 2,
      broken: true,
      enchantments: [
        {
          enchantment: {
            id: 'ember-edge',
            name: 'Fio de Brasa',
            kind: 'element',
            element: 'fire',
            bonusPercent: 10,
            materials: [],
          },
          zoneId: 'fixture.gray-harbor',
          slotIndex: 0,
        },
      ],
    } as const
    const party = setup(
      {
        inventory: [{ cardId: sword.id, quantity: 1, equipmentState }],
        tcgFolder: [{ cardId: attribute.id, copies: 1 }],
        completionItems: [{ cardId: fragment.id, quantity: 2 }],
      },
      {
        inventory: [{ cardId: shield.id, quantity: 1 }],
        tcgFolder: [{ cardId: attribute.id, copies: 1 }],
        mount: { cardId: 'mount', inventory: [], tcgFolder: [] },
      }
    )
    const offer = {
      offered: {
        gold: 4,
        items: [
          { space: 'inventory', slotIndex: 0, cardId: sword.id, copies: 1 },
          { space: 'tcgFolder', cardId: attribute.id, copies: 1 },
          { space: 'completionItems', cardId: fragment.id, copies: 1 },
        ],
      },
      requested: {
        gold: 4,
        items: [
          { space: 'inventory', slotIndex: 0, cardId: shield.id, copies: 1 },
        ],
      },
    } as const
    expect(
      party.openTrade(initiator, invitee, 'id', 4, offer, context, at).isRight()
    ).toBe(true)
    expect(party.pendingTrade?.offered.items[0]).toMatchObject({
      equipmentState,
    })
    expect(party.pendingTrade?.requested.items[0]).toMatchObject({
      equipmentState: DEFAULT_EQUIPMENT_STATE,
    })
    expect(
      party.resolveTrade(invitee, 'id', 'accepted', context, at).isRight()
    ).toBe(true)
    const [sender, receiver] = party.members.map(({ player }) => player)
    expect(sender.inventory).toEqual([{ cardId: shield.id, quantity: 1 }])
    expect(receiver.inventory).toEqual([
      { cardId: sword.id, quantity: 1, equipmentState },
    ])
    expect(receiver.mount?.tcgFolder).toEqual([
      { cardId: attribute.id, copies: 1 },
    ])
    expect(sender.completionItems).toEqual([
      { cardId: fragment.id, quantity: 1 },
    ])
    expect(receiver.completionItems).toEqual([
      { cardId: fragment.id, quantity: 1 },
    ])
    expect([sender.gold, receiver.gold, party.turn.actionPoints]).toEqual([
      10, 10, 0,
    ])
  })

  it('REQ-193: revalida o aceite e preserva o estado e a oferta se faltar capacidade', () => {
    const party = setup({}, { gold: 9 })
    expect(
      party
        .openTrade(initiator, invitee, 'id', 4, goldOffer, context, at)
        .isRight()
    ).toBe(true)
    const restored = setup(
      {},
      { gold: 10 },
      { pendingTrade: party.pendingTrade }
    )
    const before = restored.members.map(({ player }) => player)
    const rng = restored.rngState
    expect(
      restored.resolveTrade(invitee, 'id', 'accepted', context, at).value
    ).toEqual({
      reason: 'tradeOfferUnavailable',
      memberId: invitee.toString(),
      cause: 'purseFull',
    })
    expect(restored.pendingTrade).toEqual(party.pendingTrade)
    expect(restored.members.map(({ player }) => player)).toEqual(before)
    expect(restored.revision).toBe(4)
    expect(restored.rngState).toEqual(rng)
    expect(restored.turn.actionPoints).toBe(0)
    expect(
      restored.resolveTrade(invitee, 'id', 'declined', context, at).isRight()
    ).toBe(true)
    expect(restored.pendingTrade).toBeNull()
    expect(restored.members.map(({ player }) => player)).toEqual(before)
  })

  it('REQ-192: rejeita oferta vazia, origem duplicada e quantidades inválidas', () => {
    const party = setup()
    const item = {
      space: 'inventory',
      slotIndex: 0,
      cardId: sword.id,
      copies: 1,
    } as const
    for (const offered of [
      { gold: 0, items: [] },
      { gold: -1, items: [] },
      { gold: 0, items: [item, { ...item, cardId: shield.id }] },
      { gold: 0, items: [{ ...item, copies: Number.MAX_SAFE_INTEGER + 1 }] },
      { gold: 0, items: [{ ...item, slotIndex: -1 }] },
    ]) {
      expect(
        party.openTrade(
          initiator,
          invitee,
          'id',
          4,
          { ...goldOffer, offered },
          context,
          at
        ).value
      ).toBe('invalidTradeOffer')
    }
    expect(party.pendingTrade).toBeNull()
  })

  it('REQ-193: verifica posse bilateral antes de inventário, pasta e bolsa', () => {
    const party = setup(
      {
        inventory: [{ cardId: sword.id, quantity: 1 }],
        tcgFolder: [{ cardId: attribute.id, copies: 1 }],
      },
      {
        inventory: [{ cardId: shield.id, quantity: 1 }],
        tcgFolder: [{ cardId: attribute.id, copies: 1 }],
      }
    )
    const offered = { gold: 0, items: [] }
    const items = [
      { space: 'tcgFolder', cardId: attribute.id, copies: 1 },
      { space: 'inventory', slotIndex: 0, cardId: shield.id, copies: 1 },
    ] as const
    const checks = [
      {
        requested: { gold: 11, items },
        member: invitee,
        cause: 'assetUnavailable',
      },
      {
        requested: { gold: 1, items },
        member: initiator,
        cause: 'inventoryFull',
      },
      {
        requested: { gold: 1, items: items.slice(0, 1) },
        member: initiator,
        cause: 'tcgFolderFull',
      },
      {
        requested: { gold: 1, items: [] },
        member: initiator,
        cause: 'purseFull',
      },
    ]
    for (const { requested, member, cause } of checks) {
      expect(
        party.openTrade(
          initiator,
          invitee,
          'id',
          4,
          { offered, requested },
          context,
          at
        ).value
      ).toEqual({
        reason: 'tradeOfferUnavailable',
        memberId: member.toString(),
        cause,
      })
    }
    expect(party.pendingTrade).toBeNull()
  })

  it('REQ-193: mantém as origens indexadas enquanto remove cópias e recebe na ordem da oferta', () => {
    const party = setup(
      {
        mount: {
          cardId: 'mount',
          inventory: [
            { cardId: sword.id, quantity: 1 },
            { cardId: shield.id, quantity: 1 },
          ],
          tcgFolder: [],
        },
      },
      { mount: { cardId: 'mount', inventory: [], tcgFolder: [] } }
    )
    const offer = {
      offered: {
        gold: 0,
        items: [
          {
            space: 'mountInventory',
            slotIndex: 0,
            cardId: sword.id,
            copies: 1,
          },
          {
            space: 'mountInventory',
            slotIndex: 1,
            cardId: shield.id,
            copies: 1,
          },
        ],
      },
      requested: { gold: 0, items: [] },
    } as const
    expect(
      party.openTrade(initiator, invitee, 'id', 4, offer, context, at).isRight()
    ).toBe(true)
    expect(
      party.resolveTrade(invitee, 'id', 'accepted', context, at).isRight()
    ).toBe(true)
    const [sender, receiver] = party.members.map(({ player }) => player)
    expect(sender.mount?.inventory).toEqual([])
    expect(receiver.inventory).toEqual([{ cardId: sword.id, quantity: 1 }])
    expect(receiver.mount?.inventory).toEqual([
      { cardId: shield.id, quantity: 1 },
    ])
  })
})
