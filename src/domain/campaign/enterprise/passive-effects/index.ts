import type {
  TCard,
  TEquipmentCard,
  TEquipmentSlot,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TComparison,
  TEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'

/** O que as condições de um passivo olham; o que falta não satisfaz nenhuma. */
export type TPassiveContext = Readonly<{
  hand?: readonly string[]
  cards?: ReadonlyMap<string, TCard>
  health?: number
  maxHealth?: number
  /** Só os equipamentos em uso que funcionam. */
  equipment: readonly Pick<TEquipmentCard, 'slot' | 'tags'>[]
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
  const wanted = tags.map((tag) => tag.toLowerCase())
  return equipment.some(
    (card) =>
      (!slots.length || slots.includes(card.slot)) &&
      (!wanted.length ||
        card.tags.some((tag) => wanted.includes(tag.toLowerCase())))
  )
}

/** A condição do passivo, reavaliada a cada consulta (D-251 a); sem gatilho, vale sempre. */
function conditionHolds(
  trigger: TEffect['trigger'],
  { health, maxHealth, equipment }: TPassiveContext
): boolean {
  if (trigger === null) return true
  if (trigger.kind === 'whileHealthPercent')
    // Sem arredondar (REQ-349).
    return (
      health !== undefined &&
      maxHealth !== undefined &&
      compares(health * 100, trigger.op, maxHealth * trigger.percent)
    )
  return (
    trigger.kind === 'whileEquipped' &&
    wearsMatching(equipment, trigger.slots, trigger.tags)
  )
}

/** O passivo vale agora: sem custo, com a condição e a duração satisfeitas. */
export function passiveApplies(
  { trigger, cost, duration }: TEffect,
  context: TPassiveContext
): boolean {
  if (cost.length > 0 || !conditionHolds(trigger, context)) return false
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
