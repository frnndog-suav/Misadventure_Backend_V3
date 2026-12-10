import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

import type { TContentProblem } from '../content/load-content'
import { ASSETS_FILE } from './asset-paths'

const assetListSchema = z.array(
  z
    .object({
      id: z.string().min(1),
      nickname: z.string().nullable().default(null),
      originAlias: z.string().min(1).nullable().default(null),
      originId: z.string().min(1).nullable().default(null),
      contentType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
      bytes: z.number().int().positive(),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .refine(
      ({ originAlias, originId }) =>
        (originAlias === null) === (originId === null)
    )
)

export type TLoadAssetsResult =
  { ok: true; assets: TAsset[] } | { ok: false; problems: TContentProblem[] }

const byId = (a: TAsset, b: TAsset): number =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0

/**
 * Lê `CONTENT_DIR/assets.json` (D-168). Sem o arquivo: catálogo vazio.
 * Malformado: problema, e o boot falha como conteúdo inválido (como D-166 a).
 */
export async function loadAssets(root: string): Promise<TLoadAssetsResult> {
  const file = join(root, ASSETS_FILE).replaceAll(String.fromCharCode(92), '/')
  let raw: string
  try {
    raw = await readFile(join(root, ASSETS_FILE), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ok: true, assets: [] }
    }
    throw error
  }

  const fail = (message: string): TLoadAssetsResult => ({
    ok: false,
    problems: [{ file, cardId: null, field: null, message }],
  })

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return fail('JSON inválido.')
  }

  const parsed = assetListSchema.safeParse(json)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return fail(
      `Catálogo de imagens inválido: esperado uma lista de { id, contentType, bytes, width, height }${
        issue && issue.path.length > 0 ? ` (em ${issue.path.join('.')})` : ''
      }.`
    )
  }

  const seen = new Set<string>()
  for (const { id } of parsed.data) {
    if (seen.has(id)) return fail(`Id de imagem repetido: "${id}".`)
    seen.add(id)
  }
  return { ok: true, assets: [...parsed.data].sort(byId) }
}

/**
 * Metadados das imagens em `CONTENT_DIR/assets.json`, em ordem de `id`. Depois
 * do boot a memória é a fonte; cada mudança passa por uma fila única, grava o
 * arquivo (por um temporário, depois `rename`) e só então troca a memória.
 */
export class FileAssetCatalog extends AssetCatalog {
  private assets: readonly TAsset[]
  private queue: Promise<void> = Promise.resolve()

  constructor(
    private readonly root: string,
    assets: readonly TAsset[]
  ) {
    super()
    this.assets = [...assets].sort(byId)
  }

  async list(): Promise<TAsset[]> {
    return this.assets.map((asset) => ({ ...asset }))
  }

  async find(id: string): Promise<TAsset | null> {
    const asset = this.assets.find((a) => a.id === id)
    return asset ? { ...asset } : null
  }

  async save(asset: TAsset): Promise<TAsset> {
    const next = await this.mutate((assets) =>
      assets.some((a) => a.id === asset.id)
        ? assets
        : [...assets, { ...asset }].sort(byId)
    )
    return { ...(next.find((a) => a.id === asset.id) ?? asset) }
  }

  async updateNickname(
    id: string,
    nickname: string | null
  ): Promise<TAsset | null> {
    const next = await this.mutate((assets) =>
      assets.some((a) => a.id === id)
        ? assets.map((a) => (a.id === id ? { ...a, nickname } : a))
        : assets
    )
    const asset = next.find((a) => a.id === id)
    return asset ? { ...asset } : null
  }

  async delete(id: string): Promise<void> {
    await this.mutate((assets) => assets.filter((a) => a.id !== id))
  }

  private mutate(
    change: (assets: readonly TAsset[]) => readonly TAsset[]
  ): Promise<readonly TAsset[]> {
    const run = this.queue.then(async () => {
      const next = change(this.assets)
      if (next === this.assets) return next
      const target = join(this.root, ASSETS_FILE)
      const temporary = `${target}.tmp`
      await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
      await rename(temporary, target)
      this.assets = next
      return next
    })
    this.queue = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }
}
