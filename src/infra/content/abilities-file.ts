import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

import {
  CONTENT_STATUSES,
  type TContentStatus,
} from '@/domain/catalog/enterprise/value-objects/content'
import type { TStoredAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

import { libraryAbilitySchema } from './card-schemas'
import type { TContentProblem } from './load-content'
import { zodLocale } from './zod-card-input-parser'

/** A lista global de habilidades, na raiz do conteúdo e fora das coleções (D-207). */
export const ABILITIES_FILE = 'abilities.json'

/** Tabela de renomeações e relatório da migração da FEAT-43 (D-209, D-210), também na raiz. */
export const ABILITY_RENAMES_FILE = 'ability-renames.json'
export const ABILITY_MIGRATION_REPORT_FILE = 'ability-migration-report.json'

const abilitiesFileSchema = z.array(
  z.strictObject({
    ability: libraryAbilitySchema,
    status: z.enum(CONTENT_STATUSES),
    updatedAt: z.string().min(1),
  })
)

export type TLoadAbilitiesResult =
  | { ok: true; abilities: TStoredAbility[] }
  | { ok: false; problems: TContentProblem[] }

/**
 * Lê `CONTENT_DIR/abilities.json` (D-207). Sem o arquivo: lista vazia. Arquivo
 * malformado ou com id repetido: problema, e o boot falha como conteúdo inválido.
 */
export async function loadAbilities(
  root: string
): Promise<TLoadAbilitiesResult> {
  const file = join(root, ABILITIES_FILE).replaceAll('\\', '/')
  let raw: string
  try {
    raw = await readFile(join(root, ABILITIES_FILE), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ok: true, abilities: [] }
    }
    throw error
  }

  const fail = (
    field: string | null,
    message: string
  ): TLoadAbilitiesResult => ({
    ok: false,
    problems: [{ file, cardId: null, field, message }],
  })

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return fail(null, 'JSON inválido.')
  }
  const parsed = abilitiesFileSchema.safeParse(json, { error: zodLocale })
  if (!parsed.success) {
    return {
      ok: false,
      problems: parsed.error.issues.map((issue) => ({
        file,
        cardId: null,
        field: issue.path.map(String).join('.') || null,
        message: issue.message,
      })),
    }
  }

  const seen = new Set<string>()
  for (const { ability } of parsed.data) {
    if (seen.has(ability.id)) {
      return fail(ability.id, `Id de habilidade repetido: "${ability.id}".`)
    }
    seen.add(ability.id)
  }
  return { ok: true, abilities: parsed.data as TStoredAbility[] }
}

/** Item no arquivo (D-207): habilidade, situação e instante da última mudança. */
export function fileAbility(entry: TStoredAbility): {
  ability: TStoredAbility['ability']
  status: TContentStatus
  updatedAt: string
} {
  return {
    ability: entry.ability,
    status: entry.status,
    updatedAt: entry.updatedAt,
  }
}
