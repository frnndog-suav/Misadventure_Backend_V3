import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { AssetStorage, THUMBNAILS_PREFIX } from '@/core/ports/asset-storage'

import { ASSETS_DIR } from './asset-paths'

/**
 * Arquivos de imagem em `CONTENT_DIR/assets/<id>` (D-168). O `nginx` serve a
 * mesma pasta, só leitura (D-167). Id com separador de caminho é recusado,
 * exceto `thumbs/<arquivo>` (miniaturas, D-188 b).
 */
export class FileAssetStorage extends AssetStorage {
  private readonly dir: string

  constructor(root: string) {
    super()
    this.dir = join(root, ASSETS_DIR)
  }

  private pathOf(id: string): string {
    const name = id.startsWith(THUMBNAILS_PREFIX)
      ? id.slice(THUMBNAILS_PREFIX.length)
      : id
    if (name === '' || name === '..' || /[\\/]/.test(name)) {
      throw new Error(`Id de asset inválido: "${id}".`)
    }
    return join(this.dir, id)
  }

  async put(id: string, bytes: Uint8Array): Promise<void> {
    const path = this.pathOf(id)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, bytes)
  }

  async get(id: string): Promise<Uint8Array | null> {
    const path = this.pathOf(id)
    try {
      return await readFile(path)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }

  async delete(id: string): Promise<void> {
    await rm(this.pathOf(id), { force: true })
  }

  async exists(id: string): Promise<boolean> {
    const path = this.pathOf(id)
    return (await stat(path).catch(() => null)) !== null
  }
}
