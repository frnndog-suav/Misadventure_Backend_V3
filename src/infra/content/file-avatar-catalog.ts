import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

import {
  AvatarCatalog,
  type TAvatarOption,
} from '@/domain/catalog/application/repositories/avatar-catalog'

import type { TContentProblem } from './load-content'

export const AVATARS_FILE = 'avatars.json'

const avatarListSchema = z.array(
  z.object({ id: z.string().min(1), name: z.string().min(1) })
)

export type TLoadAvatarsResult =
  | { ok: true; avatars: TAvatarOption[] }
  | { ok: false; problems: TContentProblem[] }

/**
 * Lê `CONTENT_DIR/avatars.json` (REQ-201, D-166 a). Sem o arquivo: lista
 * vazia. Arquivo malformado: problema, e o boot falha como conteúdo inválido.
 */
export async function loadAvatars(root: string): Promise<TLoadAvatarsResult> {
  const file = join(root, AVATARS_FILE).replaceAll(String.fromCharCode(92), '/')
  let raw: string
  try {
    raw = await readFile(join(root, AVATARS_FILE), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ok: true, avatars: [] }
    }
    throw error
  }

  const fail = (message: string): TLoadAvatarsResult => ({
    ok: false,
    problems: [{ file, cardId: null, field: null, message }],
  })

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return fail('JSON inválido.')
  }

  const parsed = avatarListSchema.safeParse(json)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return fail(
      `Galeria inválida: esperado uma lista de { id, name } com textos não vazios${
        issue && issue.path.length > 0 ? ` (em ${issue.path.join('.')})` : ''
      }.`
    )
  }

  const seen = new Set<string>()
  for (const { id } of parsed.data) {
    if (seen.has(id)) return fail(`Id de avatar repetido: "${id}".`)
    seen.add(id)
  }
  return { ok: true, avatars: parsed.data }
}

export class FileAvatarCatalog extends AvatarCatalog {
  constructor(private readonly avatars: TAvatarOption[]) {
    super()
  }

  async list(): Promise<TAvatarOption[]> {
    return this.avatars.map(({ id, name }) => ({ id, name }))
  }
}
