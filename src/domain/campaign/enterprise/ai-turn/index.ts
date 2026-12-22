import { consumables } from './consumables'
import type {
  TCard,
  TClassDefinition,
  TDimensionCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TAiPlayerPriority } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import { combatCandidates } from './combat'
import { cardValues } from './information'
import type { Party } from '../entities/party'
import { maxHealthOf } from '../entities/party-member'
import { sellOffersOf } from '../market-trade'
import { capacitiesOf } from '../markets'
import type { TPartyAction, TTradeAction } from '../party-action'
import { aiBuildOptions } from './build'
import { eventPaymentIntents } from './event-payments'
import { movesTowardLocations, movesTowardQuests } from './quest-movement'

type AiTurnAction = Exclude<TPartyAction, TTradeAction>

export type Candidate = {
  vigorCost?: number
  action: AiTurnAction
  scores?: Partial<Record<TAiPlayerPriority, number>>
}

export function aiTurnIntents(
  party: Party,
  cards: ReadonlyMap<string, TCard>,
  dimension: TDimensionCard | null,
  classes: readonly TClassDefinition[],
  canStartEvent: boolean
): AiTurnAction[] {
  const candidates = turnCandidates(
    party,
    cards,
    dimension,
    classes,
    canStartEvent
  )
  const { aiPlayerPriorities } = party.config
  return candidates
    .sort((first, second) => {
      for (const priority of aiPlayerPriorities) {
        const difference =
          (second.scores?.[priority] ?? 0) - (first.scores?.[priority] ?? 0)
        if (difference !== 0) return difference
      }
      return (first.vigorCost ?? 0) - (second.vigorCost ?? 0)
    })
    .map(({ action }) => action)
}

function turnCandidates(
  party: Party,
  cards: ReadonlyMap<string, TCard>,
  dimension: TDimensionCard | null,
  classes: readonly TClassDefinition[],
  canStartEvent: boolean
): Candidate[] {
  const actor = party.members.find(({ id }) => id.equals(party.turn.memberId))
  if (!actor) return []
  const { player } = party.combatActor || actor
  const trigger = party.triggeredEffectChoice
  const effect = trigger?.effects[0]
  if (trigger && effect) {
    return [
      {
        action: {
          type: 'resolveTriggeredEffect',
          choiceId: trigger.choiceId,
          effectId: effect.effectId,
          decision: effect.mode === 'automatic' ? 'resolve' : 'decline',
        },
      },
    ]
  }

  const combat = party.describeCombat(cards)
  const others = party.members.map((m) => m.player).filter((p) => p !== player)
  const value = cardValues(player, cards, others)
  if (combat) return combatCandidates(party, cards, combat, player, value)

  const reward = party.pendingRewards[0]
  if (reward) {
    const rewardId = reward.id
    return [
      {
        action: {
          type: 'resolveReward',
          rewardId,
          choice: 'keep',
          discard: [],
        },
      },
      { action: { type: 'resolveReward', rewardId, choice: 'leave' } },
    ]
  }

  const event = party.eventEncounter
  if (event) {
    const encounterId = event.id
    if (event.phase === 'anticipation')
      return [{ action: { type: 'revealEvent', encounterId } }]
    return [
      { action: { type: 'resolveEvent', encounterId } },
      ...eventPaymentIntents(
        event,
        player,
        cards,
        party.config.refineBonusPercent,
        value
      ).map((action) => ({ action })),
      { action: { type: 'giveUpEvent', encounterId } },
    ]
  }

  const candidates: Candidate[] = consumables(party, player, cards, value)
  const currentZone = cards.get(player.zoneId)
  if (
    party.canCompleteDimension(
      currentZone?.type === 'zone' ? currentZone : null,
      dimension
    )
  )
    candidates.push({
      action: { type: 'completeDimension' },
      scores: { dimensionCompletion: 1 },
    })
  const seenGeneric = new Set<'takeTrialQuest' | 'trainWithMentor'>()
  const { questChoices } = party.questState(actor, cards, classes)
  for (const { actionPoints: _cost, gold, ...action } of questChoices) {
    if (action.type === 'abandonQuest') continue
    if (action.type === 'takeTrialQuest' || action.type === 'trainWithMentor') {
      if (seenGeneric.has(action.type)) continue
      seenGeneric.add(action.type)
    }
    const progress =
      action.type === 'finishQuest'
        ? 3
        : action.type === 'continueQuest'
          ? 2
          : 1
    candidates.push({ action, scores: { quests: progress, gold: -gold } })
  }
  if (party.turn.actionPoints > 0) {
    const completion = dimension?.completion
    if (
      completion &&
      currentZone?.type === 'zone' &&
      currentZone.title !== completion.zoneTitle
    ) {
      const goal = party.dimension.map.zones
        .map(({ zoneId }) => cards.get(zoneId))
        .find(
          (card) => card?.type === 'zone' && card.title === completion.zoneTitle
        )
      if (
        goal?.type === 'zone' &&
        party.canCompleteDimension(goal, dimension)
      ) {
        for (const action of movesTowardLocations(
          party.dimension.map,
          player,
          cards,
          [{ type: 'zoneTitle', title: completion.zoneTitle }]
        )) {
          candidates.push({ action, scores: { dimensionCompletion: 0.5 } })
        }
      }
    }
    for (const action of movesTowardQuests(party.dimension.map, player, cards))
      candidates.push({ action, scores: { quests: 0.5 } })
    for (const action of aiBuildOptions(
      player,
      cards,
      classes,
      party.config,
      value
    ))
      candidates.push({ action, scores: { peak: 1 } })
    const config = party.config
    if (player.brokenEquipment?.length) {
      const services = party.describeBlacksmith(actor, cards)?.blacksmith
      for (const { target, repair } of services?.equipment ?? []) {
        if (
          target.location !== 'equipment' ||
          !repair ||
          repair.gold > player.gold
        )
          continue
        candidates.push({
          action: {
            type: 'visitBlacksmith',
            operations: [{ operation: 'repair', target }],
          },
          scores: { avoidKnockout: 0.2, peak: 1, gold: -repair.gold },
        })
      }
    }
    const purseRoom =
      capacitiesOf(config, player.expansions).purse - player.gold
    if (
      purseRoom > 0 &&
      currentZone?.type === 'zone' &&
      currentZone.zoneActions.includes('visitMarket')
    ) {
      for (const { source, cardId, lotSize, price } of sellOffersOf(
        config,
        player,
        cards
      )) {
        const card = cards.get(cardId)
        if (
          card?.type !== 'item' ||
          card.itemCategory !== 'treasure' ||
          price <= 0
        )
          continue
        candidates.push({
          action: {
            type: 'visitMarket',
            operations: [
              { operation: 'sell', source, cardId, quantity: lotSize },
            ],
          },
          scores: { gold: Math.min(price, purseRoom) },
        })
      }
    }
    if (canStartEvent)
      candidates.push({
        action: { type: 'startEvent' },
        scores: {
          avoidKnockout: player.health < maxHealthOf(player) / 2 ? -1 : 0,
          peak: 0.5,
        },
      })
  }
  const draw = player.deck.slice(
    0,
    Math.max(0, party.config.recoverHandSize - player.hand.length)
  )
  const gain = draw.reduce((sum, id) => sum + value(id), 0)
  if (
    party.turn.actionPoints > 0 &&
    (gain > 0 ||
      player.health < maxHealthOf(player) ||
      player.vigor < player.peak)
  )
    candidates.push({
      action: { type: 'recover', option: 'drawToHand' },
      scores: {
        avoidKnockout: Math.max(0, 1 - player.health / maxHealthOf(player)),
        peak: gain / (1 + gain),
      },
    })
  candidates.push({ action: { type: 'endTurn' } })
  return candidates
}
