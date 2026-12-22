import type {
  TCard,
  TQuestLocation,
} from '@/domain/catalog/enterprise/value-objects/card'
import { moveRoutes } from '../connected-zones'
import type { TPlayerState } from '../entities/party-member'
import type { TPartyMap } from '../map-assembly'
import type { TPartyAction } from '../party-action'

type Step = { action: Extract<TPartyAction, { type: 'move' }>; cost: number }

export function movesTowardQuests(
  map: TPartyMap,
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>
): Step[] {
  const locations = (player.openZoneQuests ?? []).flatMap((quest) => {
    const card = cards.get(quest.questCardId)
    const stage = card?.type === 'zoneQuest' && card.stages[quest.stageIndex]
    return stage && quest.status !== 'inProgress' ? [stage.location] : []
  })
  return movesTowardLocations(map, player, cards, locations)
}

export function movesTowardLocations(
  map: TPartyMap,
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>,
  locations: readonly TQuestLocation[]
): Step[] {
  if (!locations.length) return []

  function matches(zoneId: string, location: TQuestLocation) {
    const zone = cards.get(zoneId)
    if (zone?.type !== 'zone') return false
    return location.type === 'zoneTitle'
      ? zone.title === location.title
      : zone.zoneType === location.zoneType
  }

  const goals = map.zones
    .map(({ zoneId }) => zoneId)
    .filter((zoneId) =>
      locations.some(
        (location) =>
          !matches(player.zoneId, location) && matches(zoneId, location)
      )
    )
  const withMount = player.mount != null
  const routes = moveRoutes(map, player.zoneId, withMount)
  const distances = new Map(goals.map((zoneId) => [zoneId, 0]))
  const queue = [...goals]
  for (
    let index = 0;
    index < queue.length && !distances.has(player.zoneId);
    index++
  ) {
    const zoneId = queue[index]
    const distance = distances.get(zoneId)!
    for (const route of moveRoutes(map, zoneId, withMount)) {
      if (distances.has(route.zoneId)) continue
      distances.set(route.zoneId, distance + 1)
      queue.push(route.zoneId)
    }
  }

  const remaining = distances.get(player.zoneId)
  if (remaining === undefined) return []
  return routes
    .filter(({ zoneId }) => distances.get(zoneId) === remaining - 1)
    .map(({ zoneId }) => ({
      action: { type: 'move', zoneId },
      cost: remaining,
    }))
}
