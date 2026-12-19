import {
  equipmentAbility,
  toExecutableAbility,
} from '@/domain/catalog/enterprise/ability-references'
import type {
  TBlacksmithEnchantment,
  TElement,
  TEquipmentCard,
  TEquipmentSlot,
} from '@/domain/catalog/enterprise/value-objects/card'

/**
 * Um encantamento aplicado (README 25.3; REQ-147): a definição é uma cópia da
 * carta de zona no momento do encantamento. `slotIndex` é o índice em
 * `card.enchantment.slots`; `null` é o encantamento extra do Ferreiro Arcano.
 */
export type TAppliedEnchantment = Readonly<{
  enchantment: TBlacksmithEnchantment
  zoneId: string
  slotIndex: number | null
}>

/** Estado de uma cópia de equipamento (README 5.1, 25; REQ-147, D-131). */
export type TEquipmentState = Readonly<{
  /** 0 a 10. */
  refinement: number
  /** Na ordem em que foram aplicados. */
  enchantments: readonly TAppliedEnchantment[]
  repairMarks: number
  broken: boolean
  /**
   * FEAT-41 (REQ-243): índice em `EquipmentCard.modifiers` do principal da cópia.
   * Ausente = `0` (D-198); o presenter sempre o preenche.
   */
  primaryModifierIndex?: number
  /** FEAT-41 (REQ-243): já realinhada com sucesso. Ausente = `false`. */
  realigned?: boolean
}>

/**
 * O que o jogador guarda do equipamento em uso. O `broken` mora em
 * `brokenEquipment` (D-137); o estado completo se monta com `wornStateOf`.
 */
export type TWornState = Omit<TEquipmentState, 'broken'>
export type TWornStates = Readonly<Partial<Record<TEquipmentSlot, TWornState>>>

export const DEFAULT_EQUIPMENT_STATE: TEquipmentState = {
  refinement: 0,
  enchantments: [],
  repairMarks: 0,
  broken: false,
}

export function isDefaultEquipmentState(
  state: TEquipmentState | TWornState | undefined
): boolean {
  return (
    state === undefined ||
    (state.refinement === 0 &&
      state.enchantments.length === 0 &&
      state.repairMarks === 0 &&
      (state.primaryModifierIndex ?? 0) === 0 &&
      !state.realigned &&
      !('broken' in state && state.broken))
  )
}

/** O estado como se guarda numa cópia: `undefined` quando é o padrão. */
export function compactEquipmentState(
  state: TEquipmentState | undefined
): TEquipmentState | undefined {
  return isDefaultEquipmentState(state) ? undefined : state
}

/** Estado completo do equipamento em uso no `slot`. */
export function wornStateOf(
  player: Readonly<{
    equipmentStates?: TWornStates
    brokenEquipment?: readonly TEquipmentSlot[]
  }>,
  slot: TEquipmentSlot
): TEquipmentState {
  const worn = player.equipmentStates?.[slot] ?? DEFAULT_EQUIPMENT_STATE
  return {
    refinement: worn.refinement,
    enchantments: worn.enchantments,
    repairMarks: worn.repairMarks,
    broken: player.brokenEquipment?.includes(slot) ?? false,
    ...realignFields(worn),
  }
}

/** Os campos da FEAT-41 só existem quando fogem do padrão (D-198). */
function realignFields(
  state: Pick<TEquipmentState, 'primaryModifierIndex' | 'realigned'>
) {
  return {
    ...((state.primaryModifierIndex ?? 0) !== 0 && {
      primaryModifierIndex: state.primaryModifierIndex,
    }),
    ...(state.realigned && { realigned: true }),
  }
}

type TWornHolder = Readonly<{
  equipmentStates?: TWornStates
  brokenEquipment?: readonly TEquipmentSlot[]
}>

/**
 * Grava o estado do equipamento que ocupa `slot` (ou o limpa, com `undefined`),
 * separando o `broken` em `brokenEquipment` (D-137). Os campos que ficam vazios
 * saem do jogador.
 */
export function withWornState<P extends TWornHolder>(
  player: P,
  slot: TEquipmentSlot,
  state: TEquipmentState | undefined
): P {
  const { equipmentStates, brokenEquipment, ...rest } = player
  const others = Object.fromEntries(
    Object.entries(equipmentStates ?? {}).filter(([key]) => key !== slot)
  ) as TWornStates
  const worn =
    state === undefined || isDefaultEquipmentState({ ...state, broken: false })
      ? others
      : {
          ...others,
          [slot]: {
            refinement: state.refinement,
            enchantments: state.enchantments,
            repairMarks: state.repairMarks,
            ...realignFields(state),
          },
        }
  const kept = (brokenEquipment ?? []).filter((entry) => entry !== slot)
  const broken = state?.broken ? [...kept, slot] : kept
  return {
    ...rest,
    ...(Object.keys(worn).length > 0 && { equipmentStates: worn }),
    ...((brokenEquipment !== undefined || broken.length > 0) && {
      brokenEquipment: broken,
    }),
  } as P
}

/** Uma cópia de equipamento no inventário ou no cofre, com o estado só se não for o padrão. */
export function copySlot(
  cardId: string,
  state: TEquipmentState | undefined
): Readonly<{ cardId: string; quantity: 1; equipmentState?: TEquipmentState }> {
  const kept = compactEquipmentState(state)
  return { cardId, quantity: 1, ...(kept && { equipmentState: kept }) }
}

/** Ligado: refino ≥ requisito do slot (o extra sempre) e equipamento não quebrado (README 25.3, 5.1). */
export function enchantmentActive(
  applied: TAppliedEnchantment,
  card: TEquipmentCard,
  state: TEquipmentState | TWornState
): boolean {
  if ('broken' in state && state.broken) return false
  if (applied.slotIndex === null) return true
  const slot = card.enchantment?.slots[applied.slotIndex]
  return slot !== undefined && state.refinement >= slot.minRefinement
}

export function activeEnchantments(
  card: TEquipmentCard,
  state: TEquipmentState | TWornState | undefined
): readonly TBlacksmithEnchantment[] {
  if (state === undefined) return []
  return state.enchantments
    .filter((applied) => enchantmentActive(applied, card, state))
    .map(({ enchantment }) => enchantment)
}

/** Bônus de efetividade por elemento dos encantamentos de elemento ligados (README 16.1, 25.3). */
export function elementBonusesOf(
  cards: readonly TEquipmentCard[],
  states: TWornStates | undefined
): Partial<Record<TElement, number>> {
  const bonuses: Partial<Record<TElement, number>> = {}
  for (const card of cards) {
    for (const enchantment of activeEnchantments(card, states?.[card.slot])) {
      if (enchantment.kind === 'element') {
        bonuses[enchantment.element] =
          (bonuses[enchantment.element] ?? 0) + enchantment.bonusPercent
      }
    }
  }
  return bonuses
}

/**
 * A carta como o jogador a tem em uso (REQ-148, REQ-244): o modificador
 * principal da cópia (`primaryModifierIndex`, D-199) ganha
 * `refinement × refineBonusPercent`% do |valor base|, com decimais (só o fim
 * do pipeline de 7.4 arredonda; base negativa tem a penalidade reduzida), e os encantamentos de efeito ligados somam seus
 * efeitos e habilidades. Sem nada a aplicar, devolve a própria carta.
 */
export function applyEquipmentState(
  card: TEquipmentCard,
  state: TEquipmentState | TWornState | undefined,
  refineBonusPercent: number
): TEquipmentCard {
  if (state === undefined) return card
  const active = activeEnchantments(card, state)
  const enchantments = active.filter((entry) => entry.kind === 'effect')
  const abilities = active.flatMap((entry) => {
    if (entry.kind === 'effect') return entry.abilities ?? []
    if (entry.kind !== 'ability') return []
    const ability = equipmentAbility(card, entry.abilityId)
    return ability ? [toExecutableAbility(ability)] : []
  })
  const refined = state.refinement > 0 && card.modifiers.length > 0
  // D-199: índice fora da carta (editada depois) cai para o 1º.
  const wanted = state.primaryModifierIndex ?? 0
  const primary = wanted >= 0 && wanted < card.modifiers.length ? wanted : 0
  if (!refined && enchantments.length === 0 && abilities.length === 0)
    return card
  return {
    ...card,
    modifiers: refined
      ? card.modifiers.map((entry, i) =>
          i === primary
            ? {
                ...entry,
                value:
                  entry.value +
                  (Math.abs(entry.value) *
                    state.refinement *
                    refineBonusPercent) /
                    100,
              }
            : entry
        )
      : card.modifiers,
    effects: [
      ...card.effects,
      ...enchantments.flatMap(({ effects }) => effects),
    ],
    abilities: [...card.abilities, ...abilities],
  }
}
