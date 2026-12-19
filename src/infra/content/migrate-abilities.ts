import { readdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { CARD_TYPES } from '@/domain/catalog/enterprise/value-objects/card'
import type { TAbilityHolder } from '@/domain/catalog/enterprise/value-objects/library-ability'

import {
  ABILITIES_FILE,
  ABILITY_MIGRATION_REPORT_FILE,
  ABILITY_RENAMES_FILE,
} from './abilities-file'
import { libraryAbilitySchema } from './card-schemas'
import { formatContentJson } from './format-content-json'

/**
 * Migração da FEAT-43 (REQ-266, D-210): tira as habilidades escritas dentro
 * das cartas e as põe na lista global (`abilities.json`); as cartas passam a
 * guardar `abilityIds`. Passos 1 a 6 do contrato (FEAT-43, Migração).
 * Opera no JSON cru: o formato antigo já não passa nos schemas atuais.
 */

type TRecord = Record<string, unknown>
type TRole = 'player' | 'enemy'

export type TAbilityRename = {
  cardId: string
  oldId: string
  newId: string
}

export type TAbilityMigrationReport = {
  /** Habilidades da lista depois da migração (as que já estavam inclusive). */
  abilities: number
  /** Cartas alteradas, por arquivo. */
  changedFiles: string[]
  /** Mesmo id com conteúdo diferente: a segunda e seguintes ganharam sufixo. */
  renamed: (TAbilityRename & { collectionId: string })[]
  /** Habilidades só com `name` e `text`, ou inválidas: ficam onde estão. */
  notConverted: {
    collectionId: string
    cardId: string
    index: number
    name: string | null
    reason: 'legacy' | 'invalid'
    message?: string
  }[]
  /** Encantamentos `effect` do ferreiro que viraram `ability`. */
  splitEnchantments: {
    collectionId: string
    cardId: string
    enchantmentId: string
    kept: 'effect' | 'none'
    abilityEnchantmentIds: string[]
  }[]
}

type TEntry = {
  /** Id final na lista. */
  id: string
  /** Conteúdo sem `holder`, para comparar iguais. */
  key: string
  ability: TRecord
  roles: Set<TRole>
  /** Alguma carta publicada a usa. */
  published: boolean
}

type TCardFile = {
  collectionId: string
  file: string
  cards: TRecord[]
  changed: boolean
}

function isRecord(value: unknown): value is TRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function exists(path: string): Promise<boolean> {
  return (await stat(path).catch(() => null)) !== null
}

async function readJsonArray(path: string): Promise<TRecord[]> {
  const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
  if (!Array.isArray(parsed)) throw new Error(`${path}: esperada uma lista.`)
  return parsed.filter(isRecord)
}

async function writeJson(path: string, value: unknown): Promise<void> {
  const tmp = `${path}.tmp`
  await writeFile(tmp, formatContentJson(value), 'utf8')
  await rename(tmp, path)
}

/** Troca `abilities` por `abilityIds` na mesma posição da chave. */
function replaceAbilitiesKey(
  record: TRecord,
  abilityIds: string[],
  legacy: unknown[]
): TRecord {
  const result: TRecord = {}
  for (const [key, value] of Object.entries(record)) {
    if (key === 'abilities') {
      result.abilityIds = abilityIds
      if (legacy.length > 0) result.abilities = legacy
    } else {
      result[key] = value
    }
  }
  return result
}

class Migration {
  readonly entries: TEntry[] = []
  readonly renames: (TAbilityRename & { collectionId: string })[] = []
  readonly notConverted: TAbilityMigrationReport['notConverted'] = []
  readonly splits: TAbilityMigrationReport['splitEnchantments'] = []
  private readonly usedIds = new Set<string>()
  private readonly byBase = new Map<string, TEntry[]>()

  constructor(existing: readonly TRecord[]) {
    for (const stored of existing) {
      const ability = stored.ability
      if (isRecord(ability) && typeof ability.id === 'string') {
        this.usedIds.add(ability.id)
      }
    }
  }

  /** Une iguais; mesmo id com conteúdo diferente ganha `-2`, `-3`... */
  register(
    ability: TRecord,
    id: string,
    role: TRole,
    published: boolean
  ): TEntry {
    const key = JSON.stringify(ability)
    const same = this.byBase.get(id) ?? []
    const found = same.find((entry) => entry.key === key)
    if (found) {
      found.roles.add(role)
      found.published ||= published
      return found
    }
    let finalId = id
    let n = Math.max(2, same.length + 1)
    while (this.usedIds.has(finalId)) {
      finalId = `${id}-${n}`
      n += 1
    }
    this.usedIds.add(finalId)
    const entry: TEntry = {
      id: finalId,
      key,
      ability: { ...ability, id: finalId },
      roles: new Set([role]),
      published,
    }
    this.entries.push(entry)
    this.byBase.set(id, [...same, entry])
    return entry
  }
}

type TContext = {
  migration: Migration
  collectionId: string
  cardId: string
  published: boolean
  changed: boolean
}

/** `abilities` do bloco → `abilityIds`; devolve o bloco novo ou `null` se nada a migrar. */
function migrateBlock(
  record: TRecord,
  role: TRole,
  context: TContext
): TRecord | null {
  const { abilities } = record
  if (!Array.isArray(abilities)) return null
  const ids: string[] = []
  const leftInline: unknown[] = []
  const renamed = new Map<string, string>()
  abilities.forEach((raw, index) => {
    const name = isRecord(raw) && typeof raw.name === 'string' ? raw.name : null
    if (!isRecord(raw) || typeof raw.id !== 'string') {
      context.migration.notConverted.push({
        collectionId: context.collectionId,
        cardId: context.cardId,
        index,
        name,
        reason: 'legacy',
      })
      leftInline.push(raw)
      return
    }
    // O formato da lista (REQ-259) preenche o que faltava, como na leitura.
    const parsed = libraryAbilitySchema.safeParse({
      ...raw,
      holder: 'both',
      equipmentRestriction: {
        slots: [],
        tags: [],
        classes: [],
        specializations: [],
        rarities: [],
      },
    })
    if (!parsed.success) {
      context.migration.notConverted.push({
        collectionId: context.collectionId,
        cardId: context.cardId,
        index,
        name,
        reason: 'invalid',
        message: parsed.error.issues
          .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
          .join('; '),
      })
      leftInline.push(raw)
      return
    }
    const {
      holder: _holder,
      equipmentRestriction: _restriction,
      ...content
    } = parsed.data
    void _holder
    void _restriction
    const entry = context.migration.register(
      content,
      raw.id,
      role,
      context.published
    )
    if (entry.id !== raw.id) {
      renamed.set(raw.id, entry.id)
      context.migration.renames.push({
        collectionId: context.collectionId,
        cardId: context.cardId,
        oldId: raw.id,
        newId: entry.id,
      })
    }
    ids.push(entry.id)
  })
  if (ids.length === 0 && leftInline.length === abilities.length) {
    return abilities.length === 0 ? replaceAbilitiesKey(record, [], []) : null
  }

  let next = replaceAbilitiesKey(record, ids, leftInline)
  const combatRules = next.combatRules
  if (isRecord(combatRules) && Array.isArray(combatRules.preferredAbilityIds)) {
    next = {
      ...next,
      combatRules: {
        ...combatRules,
        preferredAbilityIds: combatRules.preferredAbilityIds.map((id) =>
          typeof id === 'string' ? (renamed.get(id) ?? id) : id
        ),
      },
    }
  }
  return next
}

function migrateEnemies(enemies: unknown, context: TContext): TRecord[] | null {
  if (!Array.isArray(enemies)) return null
  let changed = false
  const next = enemies.map((enemy) => {
    if (!isRecord(enemy)) return enemy
    const migrated = migrateBlock(enemy, 'enemy', context)
    if (migrated) changed = true
    return migrated ?? enemy
  })
  return changed ? (next as TRecord[]) : null
}

/** Passo 4: o `effect` do ferreiro com habilidades dá um `ability` por habilidade. */
function migrateEnchantments(
  enchantments: unknown,
  context: TContext
): unknown[] | null {
  if (!Array.isArray(enchantments)) return null
  const taken = new Set(
    enchantments.flatMap((e) =>
      isRecord(e) && typeof e.id === 'string' ? [e.id] : []
    )
  )
  let changed = false
  const next: unknown[] = []
  for (const enchantment of enchantments) {
    if (
      !isRecord(enchantment) ||
      enchantment.kind !== 'effect' ||
      !Object.hasOwn(enchantment, 'abilities')
    ) {
      next.push(enchantment)
      continue
    }
    const { abilities, ...rest } = enchantment
    const block = migrateBlock({ abilities }, 'player', context)
    if (!block) {
      next.push(enchantment)
      continue
    }
    changed = true
    const ids = Array.isArray(block?.abilityIds)
      ? (block.abilityIds as string[])
      : []
    const effects = Array.isArray(enchantment.effects)
      ? enchantment.effects
      : []
    const baseId = String(enchantment.id)
    const names = ids.map((id) => {
      const entry = context.migration.entries.find((e) => e.id === id)
      return typeof entry?.ability.name === 'string' ? entry.ability.name : id
    })
    const created: string[] = []
    const abilityEnchantment = (
      id: string,
      name: string,
      abilityId: string
    ): TRecord => ({
      id,
      name,
      kind: 'ability',
      abilityId,
      materials: enchantment.materials,
    })
    const newId = (): string => {
      let n = 2
      while (taken.has(`${baseId}-${n}`)) n += 1
      const id = `${baseId}-${n}`
      taken.add(id)
      return id
    }
    // Só habilidades: o primeiro mantém o id; com efeitos: o `effect` fica com eles.
    const keepsEffect = effects.length > 0 || ids.length === 0
    if (keepsEffect) next.push(rest)
    ids.forEach((abilityId, index) => {
      const first = !keepsEffect && index === 0
      const id = first ? baseId : newId()
      created.push(id)
      next.push(
        abilityEnchantment(
          id,
          first ? String(enchantment.name) : names[index],
          abilityId
        )
      )
    })
    if (ids.length > 0) {
      context.migration.splits.push({
        collectionId: context.collectionId,
        cardId: context.cardId,
        enchantmentId: baseId,
        kept: keepsEffect ? 'effect' : 'none',
        abilityEnchantmentIds: created,
      })
    }
  }
  return changed ? next : null
}

function migrateCard(card: TRecord, context: TContext): TRecord {
  const set = (value: TRecord): TRecord => {
    context.changed = true
    return value
  }
  let result = card

  // Equipamento e montaria: `abilities` na raiz da carta.
  if (Array.isArray(card.abilities)) {
    const migrated = migrateBlock(card, 'player', context)
    if (migrated) result = set(migrated)
  }

  // Evento de combate: `enemies` na raiz.
  const enemies = migrateEnemies(result.enemies, context)
  if (enemies) result = set({ ...result, enemies })

  // Missão: `stages[].combat.enemies`.
  if (Array.isArray(result.stages)) {
    let changed = false
    const stages = result.stages.map((stage) => {
      if (!isRecord(stage) || !isRecord(stage.combat)) return stage
      const migrated = migrateEnemies(stage.combat.enemies, context)
      if (!migrated) return stage
      changed = true
      return { ...stage, combat: { ...stage.combat, enemies: migrated } }
    })
    if (changed) result = set({ ...result, stages })
  }

  // Dimensão: `completion.finalBoss.enemies`.
  const completion = result.completion
  if (isRecord(completion) && isRecord(completion.finalBoss)) {
    const migrated = migrateEnemies(completion.finalBoss.enemies, context)
    if (migrated) {
      result = set({
        ...result,
        completion: {
          ...completion,
          finalBoss: { ...completion.finalBoss, enemies: migrated },
        },
      })
    }
  }

  // Zona: `blacksmith.enchantments`.
  if (isRecord(result.blacksmith)) {
    const migrated = migrateEnchantments(
      result.blacksmith.enchantments,
      context
    )
    if (migrated) {
      result = set({
        ...result,
        blacksmith: { ...result.blacksmith, enchantments: migrated },
      })
    }
  }
  return result
}

/** Abre os `<tipo>.json` de cada coleção e migra; grava só o que mudou. */
export async function migrateAbilities(
  root: string,
  now: string
): Promise<TAbilityMigrationReport> {
  const abilitiesPath = join(root, ABILITIES_FILE)
  const existing = (await exists(abilitiesPath))
    ? await readJsonArray(abilitiesPath)
    : []
  const migration = new Migration(existing)

  const files: TCardFile[] = []
  const dirs = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && entry.name !== 'assets')
    .map((entry) => entry.name)
    .sort()
  for (const collectionId of dirs) {
    for (const type of CARD_TYPES) {
      const file = join(root, collectionId, `${type}.json`)
      if (!(await exists(file))) continue
      files.push({
        collectionId,
        file,
        cards: await readJsonArray(file),
        changed: false,
      })
    }
  }

  for (const entry of files) {
    entry.cards = entry.cards.map((card) => {
      const context: TContext = {
        migration,
        collectionId: entry.collectionId,
        cardId: String(card.id),
        published: card.status !== 'draft',
        changed: false,
      }
      const migrated = migrateCard(card, context)
      if (context.changed) entry.changed = true
      return migrated
    })
  }

  const changedFiles = files.filter(({ changed }) => changed)
  const report: TAbilityMigrationReport = {
    abilities: existing.length + migration.entries.length,
    changedFiles: changedFiles.map(({ file }) =>
      file.slice(root.length + 1).replaceAll('\\', '/')
    ),
    renamed: migration.renames,
    notConverted: migration.notConverted,
    splitEnchantments: migration.splits,
  }
  // Idempotente (D-210): sem habilidade escrita nas cartas, nada muda.
  if (changedFiles.length === 0) return report

  const stored = [
    ...existing,
    ...migration.entries.map((entry) => ({
      ability: libraryAbilitySchema.parse({
        ...entry.ability,
        holder: holderOf(entry.roles),
        equipmentRestriction: {
          slots: [],
          tags: [],
          classes: [],
          specializations: [],
          rarities: [],
        },
      }),
      status: entry.published ? 'published' : 'draft',
      updatedAt: now,
    })),
  ].sort((a, b) => (idOf(a) < idOf(b) ? -1 : idOf(a) > idOf(b) ? 1 : 0))

  await writeJson(abilitiesPath, stored)
  for (const entry of changedFiles) await writeJson(entry.file, entry.cards)

  const renamesPath = join(root, ABILITY_RENAMES_FILE)
  const previous = (await exists(renamesPath))
    ? await readJsonArray(renamesPath)
    : []
  await writeJson(renamesPath, [
    ...previous,
    ...migration.renames.map(({ cardId, oldId, newId }) => ({
      cardId,
      oldId,
      newId,
    })),
  ])
  await writeJson(join(root, ABILITY_MIGRATION_REPORT_FILE), report)
  return report
}

function holderOf(roles: ReadonlySet<TRole>): TAbilityHolder {
  if (roles.has('player') && roles.has('enemy')) return 'both'
  return roles.has('enemy') ? 'enemy' : 'player'
}

function idOf(entry: unknown): string {
  return isRecord(entry) && isRecord(entry.ability)
    ? String(entry.ability.id)
    : ''
}

/** Texto do relatório para o terminal (pt-BR). */
export function formatAbilityMigrationReport(
  report: TAbilityMigrationReport
): string {
  if (report.changedFiles.length === 0) {
    return 'Nada a migrar: nenhuma habilidade escrita dentro das cartas.'
  }
  const lines = [
    `Migração concluída: ${report.abilities} habilidade(s) na lista; ${report.changedFiles.length} arquivo(s) de cartas alterado(s).`,
    ...report.changedFiles.map((file) => `  - ${file}`),
    `Renomeadas (mesmo id, conteúdo diferente): ${report.renamed.length}`,
    ...report.renamed.map(
      ({ collectionId, cardId, oldId, newId }) =>
        `  - ${collectionId} | ${cardId}: ${oldId} -> ${newId}`
    ),
    `Não convertidas (ficam na carta; reescreva): ${report.notConverted.length}`,
    ...report.notConverted.map(
      ({ collectionId, cardId, index, name, reason, message }) =>
        `  - ${collectionId} | ${cardId} | abilities[${index}] ${name ?? ''} (${reason})${message ? `: ${message}` : ''}`
    ),
    `Encantamentos do ferreiro divididos: ${report.splitEnchantments.length}`,
    ...report.splitEnchantments.map(
      ({ collectionId, cardId, enchantmentId, kept, abilityEnchantmentIds }) =>
        `  - ${collectionId} | ${cardId} | ${enchantmentId} (${kept === 'effect' ? 'mantém o effect' : 'sem effect'}) -> ${abilityEnchantmentIds.join(', ')}`
    ),
  ]
  return lines.join('\n')
}
