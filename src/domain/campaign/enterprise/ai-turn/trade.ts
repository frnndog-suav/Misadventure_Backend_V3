import type {
  TCard,
  TClassDefinition,
  TDimensionCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import { activatableEffects } from '../activatable-effects'
import { describeBlacksmith } from '../blacksmith'
import type { Party } from '../entities/party'
import {
  maxHealthOf,
  type PartyMember,
  type TPlayerState,
} from '../entities/party-member'
import { sellValue } from '../market-trade'
import {
  missingCompletionItems,
  simulateTrade,
  tradeAssets,
  zoneAllowsTrade,
  type TTradeItem,
  type TTradeOffer,
} from '../trade'
import { aiBuildOptions, buildRequirements } from './build'
import { cardValues } from './information'

type Requirement = NonNullable<TDimensionCard['completion']>['requirement']
const empty = { gold: 0, items: [] }

function completesRequirement(
  player: TPlayerState,
  requirement: Requirement
): boolean {
  return (
    requirement.length > 0 &&
    missingCompletionItems(player, requirement).length === 0
  )
}

function healingOptions(
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>
): number {
  if (player.health >= maxHealthOf(player)) return 0
  const withMountSupplies = player.mount
    ? { ...player, inventory: [...player.inventory, ...player.mount.inventory] }
    : player
  return activatableEffects(withMountSupplies, [...cards.values()]).filter(
    ({ cardId, effectIndex }) => {
      const card = cards.get(cardId)
      return (
        (card?.type === 'item' ||
          card?.type === 'equipment' ||
          card?.type === 'mount') &&
        card.effects[effectIndex]?.activation.some(
          ({ kind }) => kind === 'heal'
        )
      )
    }
  ).length
}

export function tradeAssessment(
  party: Party,
  initiator: PartyMember,
  invitee: PartyMember,
  offer: TTradeOffer,
  cards: ReadonlyMap<string, TCard>,
  dimension: TDimensionCard | null,
  classes: readonly TClassDefinition[]
) {
  const result = simulateTrade(
    { memberId: initiator.id.toString(), player: initiator.player },
    { memberId: invitee.id.toString(), player: invitee.player },
    offer,
    party.config,
    cards
  )
  if (result.isLeft()) return null

  const requirement = dimension?.completion?.requirement ?? []
  const after = result.value
  const completion =
    !completesRequirement(initiator.player, requirement) &&
    !completesRequirement(invitee.player, requirement) &&
    (completesRequirement(after.initiator, requirement) ||
      completesRequirement(after.invitee, requirement))

  function score(before: TPlayerState, next: TPlayerState) {
    if (healingOptions(next, cards) < healingOptions(before, cards)) return null
    const zone = cards.get(before.zoneId)
    if (
      zone?.type === 'zone' &&
      before.brokenEquipment?.length &&
      next.gold < before.gold
    ) {
      const repairs =
        describeBlacksmith({
          config: party.config,
          player: before,
          zone,
          cards,
        })?.blacksmith?.equipment ?? []
      if (
        repairs.some(
          ({ target, repair }) =>
            target.location === 'equipment' &&
            repair &&
            repair.gold <= before.gold &&
            repair.gold > next.gold
        )
      )
        return null
    }
    return {
      quests:
        Number(party.mentorTrainingAvailable(next, cards, classes)) -
        Number(party.mentorTrainingAvailable(before, cards, classes)),
      peak:
        aiBuildOptions(next, cards, classes, party.config).length -
        aiBuildOptions(before, cards, classes, party.config).length,
      gold: next.gold - before.gold,
    }
  }

  return {
    completion,
    initiator: score(initiator.player, after.initiator),
    invitee: score(invitee.player, after.invitee),
  }
}

type Score = NonNullable<
  NonNullable<ReturnType<typeof tradeAssessment>>['initiator']
>

function priorities(party: Party) {
  return party.config.aiPlayerPriorities.filter(
    (priority) =>
      priority === 'quests' || priority === 'peak' || priority === 'gold'
  )
}

function compare(party: Party, first: Score, second: Score): number {
  for (const priority of priorities(party)) {
    const difference = first[priority] - second[priority]
    if (difference) return difference
  }
  return 0
}

const noGain = { quests: 0, peak: 0, gold: 0 }

export function aiAcceptsTrade(
  party: Party,
  initiator: PartyMember,
  invitee: PartyMember,
  offer: TTradeOffer,
  cards: ReadonlyMap<string, TCard>,
  dimension: TDimensionCard | null,
  classes: readonly TClassDefinition[]
): boolean {
  const result = tradeAssessment(
    party,
    initiator,
    invitee,
    offer,
    cards,
    dimension,
    classes
  )
  return Boolean(
    result?.invitee &&
    (result.completion || compare(party, result.invitee, noGain) > 0)
  )
}

function completionOffer(
  receiver: TPlayerState,
  sender: TPlayerState,
  requirement: Requirement
) {
  const items = missingCompletionItems(receiver, requirement)
  if (
    !items.length ||
    items.some(
      ({ cardId, copies }) =>
        !sender.completionItems.some(
          ({ cardId: owned, quantity }) =>
            owned === cardId && quantity >= copies
        )
    )
  )
    return null
  return items.sort(byCardId)
}

function byCardId(first: TTradeItem, second: TTradeItem): number {
  return first.cardId < second.cardId
    ? -1
    : first.cardId > second.cardId
      ? 1
      : 0
}

export function aiTradeProposal(
  party: Party,
  actor: PartyMember,
  cards: ReadonlyMap<string, TCard>,
  dimension: TDimensionCard | null,
  classes: readonly TClassDefinition[]
) {
  const targets = party.tradeTargets(actor.id, (zoneId) =>
    zoneAllowsTrade(cards.get(zoneId))
  )
  const requirement = dimension?.completion?.requirement ?? []
  const stock = [...tradeAssets(actor.player, cards).items].sort(byCardId)
  let best:
    | { invitee: PartyMember; offer: TTradeOffer; score: Score; need: number }
    | undefined
  for (const invitee of targets) {
    const needed = completionOffer(actor.player, invitee.player, requirement)
    const theirs = completionOffer(invitee.player, actor.player, requirement)
    const options: TTradeOffer[] = []
    if (needed) {
      if (actor.player.gold > 0)
        options.push({
          offered: { gold: 1, items: [] },
          requested: { gold: 0, items: needed },
        })
      options.push({ offered: empty, requested: { gold: 0, items: needed } })
    }
    if (theirs)
      options.push({ offered: { gold: 0, items: theirs }, requested: empty })
    for (const item of stock) {
      const card = cards.get(item.cardId)
      const value =
        card &&
        sellValue(
          party.config,
          card,
          'equipmentState' in item ? item.equipmentState : undefined
        )
      if (
        value &&
        value.price > 0 &&
        value.lotSize <= item.copies &&
        item.space !== 'completionItems'
      )
        options.push({
          offered: { gold: 0, items: [{ ...item, copies: value.lotSize }] },
          requested: { gold: value.price, items: [] },
        })
    }
    for (const item of [...tradeAssets(invitee.player, cards).items].sort(
      byCardId
    )) {
      if (item.space !== 'tcgFolder' && item.space !== 'mountTcgFolder')
        continue
      const card = cards.get(item.cardId)
      const price = card && sellValue(party.config, card)?.price
      if (price && actor.player.gold >= price)
        options.push({
          offered: { gold: price, items: [] },
          requested: { gold: 0, items: [{ ...item, copies: 1 }] },
        })
    }
    const requirements = buildRequirements(
      invitee.player,
      classes,
      party.config
    )
    const owned = [
      ...invitee.player.build,
      ...invitee.player.tcgFolder,
      ...(invitee.player.mount?.tcgFolder ?? []),
    ]
    const value = cardValues(
      invitee.player,
      cards,
      party.members.filter((m) => m !== invitee).map((m) => m.player),
      'missingPayment'
    )
    for (const offer of options) {
      const result = tradeAssessment(
        party,
        actor,
        invitee,
        offer,
        cards,
        dimension,
        classes
      )
      if (!result?.initiator) continue
      if (result.completion) return { invitee, offer }
      const gain = compare(party, result.initiator, best?.score ?? noGain)
      if (gain < 0 || (!best && !gain)) continue
      const item = offer.offered.items[0]
      const card = item && cards.get(item.cardId)
      const missing =
        card?.type === 'attribute' &&
        card.attributes.some((key) => {
          const count = owned.reduce((sum, row) => {
            const other = cards.get(row.cardId)
            return other?.type === 'attribute' && other.attributes.includes(key)
              ? sum + row.copies
              : sum
          }, 0)
          return requirements.some((r) => (r.get(key) ?? 0) > count)
        })
      const need = Number(!!missing) + (item ? value(item.cardId) : 0)
      if (gain > 0 || need > (best?.need ?? 0))
        best = { invitee, offer, score: result.initiator, need }
    }
  }
  return best
}
