import {
  EQUIPMENT_SLOTS,
  type TCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TPlayerState } from '../entities/party-member'
import { abilityOwnerCard, equippedAbility } from '../combat/abilities'
import { handCopiesOf } from '../random-event'

// Valor marginal: demanda das habilidades e disponibilidade de reposição.
// As cartas de terceiros informam a escassez, nunca entram no pagamento.
export function cardValues(
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>,
  others: readonly TPlayerState[],
  mode: 'value' | 'missingPayment' = 'value'
) {
  const demand = new Map<string, number>()
  for (const slot of [...EQUIPMENT_SLOTS, 'mount' as const]) {
    const owner = abilityOwnerCard(player, cards, slot)
    for (const entry of owner?.abilities ?? []) {
      if (!entry.id) continue
      const source =
        equippedAbility(player, cards, slot, entry.id, true) ??
        equippedAbility(player, cards, slot, entry.id, false)
      for (const cost of source?.ability.cost ?? []) {
        if (cost.kind !== 'discardFromHand') continue
        for (const { attribute, count } of cost.requirements)
          demand.set(attribute, (demand.get(attribute) ?? 0) + count)
      }
    }
  }
  if (mode === 'missingPayment') {
    for (const id of player.hand) {
      const card = cards.get(id)
      if (card?.type !== 'attribute') continue
      const key = card.attributes.find((a) => (demand.get(a) ?? 0) > 0) ?? 'any'
      demand.set(key, Math.max(0, (demand.get(key) ?? 0) - 1))
    }
  }
  // O topo pesa mais. Cofre exige retirada, descarte e terceiros dependem de outras ações.
  const supply = new Map<string, number>()
  function add(id: string, n: number) {
    supply.set(id, (supply.get(id) ?? 0) + n)
  }
  for (const id of player.hand) add(id, 1)
  player.deck.forEach((id, index) => add(id, 1 / (1 + index)))
  for (const id of player.discard) add(id, 0.25)
  for (const slot of player.inventory) add(slot.cardId, slot.quantity)
  for (const slot of player.vault.slots) add(slot.cardId, slot.quantity / 2)
  for (const other of others) {
    for (const id of other.hand) add(id, 0.25)
    for (const slot of other.inventory) add(slot.cardId, slot.quantity / 4)
  }
  return (id: string) => {
    const card = cards.get(id)
    const need =
      card?.type === 'attribute'
        ? card.attributes.reduce(
            (sum, key) => sum + (demand.get(key) ?? 0),
            demand.get('any') ?? 0
          )
        : 0
    if (mode === 'missingPayment' && !need) return 0
    return need + 1 / (1 + (supply.get(id) ?? 0))
  }
}

export function paymentOrder(
  player: TPlayerState,
  value: (id: string) => number
) {
  const copies = new Map(handCopiesOf(player).map((c) => [c.copyId, c.cardId]))
  return (a: string, b: string) =>
    value(copies.get(a) ?? a) - value(copies.get(b) ?? b)
}
