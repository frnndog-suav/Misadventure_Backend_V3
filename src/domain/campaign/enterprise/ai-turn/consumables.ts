import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import { activatableEffects } from '../activatable-effects'
import { applyAbilityEffect } from '../combat/abilities'
import { boostedEffect } from '../effect-bonus'
import { passiveActivationsOf } from '../passive-effects/sources'
import { payAbility } from '../combat/payment'
import type { Party } from '../entities/party'
import { maxHealthOf, type TPlayerState } from '../entities/party-member'
import { capacitiesOf } from '../markets'
import type { TEventPayment } from '../party-action'
import { handCopiesOf } from '../random-event'
import type { Candidate } from '.'
import { paymentOrder } from './information'

export function consumables(
  party: Party,
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>,
  value: (id: string) => number
): Candidate[] {
  if (!player.inventory.some((slot) => cards.get(slot.cardId)?.type === 'item'))
    return []
  const candidates: Candidate[] = []
  const order = paymentOrder(player, value)
  const copies = handCopiesOf(player)
  const passives = passiveActivationsOf(player, cards)
  for (const { source, cardId, effectIndex } of activatableEffects(player, [
    ...cards.values(),
  ])) {
    if (source !== 'inventory') continue
    const card = cards.get(cardId)
    if (card?.type !== 'item' || card.itemCategory !== 'consumable') continue
    const effect = boostedEffect(card.effects[effectIndex], card, passives)
    if (!effect.cost.some((c) => c.kind === 'consumeSelf')) continue
    const selection: TEventPayment = {}
    const paid = payAbility(
      player,
      cardId,
      effect.cost,
      cards,
      party.rngState,
      undefined,
      { simulate: true, plan: { order, selection } }
    )
    if (paid.isLeft()) continue
    const after = paid.value.player
    const changed = applyAbilityEffect(
      after,
      effect,
      cardId,
      'forecast',
      capacitiesOf(party.config, player.expansions).purse,
      effectIndex
    )
    const health = changed.health - player.health
    const draw = changed.hand
      .slice(after.hand.length)
      .reduce((n, id) => n + value(id), 0)
    const gain =
      draw +
      changed.vigor -
      player.vigor +
      changed.peak -
      player.peak -
      value(cardId)
    const gold = changed.gold - player.gold
    if (health <= 0 && gain <= 0 && gold <= 0) continue
    // Preparar recebe IDs de cartas, combate recebe IDs de cópias.
    const handCards = selection.handCards?.map(
      (id) => copies.find((c) => c.copyId === id)!.cardId
    )
    candidates.push({
      projected: changed,
      action: {
        type: 'prepare',
        operation: 'activate',
        cardId,
        effectIndex,
        ...(handCards && { payment: { handCards } }),
      },
      scores: {
        avoidKnockout: health / maxHealthOf(player),
        peak: Math.max(0, gain) / (1 + Math.max(0, gain)),
        gold,
      },
    })
  }
  return candidates
}
