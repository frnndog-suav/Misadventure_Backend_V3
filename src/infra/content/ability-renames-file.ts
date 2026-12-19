import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

import type { TAbilityRename } from '../database/drizzle/mappers/ability-renames'

import { ABILITY_RENAMES_FILE } from './abilities-file'

const renamesSchema = z.array(
  z.strictObject({
    cardId: z.string().min(1),
    oldId: z.string().min(1),
    newId: z.string().min(1),
  })
)

/**
 * Tabela de renomeações gravada pela migração da FEAT-43 (D-209 b,
 * `CONTENT_DIR/ability-renames.json`). Sem o arquivo: nenhuma. Arquivo
 * malformado derruba o boot.
 */
export async function loadAbilityRenames(
  root: string
): Promise<TAbilityRename[]> {
  let raw: string
  try {
    raw = await readFile(join(root, ABILITY_RENAMES_FILE), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
  const parsed = renamesSchema.safeParse(JSON.parse(raw))
  if (!parsed.success) {
    throw new Error(`${ABILITY_RENAMES_FILE} inválido: ${parsed.error.message}`)
  }
  return parsed.data
}
