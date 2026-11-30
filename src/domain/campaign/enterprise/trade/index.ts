import { left, right, type Either } from '@/core/error/either'
import type {
  TCard,
  TDimensionCompletion,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'

import type { TPlayerState } from '../entities/party-member'
import {
  compactEquipmentState,
  DEFAULT_EQUIPMENT_STATE,
  type TEquipmentState,
} from '../equipment-state'
import type { TInventorySlot } from '../inventory'
import { capacitiesOf } from '../markets'
import {
  receiveAttribute,
  receiveCapacitiesOf,
  receiveResource,
} from '../mount'
import { sortedByCardId } from '../starting-player'

type TTradeQuantity = Readonly<{ cardId: string; copies: number }>
type TIndexedTradeItem = TTradeQuantity &
  Readonly<{ space: 'inventory' | 'mountInventory'; slotIndex: number }>
type TUnindexedTradeItem = TTradeQuantity &
  Readonly<{ space: 'tcgFolder' | 'mountTcgFolder' | 'completionItems' }>
export type TTradeItem = TIndexedTradeItem | TUnindexedTradeItem
type TTradeItemView =
  | (TIndexedTradeItem & Readonly<{ equipmentState?: TEquipmentState }>)
  | TUnindexedTradeItem
export type TTradeSide<Item = TTradeItem> = Readonly<{
  gold: number
  items: readonly Item[]
}>
export type TTradeOffer<Item = TTradeItem> = Readonly<{
  offered: TTradeSide<Item>
  requested: TTradeSide<Item>
}>
export type TPendingTrade = TTradeOffer<TTradeItemView> &
  Readonly<{ id: string; initiatorMemberId: string; inviteeMemberId: string }>
export type TTradeOutcome = 'accepted' | 'declined' | 'cancelled'
export type TTradeReference = Readonly<{
  tradeId: string
  initiatorMemberId: string
  inviteeMemberId: string
}>
export type TTradeResolution = TTradeReference &
  Readonly<{ outcome: TTradeOutcome }>

export type TTradeContext = Readonly<{
  cards: ReadonlyMap<string, TCard>
  /** Permissão efetiva da zona, avaliada pelo chamador com os dados do jogo. */
  zoneAllowsTrade: (zoneId: string) => boolean
}>

type TTradeCause =
  'assetUnavailable' | 'inventoryFull' | 'tcgFolderFull' | 'purseFull'
type TTradeAssetRefusal = Readonly<{
  reason: 'tradeOfferUnavailable'
  memberId: string
  cause: TTradeCause
}>
export type TTradeRefusal =
  | TTradeAssetRefusal
  | 'invalidTradeOffer'
  | 'sessionNotActive'
  | 'combatInProgress'
  | 'choicePending'
  | 'notYourTurn'
  | 'staleTradeRevision'
  | 'zoneActionUnavailable'
  | 'tradeTargetUnavailable'
  | 'staleTrade'

export function missingCompletionItems(
  player: TPlayerState,
  requirement: TDimensionCompletion['requirement']
) {
  return requirement.flatMap(({ cardId, count }) => {
    const copies =
      count -
      (player.completionItems.find((item) => item.cardId === cardId)
        ?.quantity ?? 0)
    return copies > 0
      ? [{ cardId, copies, space: 'completionItems' as const }]
      : []
  })
}

export function zoneAllowsTrade(zone: TCard | undefined): boolean {
  return (
    zone?.type === 'zone' &&
    !zone.effects.some(
      ({ trigger, cost, activation, duration }) =>
        trigger === null &&
        cost.length === 0 &&
        (duration.kind === 'whileInThisZone' ||
          duration.kind === 'whileSourceActive') &&
        activation.some(({ kind }) => kind === 'forbidTrade')
    )
  )
}

export function tradeCardIds(player: TPlayerState): string[] {
  return [
    ...player.inventory,
    ...(player.mount?.inventory ?? []),
    ...player.tcgFolder,
    ...(player.mount?.tcgFolder ?? []),
  ].map(({ cardId }) => cardId)
}

export function tradeAssets(
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>
): TTradeSide<TTradeItemView> {
  const items: TTradeItemView[] = []
  for (const space of ['inventory', 'mountInventory'] as const) {
    const inventory =
      space === 'inventory' ? player.inventory : player.mount?.inventory
    inventory?.forEach(({ cardId, quantity, equipmentState }, slotIndex) => {
      const card = cards.get(cardId)
      if (card?.type !== 'equipment' && card?.type !== 'item') return
      items.push({
        space,
        slotIndex,
        cardId,
        copies: quantity,
        ...(card.type === 'equipment' && {
          equipmentState: equipmentState ?? DEFAULT_EQUIPMENT_STATE,
        }),
      })
    })
  }
  for (const space of ['tcgFolder', 'mountTcgFolder'] as const) {
    const folder =
      space === 'tcgFolder' ? player.tcgFolder : player.mount?.tcgFolder
    for (const { cardId, copies } of folder ?? []) {
      if (cards.get(cardId)?.type === 'attribute')
        items.push({ space, cardId, copies })
    }
  }
  for (const { cardId, quantity } of player.completionItems)
    items.push({ space: 'completionItems', cardId, copies: quantity })
  return { gold: player.gold, items }
}

export function validTradeOffer({ offered, requested }: TTradeOffer): boolean {
  return (
    [offered, requested].some(
      ({ gold, items }) => gold > 0 || items.length > 0
    ) &&
    [offered, requested].every(({ gold, items }) => {
      if (!Number.isSafeInteger(gold) || gold < 0) return false
      const origins = new Set<string>()
      for (const item of items) {
        if (
          !item.cardId ||
          !Number.isSafeInteger(item.copies) ||
          item.copies < 1
        )
          return false
        let origin: string
        switch (item.space) {
          case 'inventory':
          case 'mountInventory':
            if (!Number.isSafeInteger(item.slotIndex) || item.slotIndex < 0)
              return false
            origin = item.space + ':' + item.slotIndex
            break
          case 'tcgFolder':
          case 'mountTcgFolder':
          case 'completionItems':
            origin = item.space + ':' + item.cardId
            break
          default:
            return false
        }
        if (origins.has(origin)) return false
        origins.add(origin)
      }
      return true
    })
  )
}

type TTradeMember = Readonly<{ memberId: string; player: TPlayerState }>

type TTradeTransfer = Readonly<{
  initiator: TPlayerState
  invitee: TPlayerState
  offer: TTradeOffer<TTradeItemView>
}>

type TOutgoing = Readonly<{
  player: TPlayerState
  assets: readonly TOutgoingAsset[]
}>
type TOutgoingAsset =
  | {
      item: TIndexedTradeItem & { equipmentState?: TEquipmentState }
      card: Extract<TCard, { type: 'equipment' | 'item' }>
    }
  | { item: TUnindexedTradeItem }

function removeIndexed(
  inventory: readonly TInventorySlot[],
  removals: ReadonlyMap<number, number>
) {
  return inventory.flatMap((slot, index) => {
    const removed = removals.get(index)
    if (removed === undefined) return [slot]
    const quantity = slot.quantity - removed
    return quantity > 0 ? [{ ...slot, quantity }] : []
  })
}

function removeCopies(
  rows: TPlayerState['tcgFolder'],
  removals: ReadonlyMap<string, number>
) {
  return rows.flatMap((row) => {
    const removed = removals.get(row.cardId)
    if (removed === undefined) return [row]
    const copies = row.copies - removed
    return copies > 0 ? [{ ...row, copies }] : []
  })
}

function outgoing(
  player: TPlayerState,
  side: TTradeSide,
  cards: ReadonlyMap<string, TCard>
): TOutgoing | null {
  if (side.gold > player.gold) return null
  const inventory = new Map<number, number>()
  const mountInventory = new Map<number, number>()
  const tcgFolder = new Map<string, number>()
  const mountTcgFolder = new Map<string, number>()
  const completionItems = new Map<string, number>()
  const assets: TOutgoingAsset[] = []
  for (const item of side.items) {
    const { space, cardId, copies } = item
    if (space === 'inventory' || space === 'mountInventory') {
      const slot = (
        space === 'inventory' ? player.inventory : player.mount?.inventory
      )?.[item.slotIndex]
      const card = cards.get(cardId)
      if (
        slot?.cardId !== cardId ||
        copies > slot.quantity ||
        (card?.type !== 'equipment' && card?.type !== 'item')
      )
        return null
      if (card.type === 'equipment' && (copies !== 1 || slot.quantity !== 1))
        return null
      const view: TIndexedTradeItem = {
        space,
        cardId,
        copies,
        slotIndex: item.slotIndex,
      }
      assets.push({
        card,
        item:
          card.type === 'equipment'
            ? {
                ...view,
                equipmentState: slot.equipmentState ?? DEFAULT_EQUIPMENT_STATE,
              }
            : view,
      })
      const removals = space === 'inventory' ? inventory : mountInventory
      removals.set(item.slotIndex, copies)
    } else if (space === 'completionItems') {
      const owned = player.completionItems.find(
        (entry) => entry.cardId === cardId
      )
      if (!owned || copies > owned.quantity) return null
      completionItems.set(cardId, copies)
      assets.push({ item: { space, cardId, copies } })
    } else {
      const folder =
        space === 'tcgFolder' ? player.tcgFolder : player.mount?.tcgFolder
      const owned = folder?.find((entry) => entry.cardId === cardId)
      if (
        !owned ||
        copies > owned.copies ||
        cards.get(cardId)?.type !== 'attribute'
      )
        return null
      const removals = space === 'tcgFolder' ? tcgFolder : mountTcgFolder
      removals.set(cardId, copies)
      assets.push({ item: { space, cardId, copies } })
    }
  }
  return {
    assets,
    player: {
      ...player,
      gold: player.gold - side.gold,
      inventory: removeIndexed(player.inventory, inventory),
      tcgFolder: removeCopies(player.tcgFolder, tcgFolder),
      completionItems: player.completionItems.flatMap((entry) => {
        const removed = completionItems.get(entry.cardId)
        if (removed === undefined) return [entry]
        const quantity = entry.quantity - removed
        return quantity > 0 ? [{ ...entry, quantity }] : []
      }),
      ...(player.mount && {
        mount: {
          ...player.mount,
          inventory: removeIndexed(player.mount.inventory, mountInventory),
          tcgFolder: removeCopies(player.mount.tcgFolder, mountTcgFolder),
        },
      }),
    },
  }
}

function receive(
  player: TPlayerState,
  assets: readonly TOutgoingAsset[],
  gold: number,
  config: TGameConfigValues
): Either<TTradeCause, TPlayerState> {
  const capacities = receiveCapacitiesOf(config, player.expansions)
  let next = player
  // Capacity failures are checked per kind, preserving offer order within each space.
  for (const asset of assets) {
    if (!('card' in asset)) continue
    const received = receiveResource({
      inventory: next.inventory,
      mount: next.mount,
      card: asset.card,
      quantity: asset.item.copies,
      capacities,
      equipmentState: compactEquipmentState(asset.item.equipmentState),
    })
    if (!received) return left('inventoryFull')
    next = {
      ...next,
      inventory: received.inventory,
      ...(next.mount && { mount: received.mount }),
    }
  }
  for (const asset of assets) {
    if ('card' in asset || asset.item.space === 'completionItems') continue
    const received = receiveAttribute({
      tcgFolder: next.tcgFolder,
      mount: next.mount,
      cardId: asset.item.cardId,
      quantity: asset.item.copies,
      capacities,
    })
    if (!received) return left('tcgFolderFull')
    next = {
      ...next,
      tcgFolder: received.tcgFolder,
      ...(next.mount && { mount: received.mount }),
    }
  }
  const finalGold = next.gold + gold
  if (
    !Number.isSafeInteger(finalGold) ||
    finalGold > capacitiesOf(config, next.expansions).purse
  )
    return left('purseFull')

  const completion = new Map(
    next.completionItems.map(({ cardId, quantity }) => [cardId, quantity])
  )
  for (const asset of assets) {
    if (asset.item.space !== 'completionItems') continue
    const { cardId, copies } = asset.item
    const quantity = (completion.get(cardId) ?? 0) + copies
    if (!Number.isSafeInteger(quantity)) return left('assetUnavailable')
    completion.set(cardId, quantity)
  }
  return right({
    ...next,
    gold: finalGold,
    completionItems: sortedByCardId(
      Array.from(completion, ([cardId, quantity]) => ({ cardId, quantity }))
    ),
  })
}

/** Simula as duas saídas antes de receber qualquer bem (REQ-193). */
export function simulateTrade(
  initiator: TTradeMember,
  invitee: TTradeMember,
  offer: TTradeOffer,
  config: TGameConfigValues,
  cards: ReadonlyMap<string, TCard>
): Either<TTradeAssetRefusal | 'invalidTradeOffer', TTradeTransfer> {
  if (!validTradeOffer(offer)) return left('invalidTradeOffer')
  const failure = (memberId: string, cause: TTradeCause) =>
    left<TTradeAssetRefusal, TTradeTransfer>({
      reason: 'tradeOfferUnavailable',
      memberId,
      cause,
    })
  const sent = outgoing(initiator.player, offer.offered, cards)
  if (!sent) return failure(initiator.memberId, 'assetUnavailable')
  const returned = outgoing(invitee.player, offer.requested, cards)
  if (!returned) return failure(invitee.memberId, 'assetUnavailable')
  const nextInitiator = receive(
    sent.player,
    returned.assets,
    offer.requested.gold,
    config
  )
  if (nextInitiator.isLeft())
    return failure(initiator.memberId, nextInitiator.value)
  const nextInvitee = receive(
    returned.player,
    sent.assets,
    offer.offered.gold,
    config
  )
  if (nextInvitee.isLeft()) return failure(invitee.memberId, nextInvitee.value)
  return right({
    initiator: nextInitiator.value,
    invitee: nextInvitee.value,
    offer: {
      offered: {
        gold: offer.offered.gold,
        items: sent.assets.map(({ item }) => item),
      },
      requested: {
        gold: offer.requested.gold,
        items: returned.assets.map(({ item }) => item),
      },
    },
  })
}
