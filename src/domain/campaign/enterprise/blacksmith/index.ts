import { equipmentAbility } from '@/domain/catalog/enterprise/ability-references'
import { satisfiesEquipmentRestriction } from '@/domain/catalog/enterprise/library-ability'
import { specializationPassives } from '@/domain/campaign/enterprise/specializations'
import { type Either, left, right } from '@/core/error/either'
import type { SeededRng } from '@/core/rng/seeded-rng'
import {
  EQUIPMENT_SLOTS,
  type TBlacksmithEnchantment,
  type TCard,
  type TEquipmentCard,
  type TItemCard,
  type TMaterialRequirement,
  type TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import type { TPaymentCostKind } from '@/domain/catalog/enterprise/value-objects/effect'

import type { TPlayerState } from '../entities/party-member'
import {
  copySlot,
  type TAppliedEnchantment,
  DEFAULT_EQUIPMENT_STATE,
  enchantmentActive,
  type TEquipmentState,
  withWornState,
  wornStateOf,
} from '../equipment-state'
import type { TInventorySlot } from '../inventory'
import type { TBlacksmithOperation, TEquipmentTarget } from '../party-action'
import { paymentRestrictionsOf } from '../payment-restrictions'

/**
 * Ir ao Ferreiro (README 12.2, 25; REQ-149, REQ-150, REQ-152; D-132, D-138).
 * Valores inteiros vindos da configuração; o lote é conferido inteiro sem
 * rolar, supondo sucesso das anteriores, e depois executado em ordem.
 */

type TCards = ReadonlyMap<string, TCard>
type TRng = Pick<SeededRng, 'nextInt'>

export type TBlacksmithOperationResult =
  | {
      operation: 'repair'
      target: TEquipmentTarget
      cardId: string
      gold: number
      repairMarks: number
      skipped: boolean
    }
  | {
      operation: 'refine'
      target: TEquipmentTarget
      cardId: string
      targetLevel: number
      gold: number
      roll: number | null
      d20Bonus: number
      threshold: number
      success: boolean
      broke: boolean
      skipped: boolean
    }
  | {
      operation: 'enchant'
      target: TEquipmentTarget
      cardId: string
      enchantmentId: string
      gold: number
      roll: number | null
      threshold: number
      success: boolean
      /** O substituído, com o `active` de antes da troca (CONTRATO v0.86). */
      replaced: (TAppliedEnchantment & { active: boolean }) | null
      skipped: boolean
    }
  | {
      operation: 'realign'
      target: TEquipmentTarget
      cardId: string
      modifierIndex: number
      gold: number
      roll: number | null
      threshold: number
      success: boolean
      skipped: boolean
    }
  | {
      operation: 'craft'
      recipeCardId: string
      equipmentId: string
      gold: number
      /** REQ-159: o espaço do `inventorySlotIndex`; ausente nos saves de antes da T-77 (D-152). */
      destination?: 'inventory' | 'mountInventory'
      inventorySlotIndex: number
      skipped: boolean
    }

/** Onde o lote roda: no ferreiro da zona ou na Oficina do Artífice (REQ-153). */
export type TBlacksmithSource = 'blacksmith' | 'workshop'

/** Resultado do Ir ao Ferreiro ou da Oficina aceitos (REQ-149, REQ-153). */
export type TBlacksmithVisitResult = Readonly<{
  source: TBlacksmithSource
  zoneId: string
  actionPointsSpent: number
  results: readonly TBlacksmithOperationResult[]
}>

export type TBlacksmithRefusalReason =
  | 'equipmentNotFound'
  | 'notBroken'
  | 'equipmentBroken'
  | 'notRefinable'
  | 'refinementMaterialsMissing'
  | 'refineLevelMax'
  | 'refineLevelTooHigh'
  | 'enchantNotAvailable'
  | 'realignNotAvailable'
  | 'notRealignable'
  | 'alreadyRealigned'
  | 'modifierIndexInvalid'
  | 'enchantmentNotOffered'
  | 'notEnchantable'
  | 'enchantSlotUnavailable'
  | 'replaceIndexRequired'
  | 'replaceIndexInvalid'
  | 'materialsMissing'
  | 'notEnoughGold'
  | 'notInInventory'
  | 'recipeMissing'
  | 'inventoryFull'

export type TBlacksmithRefusal = Readonly<{
  reason: TBlacksmithRefusalReason
  /** Índice da primeira operação recusada (a partir de 0). */
  operationIndex: number
  cardId?: string
}>

/** Custo do conserto (README 25.1): base + por nível × refino. */
export const repairGold = (
  config: TGameConfigValues,
  refinement: number
): number => config.repairBaseGold + config.repairGoldPerLevel * refinement

/** Conserto no local: na Oficina, com o desconto arredondado para cima (REQ-153). */
function serviceRepairGold(
  config: TGameConfigValues,
  refinement: number,
  source: TBlacksmithSource
): number {
  const cost = repairGold(config, refinement)
  if (source === 'blacksmith') return cost
  return Math.ceil((cost * (100 - config.artificerRepairDiscountPercent)) / 100)
}

/** Maior nível desejado de refino no local (REQ-153: teto da Oficina). */
const maxRefineLevel = (
  config: TGameConfigValues,
  maxLevel: number,
  source: TBlacksmithSource
) =>
  source === 'blacksmith'
    ? maxLevel
    : Math.min(maxLevel, config.artificerMaxRefineLevel)

/** Limiar do D20 pela faixa do nível desejado (README 25.2); 0 = sem rolagem. */
export function refineThreshold(
  config: TGameConfigValues,
  targetLevel: number
): number {
  if (targetLevel <= 3) return config.refineThreshold1to3
  if (targetLevel <= 6) return config.refineThreshold4to6
  if (targetLevel <= 9) return config.refineThreshold7to9
  return config.refineThreshold10
}

/** Artífice ativo (D-133): a classe com a trava cumprida. */
export const artificerActive = (player: Pick<TPlayerState, 'playerClasses'>) =>
  player.playerClasses.some(
    ({ playerClass, deckLockMet }) => playerClass === 'artificer' && deckLockMet
  )

/** Encantamentos além do limite que as especializações ativas dão (REQ-345, D-252). */
const extraEnchantmentsOf = (player: Pick<TPlayerState, 'specializations'>) =>
  specializationPassives(player.specializations).reduce(
    (total, entry) =>
      entry.kind === 'extraEnchantment' ? total + entry.count : total,
    0
  )

/** A receita com o desconto de materiais do jogador, mínimo 1 (REQ-392). */
function discountedRecipe(
  recipe: NonNullable<TItemCard['recipe']>,
  player: Pick<TPlayerState, 'specializations'>
): NonNullable<TItemCard['recipe']> {
  const discount = specializationPassives(player.specializations).reduce(
    (total, entry) =>
      entry.kind === 'craftMaterialDiscount' ? total + entry.amount : total,
    0
  )
  if (!discount) return recipe
  return {
    ...recipe,
    materials: recipe.materials.map((material) => ({
      ...material,
      quantity: Math.max(1, material.quantity - discount),
    })),
  }
}

/** Ouro e limiar do encantamento pelo tipo (README 25.3). */
const enchantCost = (
  config: TGameConfigValues,
  enchantment: TBlacksmithEnchantment
) =>
  enchantment.kind === 'element'
    ? {
        gold: config.enchantElementGold,
        threshold: config.enchantElementThreshold,
      }
    : {
        gold: config.enchantEffectGold,
        threshold: config.enchantEffectThreshold,
      }

/** Índices dos slots da carta do tipo do encantamento com o refino exigido. */
function offeredFor(card: TEquipmentCard, entry: TBlacksmithEnchantment) {
  if (entry.kind !== 'ability') return true
  const ability = equipmentAbility(card, entry.abilityId)
  return (
    ability !== undefined &&
    ability.holder !== 'enemy' &&
    satisfiesEquipmentRestriction(ability.equipmentRestriction, {
      slot: card.slot,
      tags: card.tags,
      rarity: card.rarity,
      classes: card.classRestriction,
      specializations: card.specializationRestriction ?? [],
    })
  )
}
function appliedCopy(entry: TBlacksmithEnchantment): TBlacksmithEnchantment {
  if (entry.kind !== 'ability') return entry
  const { id, name, materials, kind, abilityId } = entry
  return { id, name, materials, kind, abilityId }
}
const eligibleSlots = (
  card: TEquipmentCard,
  enchantment: TBlacksmithEnchantment,
  refinement: number
): number[] =>
  (card.enchantment?.slots ?? []).flatMap((slot, index) =>
    slot.kind === enchantment.kind && slot.minRefinement <= refinement
      ? [index]
      : []
  )

const occupied = (state: TEquipmentState, slotIndex: number) =>
  state.enchantments.some((applied) => applied.slotIndex === slotIndex)

const extraFree = (state: TEquipmentState, extraEnchantments: number) =>
  state.enchantments.filter(({ slotIndex }) => slotIndex === null).length <
  extraEnchantments

/** Slot do inventário com a posição que tinha antes do lote (`null` = criado no lote). */
type TTrackedSlot = Readonly<{ origin: number | null; slot: TInventorySlot }>

type TWork = {
  player: TPlayerState
  inventory: TTrackedSlot[]
  /** REQ-159: o inventário extra recebe o que o Criar não põe no inventário. */
  mountInventory: TInventorySlot[] | null
  gold: number
}

function materialCount(inventory: readonly TTrackedSlot[], cardId: string) {
  return inventory
    .filter(({ slot }) => slot.cardId === cardId)
    .reduce((sum, { slot }) => sum + slot.quantity, 0)
}

const hasMaterials = (
  inventory: readonly TTrackedSlot[],
  materials: readonly TMaterialRequirement[]
) =>
  materials.every(
    ({ cardId, quantity }) => materialCount(inventory, cardId) >= quantity
  )

/** Tira as cópias na ordem dos slots; o slot que zera sai. */
function consume(
  inventory: readonly TTrackedSlot[],
  materials: readonly TMaterialRequirement[]
): TTrackedSlot[] {
  let result = [...inventory]
  for (const { cardId, quantity } of materials) {
    let left = quantity
    result = result.flatMap((entry) => {
      if (left === 0 || entry.slot.cardId !== cardId) return [entry]
      const taken = Math.min(left, entry.slot.quantity)
      left -= taken
      const remaining = entry.slot.quantity - taken
      return remaining > 0
        ? [{ ...entry, slot: { ...entry.slot, quantity: remaining } }]
        : []
    })
  }
  return result
}

type TTargetFound = Readonly<{
  card: TEquipmentCard
  state: TEquipmentState
  write: (work: TWork, state: TEquipmentState) => void
}>

function findTarget(
  work: TWork,
  target: TEquipmentTarget,
  cards: TCards
): TTargetFound | null {
  switch (target.location) {
    case 'equipment': {
      const cardId = work.player.equipment[target.slot]
      const card = cardId === null ? undefined : cards.get(cardId)
      if (card?.type !== 'equipment') return null
      return {
        card,
        state: wornStateOf(work.player, target.slot),
        write: (w, state) => {
          w.player = withWornState(w.player, target.slot, state)
        },
      }
    }
    case 'inventory': {
      const entry = work.inventory.find(
        ({ origin }) => origin === target.inventorySlotIndex
      )
      const card = entry ? cards.get(entry.slot.cardId) : undefined
      if (!entry || card?.type !== 'equipment') return null
      return {
        card,
        state: entry.slot.equipmentState ?? DEFAULT_EQUIPMENT_STATE,
        write: (w, state) => {
          w.inventory = w.inventory.map((tracked) => {
            if (tracked.origin !== target.inventorySlotIndex) return tracked
            return {
              ...tracked,
              slot: copySlot(tracked.slot.cardId, state),
            }
          })
        },
      }
    }
    default: {
      const _exhaustive: never = target
      return _exhaustive
    }
  }
}

/** A operação pronta para aplicar, ou o motivo da recusa. */
type TPlanned =
  | { reason: TBlacksmithRefusalReason; cardId?: string }
  | {
      reason: null
      apply: (rng: TRng | null) => TBlacksmithOperationResult
      skipped: () => TBlacksmithOperationResult
      /** Nível desejado de um `refine`. */
      targetLevel?: number
      consumesMaterials?: boolean
      consumesRecipe?: boolean
    }

function plan(
  work: TWork,
  operation: TBlacksmithOperation,
  input: Readonly<{
    config: TGameConfigValues
    cards: TCards
    d20Bonus: number
    zoneId: string
    enchantments: readonly TBlacksmithEnchantment[]
    extraEnchantments: number
    source: TBlacksmithSource
  }>
): TPlanned {
  const { config, cards } = input
  switch (operation.operation) {
    case 'repair': {
      const found = findTarget(work, operation.target, cards)
      if (!found) return { reason: 'equipmentNotFound' }
      const { card, state, write } = found
      if (!state.broken) return { reason: 'notBroken', cardId: card.id }
      const cost = serviceRepairGold(config, state.refinement, input.source)
      if (work.gold < cost) return { reason: 'notEnoughGold', cardId: card.id }
      const base = {
        operation: 'repair' as const,
        target: operation.target,
        cardId: card.id,
      }
      return {
        reason: null,
        apply: () => {
          const repairMarks = state.repairMarks + 1
          work.gold -= cost
          write(work, { ...state, broken: false, repairMarks })
          return { ...base, gold: -cost, repairMarks, skipped: false }
        },
        skipped: () => ({
          ...base,
          gold: 0,
          repairMarks: state.repairMarks,
          skipped: true,
        }),
      }
    }
    case 'refine': {
      const found = findTarget(work, operation.target, cards)
      if (!found) return { reason: 'equipmentNotFound' }
      const { card, state, write } = found
      const cardId = card.id
      if (state.broken) return { reason: 'equipmentBroken', cardId }
      if (card.refinement === null) return { reason: 'notRefinable', cardId }
      const { materials, maxLevel } = card.refinement
      if (materials.length === 0)
        return { reason: 'refinementMaterialsMissing', cardId }
      if (state.refinement >= maxLevel)
        return { reason: 'refineLevelMax', cardId }
      if (state.refinement >= maxRefineLevel(config, maxLevel, input.source))
        return { reason: 'refineLevelTooHigh', cardId }
      if (!hasMaterials(work.inventory, materials))
        return { reason: 'materialsMissing', cardId }
      const targetLevel = state.refinement + 1
      const cost = config.refineGoldPerLevel * targetLevel
      if (work.gold < cost) return { reason: 'notEnoughGold', cardId }
      const threshold = refineThreshold(config, targetLevel)
      const base = {
        operation: 'refine' as const,
        target: operation.target,
        cardId,
        targetLevel,
        d20Bonus: input.d20Bonus,
        threshold,
      }
      return {
        reason: null,
        targetLevel,
        consumesMaterials: true,
        apply: (rng) => {
          work.gold -= cost
          work.inventory = consume(work.inventory, materials)
          // Na conferência (sem RNG) supõe sucesso (D-132).
          const roll = threshold > 0 && rng ? rng.nextInt(1, 20) : null
          const success = roll === null || roll + input.d20Bonus >= threshold
          const broke = !success && targetLevel >= config.refineBreakFromLevel
          if (success) write(work, { ...state, refinement: targetLevel })
          else if (broke) write(work, { ...state, broken: true })
          return { ...base, gold: -cost, roll, success, broke, skipped: false }
        },
        skipped: () => ({
          ...base,
          gold: 0,
          roll: null,
          success: false,
          broke: false,
          skipped: true,
        }),
      }
    }
    case 'enchant': {
      // Na Oficina não se encanta (REQ-153), antes de olhar o alvo (D-140).
      if (input.source === 'workshop') return { reason: 'enchantNotAvailable' }
      const found = findTarget(work, operation.target, cards)
      if (!found) return { reason: 'equipmentNotFound' }
      const { card, state, write } = found
      const cardId = card.id
      if (state.broken) return { reason: 'equipmentBroken', cardId }
      const enchantment = input.enchantments.find(
        ({ id }) => id === operation.enchantmentId
      )
      if (!enchantment || !offeredFor(card, enchantment))
        return { reason: 'enchantmentNotOffered', cardId }
      if (card.enchantment === null) return { reason: 'notEnchantable', cardId }
      let slotIndex: number | null = null
      let replaceAt: number | null = null
      if (operation.extra === true) {
        if (!extraFree(state, input.extraEnchantments))
          return { reason: 'enchantSlotUnavailable', cardId }
      } else {
        const eligible = eligibleSlots(card, enchantment, state.refinement)
        if (eligible.length === 0)
          return { reason: 'enchantSlotUnavailable', cardId }
        if (operation.replaceIndex !== undefined) {
          const old = state.enchantments[operation.replaceIndex]
          if (
            !old ||
            old.enchantment.kind !== enchantment.kind ||
            old.slotIndex === null ||
            !eligible.includes(old.slotIndex)
          )
            return { reason: 'replaceIndexInvalid', cardId }
          slotIndex = old.slotIndex
          replaceAt = operation.replaceIndex
        } else {
          const free = eligible.find((index) => !occupied(state, index))
          if (free === undefined)
            return { reason: 'replaceIndexRequired', cardId }
          slotIndex = free
        }
      }
      const { materials } = enchantment
      if (!hasMaterials(work.inventory, materials))
        return { reason: 'materialsMissing', cardId }
      const { gold: cost, threshold } = enchantCost(config, enchantment)
      if (work.gold < cost) return { reason: 'notEnoughGold', cardId }
      const base = {
        operation: 'enchant' as const,
        target: operation.target,
        cardId,
        enchantmentId: enchantment.id,
        threshold,
      }
      return {
        reason: null,
        consumesMaterials: materials.length > 0,
        apply: (rng) => {
          work.gold -= cost
          work.inventory = consume(work.inventory, materials)
          // Na conferência (sem RNG) supõe sucesso (D-132); sem bônus (D-133).
          const roll = threshold > 0 && rng ? rng.nextInt(1, 20) : null
          const success = roll === null || roll >= threshold
          const previous =
            success && replaceAt !== null ? state.enchantments[replaceAt] : null
          const replaced = previous && {
            ...previous,
            active: enchantmentActive(previous, card, state),
          }
          if (success)
            write(work, {
              ...state,
              enchantments: [
                ...state.enchantments.filter((_, i) => i !== replaceAt),
                {
                  enchantment: appliedCopy(enchantment),
                  zoneId: input.zoneId,
                  slotIndex,
                },
              ],
            })
          return {
            ...base,
            gold: -cost,
            roll,
            success,
            replaced,
            skipped: false,
          }
        },
        skipped: () => ({
          ...base,
          gold: 0,
          roll: null,
          success: false,
          replaced: null,
          skipped: true,
        }),
      }
    }
    case 'realign': {
      // Na Oficina não se realinha (REQ-246), antes de olhar o alvo.
      if (input.source === 'workshop') return { reason: 'realignNotAvailable' }
      const found = findTarget(work, operation.target, cards)
      if (!found) return { reason: 'equipmentNotFound' }
      const { card, state, write } = found
      const cardId = card.id
      if (state.broken) return { reason: 'equipmentBroken', cardId }
      if (card.refinement === null || card.modifiers.length < 2)
        return { reason: 'notRealignable', cardId }
      const { materials } = card.refinement
      if (materials.length === 0)
        return { reason: 'refinementMaterialsMissing', cardId }
      if (state.realigned === true)
        return { reason: 'alreadyRealigned', cardId }
      const { modifierIndex } = operation
      if (
        modifierIndex >= card.modifiers.length ||
        modifierIndex === (state.primaryModifierIndex ?? 0)
      )
        return { reason: 'modifierIndexInvalid', cardId }
      if (!hasMaterials(work.inventory, materials))
        return { reason: 'materialsMissing', cardId }
      const cost = config.realignGold
      if (work.gold < cost) return { reason: 'notEnoughGold', cardId }
      const threshold = config.realignThreshold
      const base = {
        operation: 'realign' as const,
        target: operation.target,
        cardId,
        modifierIndex,
        threshold,
      }
      return {
        reason: null,
        consumesMaterials: true,
        apply: (rng) => {
          work.gold -= cost
          work.inventory = consume(work.inventory, materials)
          // Na conferência (sem RNG) supõe sucesso; sem bônus do Artífice.
          const roll = threshold > 0 && rng ? rng.nextInt(1, 20) : null
          const success = roll === null || roll >= threshold
          if (success)
            write(work, {
              ...state,
              primaryModifierIndex: modifierIndex,
              realigned: true,
            })
          return { ...base, gold: -cost, roll, success, skipped: false }
        },
        skipped: () => ({
          ...base,
          gold: 0,
          roll: null,
          success: false,
          skipped: true,
        }),
      }
    }
    case 'craft': {
      const entry = work.inventory.find(
        ({ origin }) => origin === operation.inventorySlotIndex
      )
      if (!entry) return { reason: 'notInInventory' }
      const recipeCard = cards.get(entry.slot.cardId)
      const recipeCardId = entry.slot.cardId
      const recipe =
        recipeCard?.type === 'item' && recipeCard.recipe
          ? discountedRecipe(recipeCard.recipe, work.player)
          : null
      const equipment = recipe ? cards.get(recipe.equipmentId) : undefined
      if (
        !recipe ||
        recipeCard?.type !== 'item' ||
        recipeCard.itemCategory !== 'document' ||
        equipment?.type !== 'equipment'
      )
        return { reason: 'recipeMissing', cardId: recipeCardId }
      if (!hasMaterials(work.inventory, recipe.materials))
        return { reason: 'materialsMissing', cardId: recipeCardId }
      if (work.gold < recipe.gold)
        return { reason: 'notEnoughGold', cardId: recipeCardId }
      // REQ-159: o inventário e, cheio, o inventário extra.
      const after = afterCraft(work.inventory, entry, recipe)
      const destination =
        after.length < input.config.inventoryCapacity
          ? ('inventory' as const)
          : work.mountInventory !== null &&
              work.mountInventory.length < input.config.mountInventorySlots
            ? ('mountInventory' as const)
            : null
      if (destination === null)
        return { reason: 'inventoryFull', cardId: recipeCardId }
      const base = {
        operation: 'craft' as const,
        recipeCardId,
        equipmentId: equipment.id,
      }
      return {
        reason: null,
        consumesMaterials: recipe.materials.length > 0,
        consumesRecipe: recipe.consumed,
        apply: () => {
          work.gold -= recipe.gold
          const crafted = { cardId: equipment.id, quantity: 1 }
          work.inventory = afterCraft(work.inventory, entry, recipe)
          if (destination === 'mountInventory' && work.mountInventory) {
            work.mountInventory = [...work.mountInventory, crafted]
            return {
              ...base,
              gold: -recipe.gold,
              destination,
              inventorySlotIndex: work.mountInventory.length - 1,
              skipped: false,
            }
          }
          work.inventory = [...work.inventory, { origin: null, slot: crafted }]
          return {
            ...base,
            gold: -recipe.gold,
            destination: 'inventory' as const,
            inventorySlotIndex: work.inventory.length - 1,
            skipped: false,
          }
        },
        skipped: () => ({
          ...base,
          gold: 0,
          destination: 'inventory' as const,
          inventorySlotIndex: operation.inventorySlotIndex,
          skipped: true,
        }),
      }
    }
    default: {
      const _exhaustive: never = operation
      return _exhaustive
    }
  }
}

function afterCraft(
  inventory: readonly TTrackedSlot[],
  recipeEntry: TTrackedSlot,
  recipe: NonNullable<TItemCard['recipe']>
): TTrackedSlot[] {
  const consumed = consume(inventory, recipe.materials)
  return recipe.consumed
    ? consumed.filter((entry) => entry.origin !== recipeEntry.origin)
    : consumed
}

const startWork = (player: TPlayerState): TWork => ({
  player,
  inventory: player.inventory.map((slot, origin) => ({ origin, slot })),
  mountInventory: player.mount ? [...player.mount.inventory] : null,
  gold: player.gold,
})

/**
 * Aplica o lote do Ir ao Ferreiro (REQ-149; D-132). 1º passo: confere tudo em
 * ordem, sem RNG, supondo sucesso; a primeira recusa devolve o índice e nada
 * muda. 2º passo: executa em ordem, rolando 1 D20 por refino com limiar > 0; a
 * operação que ficou impossível por uma falha anterior (ou o refino cujo nível
 * desejado mudou) sai `skipped`, sem custo.
 */
export function applyBlacksmithOperations(input: {
  player: TPlayerState
  config: TGameConfigValues
  cards: TCards
  operations: readonly TBlacksmithOperation[]
  /** Padrão: `blacksmith`. */
  source?: TBlacksmithSource
  zoneId: string
  /** Encantamentos do ferreiro da zona (README 3.4); não usados na Oficina. */
  enchantments: readonly TBlacksmithEnchantment[]
  actionPointsSpent: number
  rng: TRng
}): Either<
  TBlacksmithRefusal,
  {
    player: TPlayerState
    result: TBlacksmithVisitResult
    debits: TPaymentCostKind[]
  }
> {
  const { config, cards, operations } = input
  const source = input.source ?? 'blacksmith'
  const d20Bonus = artificerActive(input.player) ? config.artificerD20Bonus : 0
  const context = {
    config,
    cards,
    d20Bonus,
    zoneId: input.zoneId,
    enchantments: input.enchantments,
    extraEnchantments: extraEnchantmentsOf(input.player),
    source,
  }

  const check = startWork(input.player)
  const checked: Extract<TPlanned, { reason: null }>[] = []
  for (const [operationIndex, operation] of operations.entries()) {
    const planned = plan(check, operation, context)
    if (planned.reason !== null) {
      return left({
        reason: planned.reason,
        operationIndex,
        ...(planned.cardId !== undefined && { cardId: planned.cardId }),
      })
    }
    checked.push(planned)
    planned.apply(null)
  }

  const work = startWork(input.player)
  const debits = new Set<TPaymentCostKind>()
  const results = operations.map((operation, i) => {
    const planned = plan(work, operation, context)
    if (
      planned.reason !== null ||
      planned.targetLevel !== checked[i].targetLevel
    )
      return checked[i].skipped()
    if (planned.consumesMaterials) debits.add('offerResources')
    if (planned.consumesRecipe) debits.add('consumeSelf')
    const result = planned.apply(input.rng)
    if (result.gold < 0) debits.add('payGold')
    return result
  })

  return right({
    debits: [...debits],
    player: {
      ...work.player,
      inventory: work.inventory.map(({ slot }) => slot),
      mount:
        input.player.mount && work.mountInventory
          ? { ...input.player.mount, inventory: work.mountInventory }
          : (input.player.mount ?? null),
      gold: work.gold,
    },
    result: {
      source,
      zoneId: input.zoneId,
      actionPointsSpent: input.actionPointsSpent,
      results,
    },
  })
}

export type TRefineStep = Readonly<{
  targetLevel: number
  materials: readonly TMaterialRequirement[]
  gold: number
  threshold: number
  d20Bonus: number
  breaksOnFailure: boolean
}>

export type TServiceEquipment = Readonly<{
  target: TEquipmentTarget
  cardId: string
  state: TEquipmentState
  repair: { gold: number } | null
  refineSteps: readonly TRefineStep[]
  enchantOptions: readonly {
    enchantmentId: string
    replaceRequired: boolean
    extra: boolean
    requiresRefinement: number
  }[]
  /** FEAT-41 (REQ-248); `null` = não realinhável aqui. */
  realign: Readonly<{
    materials: readonly TMaterialRequirement[]
    gold: number
    threshold: number
    modifierIndexes: readonly number[]
  }> | null
}>

export type TBlacksmithView = Readonly<{
  zoneId: string | null
  blacksmith: Readonly<{ equipment: readonly TServiceEquipment[] }> | null
  workshop: Readonly<{ equipment: readonly TServiceEquipment[] }> | null
  enchantments: readonly {
    enchantment: TBlacksmithEnchantment
    gold: number
    threshold: number
  }[]
  recipes: readonly {
    inventorySlotIndex: number
    cardId: string
    equipmentId: string
    materials: readonly TMaterialRequirement[]
    gold: number
    consumed: boolean
    canCraft: boolean
  }[]
}>

/** Cada nível seguinte até o máximo, supondo os anteriores alcançados (REQ-149). */
function refineStepsOf(
  config: TGameConfigValues,
  card: TEquipmentCard,
  state: TEquipmentState,
  d20Bonus: number,
  source: TBlacksmithSource
): TRefineStep[] {
  if (state.broken || card.refinement === null) return []
  const { materials } = card.refinement
  if (materials.length === 0) return []
  const top = maxRefineLevel(config, card.refinement.maxLevel, source)
  const steps: TRefineStep[] = []
  for (let level = state.refinement + 1; level <= top; level++) {
    steps.push({
      targetLevel: level,
      materials,
      gold: config.refineGoldPerLevel * level,
      threshold: refineThreshold(config, level),
      d20Bonus,
      breaksOnFailure: level >= config.refineBreakFromLevel,
    })
  }
  return steps
}

/** Realinhar (REQ-248): só no ferreiro; quebrado não zera (o lote pode consertar antes). */
function realignOf(
  config: TGameConfigValues,
  card: TEquipmentCard,
  state: TEquipmentState,
  canPayGold: boolean,
  canOfferResources: boolean
): TServiceEquipment['realign'] {
  if (
    card.refinement === null ||
    card.refinement.materials.length === 0 ||
    card.modifiers.length < 2 ||
    state.realigned === true ||
    !canOfferResources ||
    (!canPayGold && config.realignGold > 0)
  )
    return null
  const current = state.primaryModifierIndex ?? 0
  return {
    materials: card.refinement.materials,
    gold: config.realignGold,
    threshold: config.realignThreshold,
    modifierIndexes: card.modifiers.flatMap((_, index) =>
      index === current ? [] : [index]
    ),
  }
}

type TEnchantOption = TServiceEquipment['enchantOptions'][number]

/**
 * Encantamentos da zona que cabem no equipamento (REQ-151): num slot agora
 * (`replaceRequired` se todos os do tipo estão ocupados), num slot depois de
 * refinar até um nível de `refineSteps`, ou como extra do Ferreiro Arcano.
 */
function enchantOptionsOf(
  card: TEquipmentCard,
  state: TEquipmentState,
  enchantments: readonly TBlacksmithEnchantment[],
  steps: readonly TRefineStep[],
  extraEnchantments: number
): TEnchantOption[] {
  if (state.broken || card.enchantment === null) return []
  const slots = card.enchantment.slots
  const reachable = steps.at(-1)?.targetLevel ?? state.refinement
  return enchantments.flatMap((enchantment): TEnchantOption[] => {
    if (!offeredFor(card, enchantment)) return []
    const now = eligibleSlots(card, enchantment, state.refinement)
    if (now.length > 0)
      return [
        {
          enchantmentId: enchantment.id,
          replaceRequired: now.every((index) => occupied(state, index)),
          extra: false,
          requiresRefinement: 0,
        },
      ]
    // Slot acima do refino atual nunca está ocupado: o refino não baixa.
    const later = slots
      .filter(
        ({ kind, minRefinement }) =>
          kind === enchantment.kind && minRefinement <= reachable
      )
      .map(({ minRefinement }) => minRefinement)
    if (later.length > 0)
      return [
        {
          enchantmentId: enchantment.id,
          replaceRequired: false,
          extra: false,
          requiresRefinement: Math.min(...later),
        },
      ]
    if (extraFree(state, extraEnchantments))
      return [
        {
          enchantmentId: enchantment.id,
          replaceRequired: false,
          extra: true,
          requiresRefinement: 0,
        },
      ]
    return []
  })
}

/**
 * Projeção do ferreiro e da Oficina para o membro da vez (REQ-149, REQ-151,
 * REQ-153): `blacksmith` numa zona com `visitBlacksmith`; `workshop` com
 * Artífice ativo, em qualquer zona; `null` sem nenhum dos dois.
 */
export function describeBlacksmith(input: {
  config: TGameConfigValues
  player: TPlayerState
  cards: TCards
  zone: TZoneCard
}): TBlacksmithView | null {
  const { config, player, cards, zone } = input
  const { costKinds } = paymentRestrictionsOf(player, cards)
  const canPayGold = !costKinds.includes('payGold')
  const canOfferResources = !costKinds.includes('offerResources')
  const canConsumeRecipe = !costKinds.includes('consumeSelf')
  const smithy =
    zone.zoneActions.includes('visitBlacksmith') && zone.blacksmith
      ? zone.blacksmith
      : null
  const artificer = artificerActive(player)
  if (!smithy && !artificer) return null
  const d20Bonus = artificer ? config.artificerD20Bonus : 0
  const extraEnchantments = extraEnchantmentsOf(player)
  const enchantments = (smithy?.enchantments ?? []).filter(
    (entry) =>
      (canPayGold || enchantCost(config, entry).gold === 0) &&
      (canOfferResources || entry.materials.length === 0)
  )
  const worn = EQUIPMENT_SLOTS.flatMap((slot) => {
    const cardId = player.equipment[slot]
    const card = cardId === null ? undefined : cards.get(cardId)
    return card?.type === 'equipment'
      ? [
          {
            target: { location: 'equipment', slot } satisfies TEquipmentTarget,
            card,
            state: wornStateOf(player, slot),
          },
        ]
      : []
  })
  const inventory = player.inventory.map((slot, origin) => ({ origin, slot }))
  const carried = inventory.flatMap(({ origin, slot }) => {
    const card = cards.get(slot.cardId)
    return card?.type === 'equipment'
      ? [
          {
            target: {
              location: 'inventory',
              inventorySlotIndex: origin,
            } satisfies TEquipmentTarget,
            card,
            state: slot.equipmentState ?? DEFAULT_EQUIPMENT_STATE,
          },
        ]
      : []
  })
  const serviceView = (source: TBlacksmithSource) => ({
    equipment: [...worn, ...carried].map(
      ({ target, card, state }): TServiceEquipment => {
        const refineSteps = canOfferResources
          ? refineStepsOf(config, card, state, d20Bonus, source).filter(
              ({ gold }) => canPayGold || gold === 0
            )
          : []
        const repairGold = serviceRepairGold(config, state.refinement, source)
        return {
          target,
          cardId: card.id,
          state,
          repair:
            state.broken && (canPayGold || repairGold === 0)
              ? { gold: repairGold }
              : null,
          refineSteps,
          enchantOptions:
            source === 'blacksmith'
              ? enchantOptionsOf(
                  card,
                  state,
                  enchantments,
                  refineSteps,
                  extraEnchantments
                )
              : [],
          realign:
            source === 'blacksmith'
              ? realignOf(config, card, state, canPayGold, canOfferResources)
              : null,
        }
      }
    ),
  })
  const recipes = inventory.flatMap(({ origin, slot }) => {
    const card = cards.get(slot.cardId)
    if (
      card?.type !== 'item' ||
      card.itemCategory !== 'document' ||
      !card.recipe
    )
      return []
    const { equipmentId, materials, gold, consumed } = discountedRecipe(
      card.recipe,
      player
    )
    return [
      {
        inventorySlotIndex: origin,
        cardId: card.id,
        equipmentId,
        materials,
        gold,
        consumed,
        canCraft:
          (canPayGold || gold === 0) &&
          (canOfferResources || materials.length === 0) &&
          (canConsumeRecipe || !consumed) &&
          hasMaterials(inventory, materials) &&
          player.gold >= gold,
      },
    ]
  })
  return {
    zoneId: smithy ? zone.id : null,
    blacksmith: smithy ? serviceView('blacksmith') : null,
    workshop: artificer ? serviceView('workshop') : null,
    enchantments: enchantments.map((enchantment) => ({
      enchantment,
      ...enchantCost(config, enchantment),
    })),
    recipes,
  }
}
