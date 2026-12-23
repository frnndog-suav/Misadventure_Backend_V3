import type {
  TCard,
  TClassDefinition,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TAssetContentType } from '@/domain/catalog/enterprise/asset-header'
import type { TCatalogIssueReason } from '@/domain/catalog/enterprise/catalog-integrity'

/**
 * Tipos do editor de conteúdo (FEAT-31, D-46). Espelham o CONTRATO FEAT-31.
 */

export const CONTENT_STATUSES = ['draft', 'published'] as const
export type TContentStatus = (typeof CONTENT_STATUSES)[number]

export function isContentStatus(value: unknown): value is TContentStatus {
  return (
    typeof value === 'string' &&
    (CONTENT_STATUSES as readonly string[]).includes(value)
  )
}

/** Coleção como o editor a conhece (o catálogo só vê `id` e `name`). */
export type TContentCollection = Readonly<{
  id: string
  name: string
  description: string
  /** Capa (REQ-230); ausente no conteúdo legado = `null`. */
  coverAssetId?: string | null
}>

/** `CollectionInput` (o `id` é o slug e nunca muda, Apêndice B T1). */
export type TCollectionInput = TContentCollection

/** `CollectionPatch`: só o que muda. */
export type TCollectionPatch = Readonly<{
  name?: string
  description?: string
  coverAssetId?: string | null
}>

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never

/** O `Card` sem `id` e `collectionId`, mais o `slug` (CONTRATO FEAT-31). */
export type TCardInput = DistributiveOmit<TCard, 'id' | 'collectionId'> & {
  readonly slug: string
}

export type TEditorCard = Readonly<{ status: TContentStatus; card: TCard }>

/** `EditorClass` (CONTRATO FEAT-06): classe com `status`, como as cartas. */
export type TEditorClass = Readonly<{
  status: TContentStatus
  classDefinition: TClassDefinition
}>

/** `ClassInput` (CONTRATO FEAT-06): a classe sem `collectionId`. */
export type TClassInput = Omit<TClassDefinition, 'collectionId'>

export type TEditorClassSummary = Readonly<{
  playerClass: string
  name: string
  status: TContentStatus
}>

/** `AssetFile` do export (CONTRATO FEAT-35); o base64 é do presenter (D-178 a). */
export type TExportedAsset = Readonly<{
  id: string
  contentType: TAssetContentType
  bytes: Uint8Array
}>

/** `CollectionExport` (CONTRATO FEAT-31 e FEAT-35: o export sai sempre na versão 2). */
export type TCollectionExport = Readonly<{
  abilities: readonly import('../library-ability').TLibraryAbility[]
  formatVersion: 2
  collection: TContentCollection
  cards: readonly TEditorCard[]
  classes: readonly TEditorClass[]
  assets: readonly TExportedAsset[]
}>

/** Motivos de um problema de conteúdo (D-49): o infra traduz para pt-BR. */
export type TContentIssueReason =
  | TCatalogIssueReason
  | 'attributeArtRequired'
  | 'notAnObject'
  | 'required'
  | 'unknownField'
  | 'idImmutable'
  | 'idTaken'
  | 'unknownCardType'
  | 'unknownStatus'
  | 'repeatedParam'
  | 'unknownFilterValue'
  | 'unsupportedFormatVersion'
  | 'collectionMismatch'
  | 'notStandardAttribute'
  | 'starterDeckCardNotPublished'
  | 'rewardDeckCardNotPublished'
  | 'invalidReplace'
  | 'invalidFormat'
  | 'invalidAsset'
  | 'invalidNickname'
  | 'invalidAssetOrigin'
  | 'enemyAbilityRestricted'
  // REQ-292
  | 'telegraphNotAllowed'
  | 'unknownSpecialization'
  // REQ-261
  | 'abilityNotFound'
  | 'abilityHolderMismatch'
  | 'abilityRestricted'
  | 'abilityNotPublished'
  // REQ-262
  | 'abilityInUse'

/**
 * Problema de conteúdo. `path` com pontos e índices (`enemies.0.health`);
 * `""` = o corpo inteiro. `message` só vem dos problemas de formato do
 * `CardInputParser` (texto do Zod em pt-BR, D-49); os demais são traduzidos
 * pela tabela do infra.
 */
export type TContentIssue = Readonly<{
  path: string
  reason: TContentIssueReason
  message?: string
}>

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Slug em `kebab-case` (D-22): sem hífen no início, no fim ou repetido. */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
