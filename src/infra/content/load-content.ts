import { readdir, readFile, stat } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { z } from 'zod'

import {
  abilityPublicationIssues,
  abilityReferenceIssues,
  resolveCardAbilities,
  toAbilityLibrary,
} from '@/domain/catalog/enterprise/ability-references'
import { checkCatalogIntegrity } from '@/domain/catalog/enterprise/catalog-integrity'
import { questPublicationIssues } from '@/domain/catalog/enterprise/card-validation'
import { specializationCitationIssues } from '@/domain/catalog/enterprise/class-validation'
import {
  expandEnemyBlocks,
  inputEnemyPaths,
} from '@/domain/catalog/enterprise/enemy-blocks'
import { libraryAbilityIssues } from '@/domain/catalog/enterprise/library-ability'
import {
  CARD_TYPES,
  type TCard,
  type TCardType,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TContentCollection,
  TEditorCard,
  TEditorClass,
} from '@/domain/catalog/enterprise/value-objects/content'
import type { TStoredAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

import {
  cardFileSchemas,
  withLegacyArrowSides,
  withLegacyBlacksmith,
  classFileSchema,
  collectionFileSchema,
} from './card-schemas'
import {
  ABILITIES_FILE,
  ABILITY_MIGRATION_REPORT_FILE,
  ABILITY_RENAMES_FILE,
  loadAbilities,
} from './abilities-file'
import { ASSETS_DIR, ASSETS_FILE } from '../assets/asset-paths'
import { loadAssets } from '../assets/file-asset-catalog'
import { AVATARS_FILE } from './file-avatar-catalog'
import { catalogIssueMessage, contentIssueMessage } from './content-messages'

/**
 * Um item do relatório de REQ-11. `file` usa barras normais. `playerClass`
 * só em problema de uma classe (`class.json`, D-56).
 */
export type TContentProblem = {
  file: string
  cardId: string | null
  playerClass?: string
  field: string | null
  message: string
}

/** Conteúdo lido com `status` e `description` (D-47), rascunhos inclusive. */
export type TLoadedContent = {
  collections: TContentCollection[]
  cards: TEditorCard[]
  classes: TEditorClass[]
  /** A lista global de habilidades (D-207), fora das coleções. */
  abilities: TStoredAbility[]
}

export type TLoadContentResult =
  | { ok: true; content: TLoadedContent }
  | { ok: false; problems: TContentProblem[] }

export const ENEMY_CALIBRATION_FILE = 'enemy-calibration.json'
const COLLECTION_FILE = 'collection.json'
const CLASS_FILE = 'class.json'

const zodLocale = z.locales.ptBR().localeError

/**
 * Lê e valida o conteúdo (REQ-10, REQ-11, D-21). `path` pode ser a raiz
 * (pastas de coleção), a pasta de uma coleção ou um arquivo dela (nesse
 * caso, a coleção inteira é validada). Junta todos os problemas: schema de
 * cada arquivo e integridade (REQ-15) das cartas que passaram no schema,
 * rascunhos inclusive (D-48).
 */
export async function loadContent(
  inputPath: string
): Promise<TLoadContentResult> {
  // Absoluto: `basename('.')` e arquivo solto na raiz dariam id errado.
  const path = resolve(inputPath)
  const problems: TContentProblem[] = []
  const collections: TContentCollection[] = []
  const cards: TEditorCard[] = []
  const classes: TEditorClass[] = []
  /** Arquivo de cada carta lida, para localizar os problemas de integridade. */
  const cardFiles: { card: TCard; file: string; source: object }[] = []
  /** REQ-296: a carta como está no arquivo, para apontar o bloco certo. */
  const sourceOf = (collectionId: string, cardId: string | null) =>
    cardFiles.find(
      ({ card }) => card.id === cardId && card.collectionId === collectionId
    )?.source ?? {}

  const info = await stat(path).catch(() => null)
  if (!info) {
    return {
      ok: false,
      problems: [problem(path, 'Caminho não encontrado.')],
    }
  }

  let collectionDirs: string[]
  if (info.isFile()) {
    collectionDirs = [dirname(path)]
  } else if (await exists(join(path, COLLECTION_FILE))) {
    collectionDirs = [path]
  } else {
    collectionDirs = []
    for (const entry of await sortedEntries(path)) {
      // `assets/` guarda as imagens (D-168); não é coleção.
      if (entry.isDirectory()) {
        if (entry.name !== ASSETS_DIR)
          collectionDirs.push(join(path, entry.name))
      } else if (
        entry.name !== AVATARS_FILE &&
        entry.name !== ASSETS_FILE &&
        entry.name !== ABILITIES_FILE &&
        entry.name !== ABILITY_RENAMES_FILE &&
        entry.name !== ENEMY_CALIBRATION_FILE &&
        entry.name !== ABILITY_MIGRATION_REPORT_FILE
      ) {
        // `avatars.json` é a galeria (REQ-201), lida por `loadAvatars`;
        // `assets.json` é o catálogo de imagens (D-168), lido por `loadAssets`;
        // `abilities.json` é a lista global de habilidades (D-207).
        problems.push(
          problem(
            join(path, entry.name),
            'Arquivo desconhecido (a raiz só tem pastas de coleção).'
          )
        )
      }
    }
  }

  // REQ-208: a arte das cartas é conferida contra o `assets.json` da raiz do
  // conteúdo (a pasta pai quando o caminho é uma coleção ou um arquivo).
  const assetsRoot = info.isFile()
    ? dirname(dirname(path))
    : collectionDirs[0] === path
      ? dirname(path)
      : path
  const loadedAssets = await loadAssets(assetsRoot)
  if (!loadedAssets.ok) problems.push(...loadedAssets.problems)
  const assetIds = new Set(
    loadedAssets.ok ? loadedAssets.assets.map(({ id }) => id) : []
  )

  const loadedAbilities = await loadAbilities(assetsRoot)
  if (!loadedAbilities.ok) problems.push(...loadedAbilities.problems)
  const abilities = loadedAbilities.ok ? loadedAbilities.abilities : []
  const abilityLibrary = toAbilityLibrary(abilities)

  for (const dir of collectionDirs) {
    const collectionId = basename(dir)
    const collection = await readCollection(dir, problems)
    collections.push({
      id: collectionId,
      name: collection?.name ?? '',
      description: collection?.description ?? '',
      ...(collection?.coverAssetId
        ? { coverAssetId: collection.coverAssetId }
        : {}),
    })

    for (const type of CARD_TYPES) {
      const file = join(dir, `${type}.json`)
      if (!(await exists(file))) continue
      for (const entry of await readCards(file, type, collectionId, problems)) {
        // REQ-261 (D-208): o arquivo guarda só os ids; a carta em memória traz as habilidades resolvidas.
        const resolved = {
          status: entry.status,
          card: resolveCardAbilities(entry.card, abilityLibrary),
        }
        cards.push(resolved)
        cardFiles.push({ card: resolved.card, file, source: entry.source })
      }
    }

    const classFile = join(dir, CLASS_FILE)
    if (await exists(classFile)) {
      classes.push(...(await readClasses(classFile, collectionId, problems)))
    }
  }

  const draftCardIds = new Set(
    cards.filter(({ status }) => status === 'draft').map(({ card }) => card.id)
  )
  const integrity = checkCatalogIntegrity({
    collections,
    cards: cards.map(({ card }) => card),
    assetIds,
    classes: classes.map(({ status, classDefinition }) => ({
      ...classDefinition,
      status,
    })),
  })
  for (const issue of inputEnemyPaths(
    ({ collectionId, cardId }) => sourceOf(collectionId, cardId),
    integrity,
    'field'
  )) {
    // A T-192 preserva a leitura do rascunho legado para correção no Editor.
    if (
      issue.reason === 'combatOutcomeEventDuration' &&
      issue.cardId !== null &&
      draftCardIds.has(issue.cardId)
    )
      continue
    if (issue.playerClass !== undefined) {
      problems.push({
        file: normalize(
          join(dirOf(collectionDirs, issue.collectionId), CLASS_FILE)
        ),
        cardId: null,
        playerClass: issue.playerClass,
        field: issue.field,
        message: catalogIssueMessage(issue.reason),
      })
      continue
    }
    const files =
      issue.cardId === null
        ? [join(dirOf(collectionDirs, issue.collectionId), COLLECTION_FILE)]
        : [
            ...new Set(
              cardFiles
                .filter(
                  ({ card }) =>
                    card.id === issue.cardId &&
                    card.collectionId === issue.collectionId
                )
                .map(({ file }) => file)
            ),
          ]
    problems.push({
      file: files.map(normalize).join(', '),
      cardId: issue.cardId,
      field: issue.field,
      message: catalogIssueMessage(issue.reason),
    })
  }

  for (const { card, status } of cards) {
    const abilityIssues = [
      ...abilityReferenceIssues(card, abilityLibrary),
      ...(status === 'published'
        ? abilityPublicationIssues(card, abilityLibrary)
        : []),
    ]
    for (const issue of inputEnemyPaths(
      () => sourceOf(card.collectionId, card.id),
      abilityIssues,
      'path'
    )) {
      problems.push({
        file: normalize(
          join(dirOf(collectionDirs, card.collectionId), `${card.type}.json`)
        ),
        cardId: card.id,
        field: issue.path,
        message: contentIssueMessage(issue),
      })
    }
    if (status !== 'published') continue
    for (const issue of questPublicationIssues(card, cards)) {
      problems.push({
        file: normalize(
          join(dirOf(collectionDirs, card.collectionId), `${card.type}.json`)
        ),
        cardId: card.id,
        field: issue.path,
        message: contentIssueMessage(issue),
      })
    }
  }
  for (const { classDefinition, status } of classes) {
    for (const issue of specializationCitationIssues(
      classDefinition,
      status,
      cards
    )) {
      problems.push({
        file: normalize(
          join(dirOf(collectionDirs, classDefinition.collectionId), CLASS_FILE)
        ),
        cardId: null,
        playerClass: classDefinition.playerClass,
        field: issue.path,
        message: contentIssueMessage(issue),
      })
    }
  }

  for (const { ability } of abilities) {
    for (const issue of libraryAbilityIssues(
      ability,
      classes.map(({ classDefinition }) => classDefinition)
    )) {
      problems.push({
        file: normalize(join(assetsRoot, ABILITIES_FILE)),
        cardId: null,
        field: `${ability.id}.${issue.path}`,
        message: contentIssueMessage(issue),
      })
    }
  }

  return problems.length > 0
    ? { ok: false, problems }
    : { ok: true, content: { collections, cards, classes, abilities } }
}

/** Texto do relatório de REQ-11 (boot e `validate:content`). */
export function formatContentReport(problems: TContentProblem[]): string {
  const lines = problems.map(
    ({ file, cardId, playerClass, field, message }) => {
      const where = [
        file,
        ...(cardId === null ? [] : [`carta ${cardId}`]),
        ...(playerClass === undefined ? [] : [`classe ${playerClass}`]),
        ...(field === null ? [] : [`campo ${field}`]),
      ].join(' | ')
      return `- ${where}: ${message}`
    }
  )
  const count = `${problems.length} ${problems.length === 1 ? 'problema' : 'problemas'}`
  return [`Conteúdo inválido (${count}):`, ...lines].join('\n')
}

/** Erro de boot com o relatório completo (REQ-11). */
export class InvalidContentError extends Error {
  constructor(readonly problems: TContentProblem[]) {
    super(formatContentReport(problems))
    this.name = 'InvalidContentError'
  }
}

async function readCollection(
  dir: string,
  problems: TContentProblem[]
): Promise<{
  name: string
  description?: string
  coverAssetId?: string
} | null> {
  for (const entry of await sortedEntries(dir)) {
    const known =
      entry.name === COLLECTION_FILE ||
      entry.name === CLASS_FILE ||
      CARD_TYPES.some((type) => entry.name === `${type}.json`)
    if (!entry.isFile() || !known) {
      problems.push(
        problem(
          join(dir, entry.name),
          `Arquivo desconhecido (esperados ${COLLECTION_FILE}, ${CLASS_FILE} e ${CARD_TYPES.join(', ')} .json).`
        )
      )
    }
  }

  const file = join(dir, COLLECTION_FILE)
  if (!(await exists(file))) {
    problems.push(problem(file, 'Arquivo obrigatório ausente.'))
    return null
  }
  const json = await readJson(file, problems)
  if (json === undefined) return null
  const parsed = collectionFileSchema.safeParse(json, { error: zodLocale })
  if (!parsed.success) {
    pushZodIssues(parsed.error, file, null, '', problems)
    return null
  }
  return parsed.data
}

async function readCards(
  file: string,
  type: TCardType,
  collectionId: string,
  problems: TContentProblem[]
): Promise<(TEditorCard & { source: object })[]> {
  const json = await readJson(file, problems)
  if (json === undefined) return []
  if (!Array.isArray(json)) {
    problems.push(problem(file, 'O arquivo deve ser uma lista de cartas.'))
    return []
  }

  const cards: (TEditorCard & { source: object })[] = []
  json.forEach((raw: unknown, index) => {
    const parsed = cardFileSchemas[type].safeParse(
      type === 'zone' ? withLegacyArrowSides(withLegacyBlacksmith(raw)) : raw,
      { error: zodLocale }
    )
    if (parsed.success) {
      // O schema de cada tipo espelha a variante de TCard sem os dois campos
      // derivados do caminho; a combinação é a variante daquele `type`.
      // `status` ausente = `published` (D-47).
      const { status = 'published', ...fields } = parsed.data
      cards.push({
        status,
        card: expandEnemyBlocks({ ...fields, type, collectionId }) as TCard,
        source: fields,
      })
      return
    }
    const id =
      typeof raw === 'object' &&
      raw !== null &&
      'id' in raw &&
      typeof raw.id === 'string'
        ? raw.id
        : null
    pushZodIssues(
      parsed.error,
      file,
      id,
      id === null ? `[${index}]` : '',
      problems
    )
  })
  return cards
}

async function readClasses(
  file: string,
  collectionId: string,
  problems: TContentProblem[]
): Promise<TEditorClass[]> {
  const json = await readJson(file, problems)
  if (json === undefined) return []
  if (!Array.isArray(json)) {
    problems.push(problem(file, 'O arquivo deve ser uma lista de classes.'))
    return []
  }

  const classes: TEditorClass[] = []
  json.forEach((raw: unknown, index) => {
    const parsed = classFileSchema.safeParse(raw, { error: zodLocale })
    if (parsed.success) {
      // `status` ausente = `published` (D-47); `collectionId` vem do caminho.
      const { status = 'published', ...fields } = parsed.data
      classes.push({ status, classDefinition: { ...fields, collectionId } })
      return
    }
    const playerClass =
      typeof raw === 'object' &&
      raw !== null &&
      'playerClass' in raw &&
      typeof raw.playerClass === 'string'
        ? raw.playerClass
        : undefined
    const issues: TContentProblem[] = []
    pushZodIssues(
      parsed.error,
      file,
      null,
      playerClass === undefined ? `[${index}]` : '',
      issues
    )
    for (const issue of issues) {
      problems.push(
        playerClass === undefined ? issue : { ...issue, playerClass }
      )
    }
  })
  return classes
}

function pushZodIssues(
  error: z.ZodError,
  file: string,
  cardId: string | null,
  prefix: string,
  problems: TContentProblem[]
): void {
  for (const issue of error.issues) {
    const path = issue.path
      .map((segment) =>
        typeof segment === 'number' ? `[${segment}]` : `.${String(segment)}`
      )
      .join('')
    const field = `${prefix}${path}`.replace(/^\./, '')
    problems.push({
      file: normalize(file),
      cardId,
      field: field === '' ? null : field,
      message: issue.message,
    })
  }
}

async function readJson(
  file: string,
  problems: TContentProblem[]
): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as unknown
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    problems.push(problem(file, `JSON inválido: ${reason}`))
    return undefined
  }
}

function problem(file: string, message: string): TContentProblem {
  return { file: normalize(file), cardId: null, field: null, message }
}

async function exists(path: string): Promise<boolean> {
  return (await stat(path).catch(() => null)) !== null
}

async function sortedEntries(dir: string) {
  const entries = await readdir(dir, { withFileTypes: true })
  return entries.sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0
  )
}

function dirOf(dirs: string[], collectionId: string): string {
  return dirs.find((dir) => basename(dir) === collectionId) ?? collectionId
}

function normalize(path: string): string {
  return path.replaceAll('\\', '/')
}
