import type {
  TElement,
  TEquipmentSlot,
  TExecutableAbility,
  TPlayerClass,
  TRarity,
  TSpecializationRef,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TContentStatus } from '@/domain/catalog/enterprise/value-objects/content'

/**
 * Lista global de habilidades (FEAT-43, D-207). Espelha o CONTRATO FEAT-43.
 */

/** README 17.5: `enemy` é a pool exclusiva dos inimigos. */
export const ABILITY_HOLDERS = ['player', 'enemy', 'both'] as const
export type TAbilityHolder = (typeof ABILITY_HOLDERS)[number]

/** README 17.3 forma 3: "E" entre critérios preenchidos, "ou" dentro de cada um. */
export type TAbilityEquipmentRestriction = Readonly<{
  slots: readonly TEquipmentSlot[]
  tags: readonly string[]
  classes: readonly TPlayerClass[]
  specializations: readonly TSpecializationRef[]
  rarities: readonly TRarity[]
}>

/** `LibraryAbility`; também é o `AbilityInput`. */
export type TLibraryAbility = TExecutableAbility &
  Readonly<{
    holder: TAbilityHolder
    equipmentRestriction: TAbilityEquipmentRestriction
  }>

/** Item de `abilities.json` (D-207). */
export type TStoredAbility = Readonly<{
  ability: TLibraryAbility
  status: TContentStatus
  /** ISO 8601, do relógio injetado. */
  updatedAt: string
}>

/** Quem usa a habilidade (`montaria`, missão e chefe final contam como `card`). */
export type TAbilityUsage = Readonly<{
  kind: 'card' | 'blacksmithEnchantment'
  collectionId: string
  cardId: string
  name: string
  enchantmentId?: string
}>

/** `EditorAbility`. */
export type TEditorAbility = TStoredAbility &
  Readonly<{ usedBy: readonly TAbilityUsage[] }>

/** `EditorAbilitySummary`. */
export type TEditorAbilitySummary = Readonly<{
  id: string
  name: string
  status: TContentStatus
  holder: TAbilityHolder
  form: TExecutableAbility['form']
  element: TElement | null
  timing: TExecutableAbility['timing']
  usedByCount: number
}>

export const ABILITY_PAGE_SIZES = [25, 50, 100] as const
export type TAbilityPageSize = (typeof ABILITY_PAGE_SIZES)[number]

/** `AbilityPage`. */
export type TAbilityPage = Readonly<{
  items: readonly TEditorAbilitySummary[]
  total: number
  page: number
  pageSize: TAbilityPageSize
}>
