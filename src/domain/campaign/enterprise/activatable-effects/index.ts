import { type Either, left, right } from '@/core/error/either'
import type { RngState } from '@/core/rng/seeded-rng'
import {
  EQUIPMENT_SLOTS,
  type TAttributeCard,
  type TCard,
  type TEquipmentCard,
  type TItemCard,
  type TMountCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TActivation,
  TCost,
  TEffect,
  TEventPhase,
} from '@/domain/catalog/enterprise/value-objects/effect'

import { equipmentWorks } from '../effective-modifiers'
import {
  EXECUTABLE_COSTS,
  payEffectCosts,
  type TPayment,
  type TPaymentRefusal,
} from '../effect-payment'
import {
  describeHandPayment,
  matchingHands,
} from '../effect-payment/hand-payment'
import type { TPlayerState } from '../entities/party-member'
import type { TActivateOperation } from '../party-action'
import {
  blockedCardAttributes,
  paymentRestrictionsOf,
} from '../payment-restrictions'
import type { TPlayerStatus } from '../player-status'

const ACTIVATIONS = [
  'gainGold',
  'loseGold',
  'heal',
  'loseLife',
  'restoreVigor',
  'gainPeak',
  'keepPeakOnKnockout',
  'modifierFlat',
  'modifierPercent',
  'drawCards',
  'removeDebuffs',
  'removeBuffs',
  'fleeTargetOverride',
  'fleeTargetModifier',
  'diceResultModifier',
  'loseMount',
  'restrictPayment',
] as const satisfies readonly TActivation['kind'][]

function isEventRuleActivation(entry: TActivation): boolean {
  return (
    entry.kind === 'fleeTargetOverride' ||
    entry.kind === 'fleeTargetModifier' ||
    entry.kind === 'diceResultModifier'
  )
}

const DURATIONS = [
  'untilEndOfTurn',
  'untilStartOfNextTurn',
  'forOwnTurns',
  'untilEndOfRound',
  'forRounds',
  'untilLeaveZone',
  'whileInThisZone',
  'infinite',
  'untilPartyEnd',
  'untilEventEnd',
  'untilEventPhaseEnd',
  'untilKnockout',
] as const satisfies readonly TPlayerStatus['duration']['kind'][]

function hasKind<const T extends string>(
  kinds: readonly T[],
  kind: string
): kind is T {
  return (kinds as readonly string[]).includes(kind)
}

export type TExecutableActivation = Extract<
  TActivation,
  { kind: (typeof ACTIVATIONS)[number] }
>
export function isExecutableActivation(
  entry: TActivation
): entry is TExecutableActivation {
  return (
    hasKind(ACTIVATIONS, entry.kind) &&
    ((entry.kind !== 'removeBuffs' && entry.kind !== 'removeDebuffs') ||
      entry.target === 'self')
  )
}

export function isStatusDuration(
  value: TEffect['duration']
): value is TPlayerStatus['duration'] {
  return hasKind(DURATIONS, value.kind)
}
type TExecutableCost = Extract<
  TCost,
  { kind: (typeof EXECUTABLE_COSTS)[number] }
>
// Somente a busca imediata no inventario recebe um indice resolvido.
// Nao ampliar isExecutableActivation: combate e passivas tambem o usam.
export type TResolvedActivation =
  | TExecutableActivation
  | (Extract<TActivation, { kind: 'searchAttribute' }> & {
      discardIndex: number
    })

type TExecutableEffect = Omit<TEffect, 'cost' | 'activation' | 'duration'> & {
  cost: readonly TExecutableCost[]
  activation: readonly TResolvedActivation[]
  duration: TPlayerStatus['duration'] | { kind: 'immediate' }
}

type TSource =
  | { source: 'inventory' | 'equipment'; card: TItemCard | TEquipmentCard }
  /** A carta da montaria em uso, sem requisito de Pico (REQ-157). */
  | { source: 'mount'; card: TMountCard }
  /** Carta de atributo Aprimorada na mão (REQ-276). */
  | { source: 'hand'; card: TAttributeCard }
export type TActivateRefusal =
  | TPaymentRefusal
  | {
      reason:
        | 'notOwned'
        | 'peakRequirementNotMet'
        | 'equipmentNotInUse'
        | 'effectNotFound'
        | 'notActivatable'
        | 'notActivatableYet'
        | 'attributeNotInDiscard'
        | 'targetUnavailable'
      cardId?: string
    }
export type TActivatableEffect = {
  cardId: string
  effectIndex: number
  source: TSource['source']
  handPayment:
    | (NonNullable<ReturnType<typeof handPayment>> & {
        choices: {
          costIndex: number
          count: number
          text: string
          eligibleCardIds: string[]
        }[]
      })
    | null
}

export function handPayment(effect: TEffect) {
  return describeHandPayment(
    effect.cost.filter((cost) => cost.kind === 'discardFromHand')
  )
}

function describeEffectPayment(
  effect: TEffect,
  hand: readonly string[],
  catalog: ReadonlyMap<string, TCard>,
  specializations: TPlayerState['specializations']
): TActivatableEffect['handPayment'] {
  const summary = handPayment(effect)
  if (!summary) return null
  const choices = effect.cost.flatMap((cost, costIndex) => {
    if (cost.kind !== 'discardFromHand' || cost.random) return []
    const description = describeHandPayment([cost])
    if (!description) return []
    const eligibleCardIds = [...new Set(hand)].filter(
      (id) =>
        !matchingHands(cost, hand, catalog, id, specializations).next().done
    )
    return [{ costIndex, ...description, eligibleCardIds }]
  })
  return { ...summary, choices }
}

function resolveEffect(
  player: TPlayerState,
  { card, source }: TSource,
  effectIndex: number,
  catalog: ReadonlyMap<string, TCard>,
  phase?: TEventPhase
): Either<TActivateRefusal, TExecutableEffect> {
  if (
    card.type === 'equipment' &&
    source === 'equipment' &&
    !equipmentWorks(card, player.peak)
  ) {
    return left({ reason: 'peakRequirementNotMet' })
  }
  if (card.type === 'equipment' && source === 'inventory') {
    return left({ reason: 'equipmentNotInUse' })
  }
  if (card.type === 'attribute' && card.attributeKind !== 'enhanced') {
    return left({ reason: 'notActivatable' })
  }
  const effect = card.effects[effectIndex]
  if (!effect) return left({ reason: 'effectNotFound' })
  if (effect.trigger !== null || effect.cost.length === 0) {
    return left({ reason: 'notActivatable' })
  }
  const { cost, activation, duration } = effect
  const [search] = activation
  const [payment] = cost
  if (
    phase === undefined &&
    source === 'inventory' &&
    card.type === 'item' &&
    card.itemCategory === 'consumable' &&
    duration.kind === 'immediate' &&
    cost.length === 1 &&
    payment.kind === 'consumeSelf' &&
    activation.length === 1 &&
    search.kind === 'searchAttribute' &&
    search.source === 'discardPile' &&
    search.count === 1 &&
    !search.shuffle
  ) {
    const discardIndex = player.discard.findIndex((id) => {
      const candidate = catalog.get(id)
      return (
        candidate?.type === 'attribute' &&
        candidate.attributes.includes(search.attribute)
      )
    })
    if (discardIndex < 0) return left({ reason: 'attributeNotInDiscard' })
    return right({
      ...effect,
      cost: [payment],
      duration,
      activation: [{ ...search, discardIndex }],
    })
  }
  if (
    !cost.every((entry): entry is TExecutableCost =>
      hasKind(EXECUTABLE_COSTS, entry.kind)
    ) ||
    !activation.every(isExecutableActivation) ||
    (phase === undefined && activation.some(isEventRuleActivation))
  ) {
    return left({ reason: 'notActivatableYet' })
  }
  if (duration.kind === 'immediate') {
    if (
      activation.some(
        ({ kind }) =>
          kind === 'modifierFlat' ||
          kind === 'modifierPercent' ||
          kind === 'keepPeakOnKnockout' ||
          kind === 'restrictPayment'
      ) ||
      activation.some(isEventRuleActivation)
    ) {
      return left({ reason: 'notActivatableYet' })
    }
    return right({ ...effect, cost, activation, duration })
  }
  if (!isStatusDuration(duration) || effect.mark === null) {
    return left({ reason: 'notActivatableYet' })
  }
  if (
    (duration.kind === 'untilEventEnd' && phase === undefined) ||
    (duration.kind === 'untilEventPhaseEnd' && phase !== duration.phase)
  ) {
    return left({ reason: 'notActivatable' })
  }
  return right({ ...effect, cost, activation, duration })
}

/** A carta só vale na origem do tipo dela: montaria, item/equipamento ou atributo na mão. */
function sourceOf(card: TCard, kind: TSource['source']): TSource | null {
  switch (card.type) {
    case 'mount':
      return kind === 'mount' ? { source: kind, card } : null
    case 'attribute':
      return kind === 'hand' ? { source: kind, card } : null
    case 'item':
    case 'equipment':
      return kind === 'inventory' || kind === 'equipment'
        ? { source: kind, card }
        : null
    default:
      return null
  }
}

/** Tira uma cópia da carta da mão (REQ-276, D-220 b): ela não paga o próprio custo. */
function withoutHandCopy(player: TPlayerState, cardId: string): TPlayerState {
  const index = player.hand.indexOf(cardId)
  return index < 0
    ? player
    : { ...player, hand: player.hand.filter((_, i) => i !== index) }
}

/** Lista em ordem de inventário, equipamento, montaria e mão (REQ-101, REQ-276). */
export function activatableEffects(
  player: TPlayerState,
  cards: readonly TCard[],
  phase?: TEventPhase
): TActivatableEffect[] {
  const catalog = new Map(cards.map((card) => [card.id, card]))
  const { attributes } = paymentRestrictionsOf(player, catalog)
  const payableHand = (owner: TPlayerState) =>
    owner.hand.filter(
      (id) => blockedCardAttributes(id, catalog, attributes).length === 0
    )
  const seen = new Set<string>()
  const available: TActivatableEffect[] = []
  const add = (cardId: string, kind: TSource['source']) => {
    const card = catalog.get(cardId)
    const found = card ? sourceOf(card, kind) : null
    if (!found || seen.has(cardId)) return
    seen.add(cardId)
    const { source } = found
    const owner = source === 'hand' ? withoutHandCopy(player, cardId) : player
    for (const [effectIndex] of found.card.effects.entries()) {
      const effect = resolveEffect(player, found, effectIndex, catalog, phase)
      if (
        effect.isLeft() ||
        payEffectCosts(owner, cardId, effect.value.cost, catalog).isLeft()
      )
        continue
      available.push({
        cardId,
        effectIndex,
        source,
        handPayment: describeEffectPayment(
          effect.value,
          payableHand(owner),
          catalog,
          owner.specializations
        ),
      })
    }
  }
  for (const { cardId } of player.inventory) {
    if (!Object.values(player.equipment).includes(cardId))
      add(cardId, 'inventory')
  }
  for (const slot of EQUIPMENT_SLOTS) {
    const cardId = player.equipment[slot]
    if (cardId !== null) add(cardId, 'equipment')
  }
  if (player.mount) add(player.mount.cardId, 'mount')
  for (const cardId of player.hand) add(cardId, 'hand')
  return available
}

export function prepareEffect(
  player: TPlayerState,
  operation: TActivateOperation,
  cards: readonly TCard[],
  rngState: RngState,
  phase?: TEventPhase
): Either<TActivateRefusal, TPayment & { effect: TExecutableEffect }> {
  const { cardId, effectIndex } = operation
  const inUse = Object.values(player.equipment).includes(cardId)
  const catalog = new Map(cards.map((card) => [card.id, card]))
  const card = catalog.get(cardId)
  const kind: TSource['source'] | null =
    player.mount?.cardId === cardId
      ? 'mount'
      : inUse
        ? 'equipment'
        : player.inventory.some((slot) => slot.cardId === cardId)
          ? 'inventory'
          : player.hand.includes(cardId)
            ? 'hand'
            : null
  const source = card && kind ? sourceOf(card, kind) : null
  if (!source) return left({ reason: 'notOwned', cardId })
  const effect = resolveEffect(player, source, effectIndex, catalog, phase)
  if (effect.isLeft()) return left(effect.value)
  const payer =
    source.source === 'hand' ? withoutHandCopy(player, cardId) : player
  const payment = payEffectCosts(payer, cardId, effect.value.cost, catalog, {
    handCards: operation.payment?.handCards,
    rngState,
  })
  if (payment.isLeft()) return left(payment.value)
  const paid =
    source.source === 'hand'
      ? {
          ...payment.value,
          player: {
            ...payment.value.player,
            discard: [...payment.value.player.discard, cardId],
          },
        }
      : payment.value
  return right({ ...paid, effect: effect.value })
}
