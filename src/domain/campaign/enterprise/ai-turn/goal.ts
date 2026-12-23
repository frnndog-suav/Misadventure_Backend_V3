import type { TPlayerState } from '../entities/party-member'
import type { TAiPlayerPriority } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import type { Candidate } from '.'
import type { Party } from '../entities/party'
import type {
  TCard,
  TCombatEventCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import { knockoutRisk } from './risk'

const goals = {
  avoidKnockout: 'recover',
  dimensionCompletion: 'completeDimension',
  quests: 'quests',
  peak: 'prepare',
  gold: 'gold',
} as const

export function turnGoal(
  order: readonly TAiPlayerPriority[],
  facts: {
    risk: number
    completion: boolean
    quests: boolean
    prepare: boolean
    gold: boolean
  }
) {
  const available = {
    avoidKnockout: facts.risk > 0.5,
    dimensionCompletion: facts.completion,
    quests: facts.quests,
    peak: facts.prepare,
    gold: facts.gold,
  }
  return goals[order.find((key) => available[key]) ?? 'gold']
}

export function reserveForBoss({ action, vigorCost }: Candidate) {
  return (
    (action.type === 'prepare' && action.operation === 'activate') ||
    (vigorCost ?? 0) > 0
  )
}

export function fightRisk(
  party: Party,
  cards: ReadonlyMap<string, TCard>,
  fight: TCombatEventCard,
  player?: TPlayerState
) {
  const { state, fighter } = party.previewFight(fight, cards, player)
  const risk = knockoutRisk(state, [fighter], party.config)
  return Math.min(...state.enemies.map((enemy) => risk({ targetId: enemy.id })))
}

export function prioritize(
  candidates: Candidate[],
  order: readonly TAiPlayerPriority[],
  risk: number,
  rest: boolean
) {
  const advances = (key: TAiPlayerPriority) =>
    candidates.some((c) => (c.scores?.[key] ?? 0) > 0)
  const goal = turnGoal(order, {
    risk,
    completion: advances('dimensionCompletion'),
    quests: advances('quests'),
    prepare: advances('peak'),
    gold: advances('gold'),
  })
  const priority = order.find((key) => goals[key] === goal)!
  return candidates
    .filter((c) => goal !== 'completeDimension' || !reserveForBoss(c))
    .map((c) => {
      if (rest && goal === 'completeDimension' && c.action.type === 'recover')
        return { ...c, scores: { ...c.scores, dimensionCompletion: 1 } }
      const scores = { ...c.scores }
      if (goal !== 'recover') delete scores.avoidKnockout
      if ((scores[priority] ?? 0) > 0)
        scores[priority] = (1 + (scores[priority] ?? 0)) / 2
      return { ...c, scores }
    })
}
