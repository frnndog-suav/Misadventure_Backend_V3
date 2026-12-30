import type {
  TCard,
  TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TEffect,
  TZoneEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'

import type { TPlayerState } from '../entities/party-member'
import { zoneMatches } from '../passive-effects'
import {
  passiveActivationsOf,
  passiveSourcesOf,
} from '../passive-effects/sources'
import type { TStatusSource } from '../specializations'

export type TZoneMoment = 'move' | 'recover'

export type TZoneMomentEffect = Readonly<{
  source: TStatusSource
  effectIndex: number
  effect: TEffect | TZoneEffect
}>

/** O que a zona faz em quem termina um Movimentar nela (REQ-385). */
function entryEffects(
  owner: TPlayerState,
  zone: TZoneCard,
  cards: ReadonlyMap<string, TCard>
): TZoneMomentEffect[] {
  const unharmed = passiveActivationsOf(owner, cards).some(
    ({ kind }) => kind === 'ignoreZoneEntryHarm'
  )
  return zone.effects.flatMap((effect, effectIndex) =>
    effect.trigger?.kind === 'onEnterThisZone' &&
    effect.cost.length === 0 &&
    !(unharmed && effect.polarity === 'negative')
      ? [{ source: zone.id, effectIndex, effect }]
      : []
  )
}

/** Os efeitos que a ação dispara, na ordem: os da zona e os do jogador (D-265). */
export function zoneMomentEffects(
  owner: TPlayerState,
  moment: TZoneMoment,
  zone: TZoneCard,
  cards: ReadonlyMap<string, TCard>
): TZoneMomentEffect[] {
  const own = passiveSourcesOf(owner, cards).sources.flatMap((origin) =>
    origin.effects.flatMap((effect, effectIndex) => {
      const { trigger, cost, duration } = effect
      const fires =
        trigger?.kind === 'onZoneActionUsed'
          ? trigger.action === moment && trigger.times === 1
          : trigger?.kind === 'onEnterZoneFilter' &&
            moment === 'move' &&
            duration.kind !== 'whileInThisZone' &&
            zoneMatches(trigger, zone)
      if (!fires || cost.length) return []
      const source = 'source' in origin ? origin.source : origin.id
      return [{ source, effectIndex, effect }]
    })
  )
  return [
    ...(moment === 'move' ? entryEffects(owner, zone, cards) : []),
    ...own,
  ]
}
