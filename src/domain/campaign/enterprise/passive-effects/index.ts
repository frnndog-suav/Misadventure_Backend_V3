import type { TPlayerState } from '@/domain/campaign/enterprise/entities/party-member'
import type { TInventorySlot } from '@/domain/campaign/enterprise/inventory'
import type {
  TAbilityForm,
  TCard,
  TElement,
  TEnemyType,
  TEquipmentCard,
  TEquipmentSlot,
  TModifier,
  TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TComparison,
  TEffect,
  TTrigger,
} from '@/domain/catalog/enterprise/value-objects/effect'

/** O alvo de um ataque, visto pelas condições do passivo (REQ-354, 363, 364). */
export type TAttackTarget = Readonly<{
  enemyTypes: readonly TEnemyType[]
  /** Antes do golpe. */
  health: number
  maxHealth: number
  /** O atacante ainda não atacou e o alvo ainda não agiu neste combate. */
  firstStrike: boolean
}>

/** A habilidade em uso, vista pelas condições do passivo (REQ-371). */
export type TUsedAbility = Readonly<{
  /** A forma e, na Canalizada, também a de liberação. */
  forms: readonly TAbilityForm[]
  /** O que ela tem ao resolver. */
  element: TElement | null
  /** Do equipamento dela; a montaria não tem. */
  tags: readonly string[]
}>

/** A zona em que o dono está (REQ-380). */
export type TPassiveZone = Pick<TZoneCard, 'zoneType' | 'location'>

/** O que as condições de um passivo olham; o que falta não satisfaz nenhuma. */
export type TPassiveContext = Readonly<{
  hand?: readonly string[]
  /** À parte de `hand`, que a montaria não lê (REQ-365). */
  handCount?: number
  /** Sem o inventário da montaria (REQ-365). */
  inventory?: readonly TInventorySlot[]
  cards?: ReadonlyMap<string, TCard>
  health?: number
  maxHealth?: number
  /** Só os equipamentos em uso que funcionam. */
  equipment: readonly Pick<TEquipmentCard, 'slot' | 'tags'>[]
  /** O que está em cada slot, funcionando ou não (REQ-366). */
  slots?: TPlayerState['equipment']
  zone?: TPassiveZone
  /** Ausente fora de um ataque. */
  target?: TAttackTarget
  /** Ausente fora do uso de uma habilidade. */
  ability?: TUsedAbility
}>

function compares(left: number, op: TComparison, right: number): boolean {
  switch (op) {
    case 'eq':
      return left === right
    case 'lt':
      return left < right
    case 'lte':
      return left <= right
    case 'gt':
      return left > right
    case 'gte':
      return left >= right
    default: {
      const _exhaustive: never = op
      return _exhaustive
    }
  }
}

/** Um equipamento no slot e com a etiqueta, sem diferenciar maiúsculas (D-251 e). */
export function wearsMatching(
  equipment: TPassiveContext['equipment'],
  slots: readonly TEquipmentSlot[],
  tags: readonly string[]
): boolean {
  return equipment.some(
    (card) =>
      (!slots.length || slots.includes(card.slot)) && sharesTag(card.tags, tags)
  )
}

/** Sem etiqueta pedida, qualquer uma serve. */
function sharesTag(owned: readonly string[], asked: readonly string[]) {
  const wanted = asked.map((tag) => tag.toLowerCase())
  return (
    !wanted.length || owned.some((tag) => wanted.includes(tag.toLowerCase()))
  )
}

/** O filtro de zona: lista vazia = qualquer (REQ-380). */
export function zoneMatches(
  {
    zoneTypes,
    excludeZoneTypes,
    locations,
    excludeLocations,
  }: Extract<TTrigger, { kind: 'onEnterZoneFilter' }>,
  { zoneType, location }: TPassiveZone
): boolean {
  const names = (list: readonly string[]) =>
    list.some((name) => name.toLowerCase() === location.toLowerCase())
  return (
    (!zoneTypes.length || zoneTypes.includes(zoneType)) &&
    !excludeZoneTypes.includes(zoneType) &&
    (!locations.length || names(locations)) &&
    !names(excludeLocations)
  )
}

/** A condição do passivo, reavaliada a cada consulta (D-251 a); sem gatilho, vale sempre. */
function conditionHolds(
  trigger: TEffect['trigger'],
  {
    handCount,
    inventory,
    health,
    maxHealth,
    equipment,
    slots,
    zone,
    target,
    ability,
  }: TPassiveContext
): boolean {
  if (trigger === null) return true
  if (trigger.kind === 'onEnterZoneFilter')
    return zone !== undefined && zoneMatches(trigger, zone)
  if (trigger.kind === 'whileHandCount')
    return (
      handCount !== undefined && compares(handCount, trigger.op, trigger.count)
    )
  if (trigger.kind === 'whileInventoryResourceCount')
    return (
      inventory !== undefined &&
      compares(
        trigger.distinct
          ? new Set(inventory.map(({ cardId }) => cardId)).size
          : inventory.reduce((sum, { quantity }) => sum + quantity, 0),
        trigger.op,
        trigger.count
      )
    )
  if (trigger.kind === 'whileHealthPercent')
    // Sem arredondar (REQ-349).
    return (
      health !== undefined &&
      maxHealth !== undefined &&
      compares(health * 100, trigger.op, maxHealth * trigger.percent)
    )
  if (trigger.kind === 'whileSlotEmpty')
    return (
      slots !== undefined && trigger.slots.every((slot) => slots[slot] === null)
    )
  if (trigger.kind === 'whileTargetEnemyType')
    return trigger.enemyTypes.some((type) => target?.enemyTypes.includes(type))
  if (trigger.kind === 'whileTargetHealthPercent')
    return (
      target !== undefined &&
      compares(
        target.health * 100,
        trigger.op,
        target.maxHealth * trigger.percent
      )
    )
  if (trigger.kind === 'whileFirstStrike') return target?.firstStrike ?? false
  if (trigger.kind === 'whileUsingAbility') {
    const { forms, elements, sourceTags, maxHealthPercent } = trigger
    return (
      ability !== undefined &&
      (!forms.length || ability.forms.some((form) => forms.includes(form))) &&
      (!elements.length ||
        (ability.element !== null && elements.includes(ability.element))) &&
      sharesTag(ability.tags, sourceTags) &&
      (maxHealthPercent === null ||
        (health !== undefined &&
          maxHealth !== undefined &&
          health * 100 <= maxHealth * maxHealthPercent))
    )
  }
  return (
    trigger.kind === 'whileEquipped' &&
    wearsMatching(equipment, trigger.slots, trigger.tags)
  )
}

/** O passivo só vale contra certos alvos, e por isso é avaliado a cada golpe. */
export function dependsOnTarget({
  trigger,
}: Readonly<{ trigger: TEffect['trigger'] }>): boolean {
  return (
    trigger?.kind === 'whileTargetEnemyType' ||
    trigger?.kind === 'whileTargetHealthPercent' ||
    trigger?.kind === 'whileFirstStrike'
  )
}

/** O passivo vale agora: sem custo, com a condição e a duração satisfeitas. */
export function passiveApplies(
  { trigger, cost, duration }: TEffect,
  context: TPassiveContext
): boolean {
  if (cost.length > 0 || !conditionHolds(trigger, context)) return false
  // Com outra duração, entrar na zona é um momento, não uma condição (REQ-381).
  if (trigger?.kind === 'onEnterZoneFilter')
    return duration.kind === 'whileInThisZone'
  if (duration.kind === 'whileSourceActive') return true
  if (duration.kind !== 'whileAttributeInHand') return false
  const { hand, cards } = context
  if (!hand || !cards) return false
  const held = hand.filter((id) => {
    const card = cards.get(id)
    return (
      card?.type === 'attribute' && card.attributes.includes(duration.attribute)
    )
  })
  return held.length >= duration.count
}

/** Bônus de combate que uma fonte dá ao dono e aos aliados (REQ-348). */
export type TCombatAura = Readonly<{
  name: string
  changes: Extract<
    TEffect['activation'][number],
    { kind: 'combatAuraFlat' }
  >['changes']
}>

export function combatAurasOf(
  sources: readonly Readonly<{ name: string; effects: readonly TEffect[] }>[],
  context: TPassiveContext,
  aura: 'combatAuraFlat' | 'enemyAuraFlat' = 'combatAuraFlat'
): TCombatAura[] {
  return sources.flatMap(({ name, effects }) =>
    effects.flatMap((effect) =>
      passiveApplies(effect, context)
        ? effect.activation.flatMap((entry) =>
            entry.kind === aura ? [{ name, changes: entry.changes }] : []
          )
        : []
    )
  )
}

/**
 * Entre auras vale o maior valor por modificador (D-251 c) ou, nos inimigos, a
 * maior redução (REQ-368); no empate, a primeira.
 */
export function strongestAuras(
  auras: readonly TCombatAura[],
  sign: 1 | -1 = 1
) {
  const best = new Map<TModifier, { name: string; amount: number }>()
  for (const { name, changes } of auras)
    for (const { modifier, amount } of changes) {
      const current = best.get(modifier)
      if (!current || amount * sign > current.amount * sign)
        best.set(modifier, { name, amount })
    }
  return best
}
