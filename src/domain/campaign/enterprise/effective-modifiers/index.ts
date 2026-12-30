import {
  EQUIPMENT_SLOTS,
  MODIFIERS,
  type TCard,
  type TEquipmentCard,
  type TEquipmentSlot,
  type TExecutableAbility,
  type TModifier,
  type TMountCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TEffect } from '@/domain/catalog/enterprise/value-objects/effect'
import {
  passiveApplies,
  strongestAuras,
  type TAttackTarget,
  type TCombatAura,
  type TPassiveContext,
  type TPassiveZone,
  type TUsedAbility,
} from '@/domain/campaign/enterprise/passive-effects'
import { activeSpecializations } from '@/domain/campaign/enterprise/specializations'

import { applyEquipmentState, type TWornStates } from '../equipment-state'
import { maxHealthOf, type TPlayerState } from '../entities/party-member'
import type { TPlayerStatus } from '../player-status'

export type TEffectiveModifiersInput = Readonly<{
  /** Valor base (classe ou padrões; REQ-34, D-76). */
  modifiers: Readonly<Record<TModifier, number>>
  hand?: readonly string[]
  /** Para a condição do inventário (REQ-365). */
  inventory?: TPlayerState['inventory']
  cards?: ReadonlyMap<string, TCard>
  peak: number
  /** Com `baseHealth`, para as condições de vida (REQ-349). */
  health?: number
  baseHealth?: number
  /** Cartas dos equipamentos em uso (o agregado não conhece o catálogo, D-76). */
  equipment: readonly TEquipmentCard[]
  /** Para a condição de slot vazio (REQ-366): inclui o equipamento quebrado. */
  slots?: TPlayerState['equipment']
  /** Para a condição de zona (REQ-380): sem ela, a carta de `zoneId` em `cards`. */
  zone?: TPassiveZone
  zoneId?: string
  /** Carta da montaria em uso (REQ-157): vale como equipamento em uso, sem requisito de Pico. */
  mountCard?: TMountCard | null
  /** Com a trava cumprida, valem como equipamento em uso (REQ-344). */
  specializations?: TPlayerState['specializations']
  /** Auras dos participantes do combate, a do próprio jogador primeiro (REQ-348). */
  auras?: readonly TCombatAura[]
  statuses?: readonly TPlayerStatus[]
  /** Estado dos equipamentos em uso (REQ-148); o que falta é o estado padrão. */
  equipmentStates?: TWornStates
  /** `refineBonusPercent` do laboratório (README 25.2). */
  refineBonusPercent?: number
  /** Só ao atacar (REQ-354). */
  target?: TAttackTarget
  /** Só ao usar uma habilidade (REQ-371). */
  ability?: TUsedAbility
  abilityOwner?: Pick<
    TPlayerState,
    'playerClasses' | 'specializations' | 'brokenEquipment'
  >
  combat?: Readonly<{
    power?: number
    exhaustionPenaltyPercent: number
    projectileAccuracyBonusPercent?: number
  }>
}>

/** Um equipamento em uso funciona se não tem requisito ou o Pico o cumpre (7.3 item 8). */
export function equipmentWorks(card: TEquipmentCard, peak: number): boolean {
  return card.peakRequirement === null || peak >= card.peakRequirement
}

export function abilitySourceWorks(
  card: TEquipmentCard,
  slot: TEquipmentSlot,
  player: Pick<TPlayerState, 'peak' | 'brokenEquipment' | 'statuses'>
): boolean {
  return (
    equipmentWorks(card, player.peak) &&
    !player.brokenEquipment?.includes(slot) &&
    !player.statuses.some(({ activation }) =>
      activation.some(
        (effect) =>
          effect.kind === 'nullifyAbilities' &&
          (!effect.slots.length || effect.slots.includes(slot)) &&
          (!effect.tags.length ||
            effect.tags.some((tag) => card.tags.includes(tag)))
      )
    )
  )
}

/**
 * As habilidades da montaria funcionam salvo anulação geral (sem slots nem
 * tags), já que a montaria não tem slot nem tags (REQ-157).
 */
export function mountAbilitiesWork(
  statuses: TPlayerState['statuses']
): boolean {
  return !statuses.some(({ activation }) =>
    activation.some(
      (effect) =>
        effect.kind === 'nullifyAbilities' &&
        !effect.slots.length &&
        !effect.tags.length
    )
  )
}

/**
 * Usar a habilidade (REQ-263): as duas restrições vazias = livre; senão a
 * classe ou a especialização listada precisa estar ativa (trava cumprida).
 */
export function abilityMatchesOwner(
  ability: TExecutableAbility,
  owner: Pick<TPlayerState, 'playerClasses' | 'specializations'>,
  inCombat: boolean
) {
  const specializationRestriction = ability.specializationRestriction ?? []
  return (
    (ability.timing === 'both' ||
      ability.timing === (inCombat ? 'combat' : 'outsideCombat')) &&
    ((ability.classRestriction.length === 0 &&
      specializationRestriction.length === 0) ||
      owner.playerClasses.some(
        ({ playerClass, deckLockMet }) =>
          deckLockMet && ability.classRestriction.includes(playerClass)
      ) ||
      (owner.specializations ?? []).some(
        ({ playerClass, specializationId, deckLockMet }) =>
          deckLockMet &&
          specializationRestriction.some(
            (ref) =>
              ref.classId === playerClass &&
              ref.specializationId === specializationId
          )
      ))
  )
}

/** CONTRATO FEAT-34: uma parcela da composição, na ordem de README 7.4. */
export type TModifierComponent = Readonly<{
  label: string
  operation: 'add' | 'multiply'
  amount: number
}>

export type TModifierBreakdownInput = TEffectiveModifiersInput &
  Readonly<{
    /** D-166 (b): a base vem da classe (REQ-34) ou dos valores padrão. */
    hasPlayerClass: boolean
    /** D-166 (d): nome da carta de origem do status; sem nome, o id. */
    statusSourceName?: (sourceCardId: string) => string | undefined
  }>

type TSource = Readonly<{
  label: () => string
  cents: Record<TModifier, number>
}>

function zeros(): Record<TModifier, number> {
  return {
    attack: 0,
    defense: 0,
    accuracy: 0,
    evasion: 0,
    celerity: 0,
    piercing: 0,
    reflection: 0,
  }
}

function isPassiveModifierEffect(effect: TEffect, context: TPassiveContext) {
  return (
    passiveApplies(effect, context) &&
    effect.activation.every(
      ({ kind }) =>
        kind === 'modifierFlat' ||
        kind === 'modifierPercent' ||
        kind === 'combatAuraFlat' ||
        kind === 'refinedEquipmentBonus' ||
        kind === 'abilityVigorCostModifier' ||
        kind === 'channelChargeModifier'
    )
  )
}

function specializationName(
  specializations: TPlayerState['specializations'],
  source: TPlayerStatus['sourceSpecialization']
): string {
  return (
    specializations?.find(
      ({ playerClass, specializationId }) =>
        playerClass === source?.classId &&
        specializationId === source.specializationId
    )?.name ??
    source?.specializationId ??
    ''
  )
}

/**
 * Pipeline de README 7.4 (REQ-71, REQ-102) separado por origem (D-166 c):
 * o valor final e a composição saem das mesmas parcelas. Sem `statusLabel`,
 * só acumula (caminho quente do combate e da simulação).
 */
function compose(
  {
    hand,
    inventory,
    cards,
    peak,
    health,
    baseHealth,
    equipment,
    slots,
    zone,
    zoneId,
    mountCard = null,
    equipmentStates,
    refineBonusPercent = 0,
    specializations,
    auras = [],
    statuses = [],
    target,
    ability,
    abilityOwner,
    combat,
  }: TEffectiveModifiersInput,
  statusLabel?: (sourceCardId: string) => string
) {
  const fixed = zeros()
  const percent = zeros()
  const sources: TSource[] | null = statusLabel ? [] : null
  let current: Record<TModifier, number> | null = null
  const open = (label: () => string) => {
    if (!sources) return
    current = zeros()
    sources.push({ label, cents: current })
  }
  const addFixed = (modifier: TModifier, cents: number) => {
    fixed[modifier] += cents
    if (current) current[modifier] += cents
  }
  const addActivations = (activations: TEffect['activation']) => {
    for (const activation of activations) {
      if (activation.kind === 'modifierFlat') {
        for (const change of activation.changes)
          addFixed(change.modifier, change.amount * 100)
      }
      if (activation.kind === 'modifierPercent') {
        for (const change of activation.changes)
          percent[change.modifier] += change.percent
      }
      if (activation.kind === 'refinedEquipmentBonus') {
        // Construtor (REQ-391): conta o que funciona e tem refino.
        const { slots: counted, amount, max, modifier } = activation
        const refined = working.filter(
          ({ slot }) =>
            counted.includes(slot) &&
            (equipmentStates?.[slot]?.refinement ?? 0) >= 1
        ).length
        addFixed(modifier, Math.min(max, refined * amount) * 100)
      }
    }
  }

  const standing = equipment.filter(
    (card) =>
      equipmentWorks(card, peak) &&
      !abilityOwner?.brokenEquipment?.includes(card.slot)
  )
  const working = standing.map((card) =>
    applyEquipmentState(card, equipmentStates?.[card.slot], refineBonusPercent)
  )
  const zoneCard = zoneId === undefined ? undefined : cards?.get(zoneId)
  const context: TPassiveContext = {
    hand,
    handCount: hand?.length,
    inventory,
    cards,
    health,
    maxHealth:
      baseHealth === undefined
        ? undefined
        : maxHealthOf({ baseHealth, peak, specializations }),
    equipment: working,
    slots,
    zone: zone ?? (zoneCard?.type === 'zone' ? zoneCard : undefined),
    target,
    ability,
  }
  const bySlot = sources
    ? [...working].sort(
        (a, b) =>
          EQUIPMENT_SLOTS.indexOf(a.slot) - EQUIPMENT_SLOTS.indexOf(b.slot)
      )
    : working
  for (const card of bySlot) {
    open(() => card.name)
    for (const entry of card.modifiers)
      addFixed(entry.modifier, Math.round(entry.value * 100))
    for (const effect of card.effects)
      if (isPassiveModifierEffect(effect, context))
        addActivations(effect.activation)
  }
  if (mountCard) {
    open(() => mountCard.name)
    for (const effect of mountCard.effects)
      // Na montaria, `whileAttributeInHand` não é executada.
      if (isPassiveModifierEffect(effect, { ...context, hand: undefined }))
        addActivations(effect.activation)
  }

  if (abilityOwner) {
    const abilityCards = [
      ...working.filter((card) =>
        abilitySourceWorks(card, card.slot, {
          peak,
          statuses,
          ...abilityOwner,
        })
      ),
      ...(mountCard && mountAbilitiesWork(statuses) ? [mountCard] : []),
    ]
    for (const card of abilityCards) {
      for (const ability of card.abilities) {
        if (
          ability.id === undefined ||
          ability.form !== 'passive' ||
          !abilityMatchesOwner(ability, abilityOwner, Boolean(combat))
        )
          continue
        open(() => ability.name)
        for (const effect of ability.effects)
          if (effect.trigger === null && !effect.cost.length)
            addActivations(effect.activation)
      }
    }
  }

  for (const { name, effects } of activeSpecializations(specializations)) {
    open(() => name)
    for (const effect of effects)
      if (isPassiveModifierEffect(effect, context))
        addActivations(effect.activation)
  }

  for (const [modifier, { name, amount }] of strongestAuras(auras)) {
    open(() => name)
    addFixed(modifier, amount * 100)
  }

  const disabledIds = new Set(
    equipment.filter((card) => !standing.includes(card)).map(({ id }) => id)
  )
  for (const status of statuses) {
    const { sourceCardId, sourceSpecialization } = status
    if (sourceCardId !== null && disabledIds.has(sourceCardId)) continue
    open(() =>
      sourceCardId === null
        ? specializationName(specializations, sourceSpecialization)
        : (statusLabel?.(sourceCardId) ?? sourceCardId)
    )
    addActivations(status.activation)
  }

  if (combat?.power) {
    // Poder do golpe: só existe na resolução do ataque, nunca no PlayerState.
    open(() => 'Poder')
    addFixed('attack', combat.power * 100)
  }
  for (const modifier of MODIFIERS)
    percent[modifier] -= combat?.exhaustionPenaltyPercent ?? 0
  percent.accuracy += combat?.projectileAccuracyBonusPercent ?? 0
  return { fixed, percent, sources: sources ?? [] }
}

/**
 * Pipeline de README 7.4 (REQ-71, REQ-102): soma fixa, Pico, fator percentual
 * acumulado e piso zero, com arredondamento para baixo só no fim.
 */
export function effectiveModifiers(
  input: TEffectiveModifiersInput,
  boost?: { bonusPercent: number; count: number }
): Record<TModifier, number> {
  const { fixed, percent } = compose(input)
  const result = {} as Record<TModifier, number>
  for (const modifier of MODIFIERS) {
    // Divisão única evita perder um inteiro por arredondamento intermediário;
    // o fixo vai em centésimos para o refino (decimais) não depender de ponto flutuante.
    const numerator =
      (input.modifiers[modifier] * 100 + fixed[modifier]) *
      (100 + input.peak) *
      Math.max(0, 100 + percent[modifier])
    result[modifier] = Math.floor(Math.max(0, numerator) / 1_000_000)
    if (modifier === 'attack' && boost) {
      const boosted =
        (input.modifiers.attack * 100 + fixed.attack) *
        (100 + input.peak) *
        Math.max(0, 100 + percent.attack + boost.bonusPercent)
      result.attack = Math.max(
        result.attack + boost.count,
        Math.floor(boosted / 1_000_000)
      )
    }
  }
  return result
}

/**
 * REQ-204, REQ-205: as parcelas que levam a `effectiveModifiers`, com os
 * rótulos do CONTRATO (FEAT-34). Parcelas 0 e ×1 omitidas, exceto a base.
 */
export function modifierBreakdown({
  hasPlayerClass,
  statusSourceName,
  ...input
}: TModifierBreakdownInput): Record<TModifier, TModifierComponent[]> {
  // O Poder do golpe só existe na resolução do ataque, não no PlayerState
  // (fora dos rótulos do CONTRATO FEAT-34).
  const combat = input.combat && { ...input.combat, power: undefined }
  const { percent, sources } = compose(
    { ...input, combat },
    (id) => statusSourceName?.(id) ?? id
  )
  const result = {} as Record<TModifier, TModifierComponent[]>
  for (const modifier of MODIFIERS) {
    const components: TModifierComponent[] = [
      {
        label: hasPlayerClass ? 'Base da classe' : 'Valor padrão',
        operation: 'add',
        amount: input.modifiers[modifier],
      },
    ]
    for (const source of sources) {
      const cents = source.cents[modifier]
      if (cents !== 0)
        components.push({
          label: source.label(),
          operation: 'add',
          amount: Math.round(cents) / 100,
        })
    }
    if (input.peak !== 0)
      components.push({
        label: 'Pico',
        operation: 'multiply',
        amount: (100 + input.peak) / 100,
      })
    const factor = Math.max(0, 100 + percent[modifier])
    if (factor !== 100)
      components.push({
        label: 'Percentuais',
        operation: 'multiply',
        amount: factor / 100,
      })
    result[modifier] = components
  }
  return result
}
