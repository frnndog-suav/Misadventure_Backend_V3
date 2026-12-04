import type {
  TAttribute,
  TCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TPaymentCostKind } from '@/domain/catalog/enterprise/value-objects/effect'

import type { TPlayerState } from '../entities/party-member'

export type TPaymentRestrictions = {
  costKinds: TPaymentCostKind[]
  attributes: TAttribute[]
}

export type TPaymentRestricted = TPaymentRestrictions & {
  reason: 'paymentRestricted'
}

export function paymentRestrictionsOf(
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>
): TPaymentRestrictions {
  const zone = cards.get(player.zoneId)
  const zoneEffects =
    zone?.type === 'zone'
      ? zone.effects.filter(
          ({ trigger, cost, duration }) =>
            trigger === null &&
            cost.length === 0 &&
            duration.kind === 'whileInThisZone'
        )
      : []
  const activations = [...player.statuses, ...zoneEffects].flatMap(
    ({ activation }) => activation
  )
  const costKinds = new Set<TPaymentCostKind>()
  const attributes = new Set<TAttribute>()
  for (const activation of activations) {
    if (activation.kind !== 'restrictPayment') continue
    for (const kind of activation.costKinds) costKinds.add(kind)
    for (const attribute of activation.attributes) attributes.add(attribute)
  }
  return { costKinds: [...costKinds], attributes: [...attributes] }
}

export function blockedCardAttributes(
  cardId: string,
  cards: ReadonlyMap<string, TCard>,
  blocked: readonly TAttribute[]
): readonly TAttribute[] {
  const card = cards.get(cardId)
  return card?.type === 'attribute'
    ? card.attributes.filter((attribute) => blocked.includes(attribute))
    : []
}

export function restrictedDebit(
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>,
  ...kinds: TPaymentCostKind[]
): TPaymentRestricted | null {
  const restrictions = paymentRestrictionsOf(player, cards)
  const costKinds = kinds.filter((kind) =>
    restrictions.costKinds.includes(kind)
  )
  return costKinds.length
    ? { reason: 'paymentRestricted', costKinds, attributes: [] }
    : null
}
