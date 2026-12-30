import type {
  TActivation,
  TDuration,
  TEffectMark,
} from '@/domain/catalog/enterprise/value-objects/effect'

import type { TModifier } from '@/domain/catalog/enterprise/value-objects/card'
import type { TSpecializationSource } from '@/domain/campaign/enterprise/specializations'

type TStatusDuration = Extract<
  TDuration,
  {
    kind:
      | 'untilEndOfTurn'
      | 'untilStartOfNextTurn'
      | 'forOwnTurns'
      | 'untilEndOfRound'
      | 'forRounds'
      | 'untilLeaveZone'
      | 'whileInThisZone'
      | 'infinite'
      | 'untilPartyEnd'
      | 'untilEventEnd'
      | 'untilEventPhaseEnd'
      | 'untilOwnCombatTurnEnd'
      | 'forOwnCombatTurns'
      | 'forCombatCycles'
      | 'untilDamageTaken'
      | 'untilAttackMade'
      | 'untilAttackMissed'
      | 'untilAbilityUsed'
      | 'forAbilitiesUsed'
      | 'whileAbilityActive'
      | 'untilNextCombatEnd'
      | 'untilCombatOrTurnEnd'
      | 'forCombats'
      | 'untilCombatWon'
      | 'untilKnockout'
  }
>

/** Estado de um efeito já aplicado ao jogador (REQ-103, D-99). */
export type TPlayerStatus = Readonly<{
  statusId: string
  /** `null` quando a origem é uma especialização (CONTRATO FEAT-60). */
  sourceCardId: string | null
  sourceSpecialization?: TSpecializationSource
  effectIndex: number
  text: string
  mark: TEffectMark
  activation: readonly TActivation[]
  duration: TStatusDuration
  remaining: number | null
}>

const sameSource = (a: TPlayerStatus, b: TPlayerStatus) =>
  a.effectIndex === b.effectIndex &&
  a.sourceCardId === b.sourceCardId &&
  a.sourceSpecialization?.classId === b.sourceSpecialization?.classId &&
  a.sourceSpecialization?.specializationId ===
    b.sourceSpecialization?.specializationId

/**
 * D-251 (d): o efeito com `limit` que resolve de novo soma o modificador fixo
 * no status que ele já criou, se ainda existir, em vez de criar outro.
 */
export function growRepeatedStatus(
  statuses: readonly TPlayerStatus[],
  statusId: string
): readonly TPlayerStatus[] {
  // O recém-criado é o último; um id pode se repetir no mesmo turno.
  const added = statuses.at(-1)
  if (added?.statusId !== statusId) return statuses
  const previous = statuses.find(
    (status) => status !== added && sameSource(status, added)
  )
  const flat = (status: TPlayerStatus) =>
    status.activation.flatMap((entry) =>
      entry.kind === 'modifierFlat' ? entry.changes : []
    )
  if (
    !previous ||
    ![...previous.activation, ...added.activation].every(
      ({ kind }) => kind === 'modifierFlat'
    )
  )
    return statuses
  const totals = new Map<TModifier, number>()
  for (const { modifier, amount } of [...flat(previous), ...flat(added)])
    totals.set(modifier, (totals.get(modifier) ?? 0) + amount)
  const grown: TPlayerStatus = {
    ...previous,
    activation: [
      {
        kind: 'modifierFlat',
        changes: [...totals].map(([modifier, amount]) => ({
          modifier,
          amount,
        })),
      },
    ],
  }
  return statuses.flatMap((status) =>
    status === added ? [] : [status === previous ? grown : status]
  )
}

/** Tira o status anterior do mesmo efeito e da mesma fonte (REQ-381). */
export function renewStatus(
  statuses: readonly TPlayerStatus[],
  statusId: string
): readonly TPlayerStatus[] {
  const added = statuses.find((status) => status.statusId === statusId)
  return added
    ? statuses.filter(
        (status) => status === added || !sameSource(status, added)
      )
    : statuses
}

type TTurnTransition = Readonly<{
  ownTurnEnded: boolean
  ownTurnStarted: boolean
  roundEnded: boolean
}>

export function statusAfterTurn(
  status: TPlayerStatus,
  { ownTurnEnded, ownTurnStarted, roundEnded }: TTurnTransition
): TPlayerStatus | null {
  const duration = status.duration
  switch (duration.kind) {
    case 'untilEndOfTurn':
    case 'untilCombatOrTurnEnd':
      return ownTurnEnded ? null : status
    case 'untilStartOfNextTurn':
      return ownTurnStarted ? null : status
    case 'untilEndOfRound':
      return roundEnded ? null : status
    case 'forOwnTurns':
    case 'forRounds': {
      const boundaryReached =
        duration.kind === 'forOwnTurns' ? ownTurnEnded : roundEnded
      if (!boundaryReached || status.remaining === null) return status
      const remaining = status.remaining - 1
      return remaining <= 0 ? null : { ...status, remaining }
    }
    case 'untilLeaveZone':
    case 'whileInThisZone':
    case 'infinite':
    case 'untilPartyEnd':
    case 'untilEventEnd':
    case 'untilEventPhaseEnd':
    case 'untilOwnCombatTurnEnd':
    case 'forOwnCombatTurns':
    case 'forCombatCycles':
    case 'untilDamageTaken':
    case 'untilAttackMade':
    case 'untilAttackMissed':
    case 'untilAbilityUsed':
    case 'forAbilitiesUsed':
    case 'whileAbilityActive':
    case 'untilNextCombatEnd':
    case 'forCombats':
    case 'untilCombatWon':
    case 'untilKnockout':
      return status
    default: {
      const _exhaustive: never = duration
      return _exhaustive
    }
  }
}

export function combatStatusesAfterTurn(
  statuses: readonly TPlayerStatus[],
  ownTurnEnded: boolean,
  cycleEnded: boolean
) {
  return statuses.flatMap((status) => {
    const { kind } = status.duration
    if (ownTurnEnded && kind === 'untilOwnCombatTurnEnd') return []
    if (
      (ownTurnEnded && kind === 'forOwnCombatTurns') ||
      (cycleEnded && kind === 'forCombatCycles')
    ) {
      const remaining = (status.remaining ?? 1) - 1
      return remaining > 0 ? [{ ...status, remaining }] : []
    }
    return [status]
  })
}

export function combatStatusesAfterEnd(
  statuses: readonly TPlayerStatus[],
  won: boolean
) {
  return statuses.flatMap((status) => {
    switch (status.duration.kind) {
      case 'untilOwnCombatTurnEnd':
      case 'forOwnCombatTurns':
      case 'forCombatCycles':
      case 'untilNextCombatEnd':
      case 'untilCombatOrTurnEnd':
      case 'whileAbilityActive':
      case 'untilAttackMade':
      case 'untilAttackMissed':
      case 'untilDamageTaken':
        return []
      case 'untilCombatWon':
        return won ? [] : [status]
      case 'forCombats': {
        const remaining = (status.remaining ?? status.duration.count) - 1
        return remaining > 0 ? [{ ...status, remaining }] : []
      }
      default:
        return [status]
    }
  })
}

export function statusesAfterAbility(
  statuses: readonly TPlayerStatus[],
  element:
    import('@/domain/catalog/enterprise/value-objects/card').TElement | null
) {
  return statuses.flatMap((status) => {
    if (
      status.activation.some(({ kind }) => kind === 'changeNextAbilityElement')
    )
      return []
    if (
      status.duration.kind === 'untilAbilityUsed' &&
      (status.duration.element === null || status.duration.element === element)
    )
      return []
    if (status.duration.kind === 'forAbilitiesUsed') {
      const remaining = (status.remaining ?? status.duration.count) - 1
      return remaining > 0 ? [{ ...status, remaining }] : []
    }
    return [status]
  })
}
