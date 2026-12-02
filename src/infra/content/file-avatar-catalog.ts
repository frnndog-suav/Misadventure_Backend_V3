import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

import {
  AvatarCatalog,
  type TAvatarOption,
} from '@/domain/catalog/application/repositories/avatar-catalog'

import type { TContentProblem } from './load-content'

export const AVATARS_FILE = 'avatars.json'

const avatarListSchema = z.array(
  z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    assetId: z.string().min(1).nullable().optional(),
  })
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
      `Galeria inválida: esperado uma lista de { id, name, assetId? } com textos não vazios${
        issue && issue.path.length > 0 ? ` (em ${issue.path.join('.')})` : ''
      }.`
    )
  }

  const seen = new Set<string>()
  for (const { id } of parsed.data) {
    if (seen.has(id)) return fail(`Id de avatar repetido: "${id}".`)
    seen.add(id)
  }
  return {
    ok: true,
    avatars: parsed.data.map(({ id, name, assetId }) => ({
      id,
      name,
      assetId: assetId ?? null,
    })),
  }
}

/**
 * Galeria em `CONTENT_DIR/avatars.json`, na ordem do arquivo. Depois do boot a
 * memória é a fonte; cada mudança passa por uma fila única, grava o arquivo
 * (por um temporário, depois `rename`) e só então troca a memória (D-177).
 */
export class FileAvatarCatalog extends AvatarCatalog {
  private avatars: readonly TAvatarOption[]
  private queue: Promise<void> = Promise.resolve()

  constructor(
    private readonly root: string,
    avatars: readonly TAvatarOption[]
  ) {
    super()
    this.avatars = avatars.map((avatar) => ({ ...avatar }))
  }

  async list(): Promise<TAvatarOption[]> {
    return this.avatars.map((avatar) => ({ ...avatar }))
  }

  async find(id: string): Promise<TAvatarOption | null> {
    const avatar = this.avatars.find((a) => a.id === id)
    return avatar ? { ...avatar } : null
  }

  add(avatar: TAvatarOption): Promise<void> {
    return this.mutate((avatars) => [...avatars, { ...avatar }])
  }

  replace(currentId: string, avatar: TAvatarOption): Promise<void> {
    return this.mutate((avatars) =>
      avatars.map((a) => (a.id === currentId ? { ...avatar } : a))
    )
  }

  delete(id: string): Promise<void> {
    return this.mutate((avatars) => avatars.filter((a) => a.id !== id))
  }

  private mutate(
    change: (avatars: readonly TAvatarOption[]) => TAvatarOption[]
  ): Promise<void> {
    const run = this.queue.then(async () => {
      const next = change(this.avatars)
      const target = join(this.root, AVATARS_FILE)
      const temporary = `${target}.tmp`
      await writeFile(
        temporary,
        `${JSON.stringify(next, null, 2)}
`,
        'utf8'
      )
      await rename(temporary, target)
      this.avatars = next
    })
    this.queue = run.catch(() => undefined)
    return run
  }
}
