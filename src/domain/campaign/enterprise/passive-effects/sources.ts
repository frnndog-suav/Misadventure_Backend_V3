import {
  EQUIPMENT_SLOTS,
  type TCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TActivation } from '@/domain/catalog/enterprise/value-objects/effect'

import { equipmentWorks } from '../effective-modifiers'
import { maxHealthOf, type TPlayerState } from '../entities/party-member'
import { applyEquipmentState } from '../equipment-state'
import { mountCardOf } from '../mount'
import { activeSpecializations } from '../specializations'
import { passiveApplies, type TUsedAbility } from '.'

/**
 * Fontes de passivos do jogador (REQ-344): especializações ativas,
 * equipamentos em uso que funcionam e a montaria.
 */
export function passiveSourcesOf(
  owner: TPlayerState,
  cards: ReadonlyMap<string, TCard>
) {
  const equipment = EQUIPMENT_SLOTS.flatMap((slot) => {
    const id = owner.equipment[slot]
    const card = id ? cards.get(id) : undefined
    return card?.type === 'equipment' &&
      !owner.brokenEquipment?.includes(slot) &&
      equipmentWorks(card, owner.peak)
      ? // O bônus de refino só muda modificadores, que não são passivos.
        [applyEquipmentState(card, owner.equipmentStates?.[slot], 0)]
      : []
  })
  const mount = mountCardOf(owner, cards)
  const zone = cards.get(owner.zoneId)
  return {
    sources: [
      ...activeSpecializations(owner.specializations),
      ...equipment,
      ...(mount ? [mount] : []),
    ],
    context: {
      handCount: owner.hand.length,
      inventory: owner.inventory,
      health: owner.health,
      maxHealth: maxHealthOf(owner),
      equipment,
      slots: owner.equipment,
      zone: zone?.type === 'zone' ? zone : undefined,
    },
  }
}

/** O que os passivos dessas fontes fazem agora (D-255) ou nesta habilidade. */
export function passiveActivationsOf(
  owner: TPlayerState,
  cards: ReadonlyMap<string, TCard>,
  ability?: TUsedAbility
): TActivation[] {
  const { sources, context } = passiveSourcesOf(owner, cards)
  // A mão, o inventário e a zona só condicionam modificadores e auras (REQ-369).
  const { health, maxHealth, equipment, slots } = context
  return sources.flatMap(({ effects }) =>
    effects.flatMap((effect) =>
      passiveApplies(effect, { health, maxHealth, equipment, slots, ability })
        ? effect.activation
        : []
    )
  )
}
