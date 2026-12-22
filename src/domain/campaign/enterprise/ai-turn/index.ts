import { fightRisk, prioritize } from './goal'
import { missingCompletionItems } from '../trade'
import { scavengeTargets } from '../scavenge'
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
  const zone = currentZone?.type === 'zone' ? currentZone : null
  const completion = dimension?.completion
  const boss = completion?.finalBoss
  const bossRisk =
    boss && dimension
      ? fightRisk(party, cards, {
          ...boss,
          type: 'combatEvent',
          id: dimension.id,
          collectionId: dimension.collectionId,
          goodOutcome: { text: '' },
          badOutcome: { text: '' },
        })
      : 0
  const next =
    canStartEvent && zone
      ? party.previewEvent(zone, dimension, cards)
      : undefined
  const eventRisk =
    next?.type === 'combatEvent' ? fightRisk(party, cards, next) : 0
  let rest = false
  let approaching = false
  if (completion && zone && party.turn.actionPoints > 0) {
    const missing = missingCompletionItems(player, completion.requirement)
    const ready = !missing.length
    const map = party.dimension.map
    const routes = movesTowardLocations(map, player, cards, [
      { type: 'zoneTitle', title: completion.zoneTitle },
    ])
    const here = zone.title === completion.zoneTitle
    approaching = ready && (here || routes.length > 0)
    if (approaching && bossRisk <= 0.5) {
      if (party.canCompleteDimension(zone, dimension))
        candidates.push({
          action: { type: 'completeDimension' },
          scores: { dimensionCompletion: 1 },
        })
      for (const { action, cost } of routes) {
        rest = cost === 1 && bossRisk > 0
        candidates.push({
          action,
          scores: { dimensionCompletion: 1 / (1 + cost) },
        })
      }
    }
    if (!ready && bossRisk <= 0.5 && (here || routes.length)) {
      const needs = (id: string) => missing.some((m) => m.cardId === id)
      const sources = party.rewardDecks.flatMap(({ zoneType, cards: deck }) => {
        if (!deck.some(needs)) return []
        const local = zone.zoneType === zoneType
        const steps = movesTowardLocations(map, player, cards, [
          { type: 'zoneType', zoneType },
        ])
        return local || steps.length ? [{ local, steps, deck }] : []
      })
      const available = sources.flatMap((s) => s.deck)
      if (
        missing.every(
          (m) => available.filter((id) => id === m.cardId).length >= m.copies
        )
      ) {
        const local = sources.find((s) => s.local)
        if (local) {
          const targets = scavengeTargets({
            player,
            zone,
            dimension,
            cards: [...cards.values()],
          })
          for (const cardId of targets.filter(
            (id) => needs(id) && local.deck.includes(id)
          ))
            candidates.push({
              action: { type: 'scavenge', cardId },
              scores: { dimensionCompletion: 1 / missing.length },
            })
          if (canStartEvent && eventRisk <= 0.5)
            candidates.push({
              action: { type: 'startEvent' },
              scores: {
                dimensionCompletion: 1 / (1 + missing.length),
                peak: 0.5,
              },
            })
        }
        for (const { steps } of sources)
          for (const { action, cost } of steps)
            candidates.push({
              action,
              scores: {
                dimensionCompletion: 1 / ((1 + missing.length) * (1 + cost)),
              },
            })
      }
    }
  }
  const seenGeneric = new Set<'takeTrialQuest' | 'trainWithMentor'>()
  const { questChoices } = party.questState(actor, cards, classes)
  for (const { actionPoints, gold, ...action } of questChoices) {
    if (
      actionPoints > party.turn.actionPoints ||
      action.type === 'abandonQuest'
    )
      continue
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
    candidates.push({ action, scores: { quests: progress / 3, gold: -gold } })
  }
  if (party.turn.actionPoints > 0) {
    for (const { action, cost } of movesTowardQuests(
      party.dimension.map,
      player,
      cards
    ))
      candidates.push({ action, scores: { quests: 1 / (3 + cost) } })
    const useful = (cardId: string) => {
      const card = cards.get(cardId)
      return (
        card?.type === 'equipment' &&
        !player.equipment[card.slot] &&
        (card.peakRequirement ?? 0) <= player.peak &&
        (!card.classRestriction.length ||
          player.playerClasses.some((c) =>
            card.classRestriction.includes(c.playerClass)
          ))
      )
    }
    for (const { cardId } of player.inventory)
      if (useful(cardId))
        candidates.push({
          action: { type: 'prepare', operation: 'equip', cardId },
          scores: { peak: 1 },
        })
    if (zone?.zoneActions.includes('visitMarket')) {
      for (const { slotIndex, offer } of party.describeMarket(actor, cards)
        ?.showcase ?? []) {
        if (!offer) continue
        const { cardId, price } = offer
        if (
          price <= player.gold &&
          useful(cardId) &&
          !player.inventory.some((i) => i.cardId === cardId)
        )
          candidates.push({
            action: {
              type: 'visitMarket',
              operations: [{ operation: 'buySingle', slotIndex }],
            },
            scores: { peak: 0.75, gold: -price },
          })
      }
    }
    for (const action of aiBuildOptions(
      player,
      cards,
      classes,
      party.config,
      value
    ))
      candidates.push({ action, scores: { peak: 1 } })
    const config = party.config
    if (
      zone?.zoneActions.includes('visitBlacksmith') ||
      player.brokenEquipment?.length
    ) {
      const services = party.describeBlacksmith(actor, cards)?.blacksmith
      for (const { target, repair, refineSteps } of services?.equipment ?? []) {
        const step = refineSteps[0]
        if (
          target.location === 'equipment' &&
          !repair &&
          step &&
          step.gold <= player.gold &&
          step.materials.every(
            (m) =>
              player.inventory
                .filter((i) => i.cardId === m.cardId)
                .reduce((n, i) => n + i.quantity, 0) >= m.quantity
          )
        )
          candidates.push({
            action: {
              type: 'visitBlacksmith',
              operations: [{ operation: 'refine', target }],
            },
            scores: { peak: 1, gold: -step.gold },
          })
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
    if (
      canStartEvent &&
      eventRisk <= 0.5 &&
      !candidates.some((c) => c.action.type === 'startEvent')
    )
      candidates.push({
        action: { type: 'startEvent' },
        scores: {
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
  return prioritize(
    candidates,
    party.config.aiPlayerPriorities,
    approaching ? bossRisk : eventRisk,
    rest
  )
}
