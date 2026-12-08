import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { thumbnailId } from '@/core/ports/asset-storage'

import { ASSETS_DIR } from './asset-paths'

/** URLs públicas das imagens, como os presenters as montam (REQ-208, REQ-237). */
export interface TAssetUrls {
  image(assetId: string): string
  /** Miniatura; repete `image` enquanto ela não existe (REQ-238). */
  thumbnail(assetId: string): string
}

/**
 * D-195 b. `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final). A existência da
 * miniatura é conferida no disco a cada chamada, para que as geradas pelo
 * comando `assets:thumbnails` (outro processo) valham sem reiniciar o servidor.
 */
export class AssetUrls implements TAssetUrls {
  private readonly dir: string

  constructor(
    private readonly publicUrl: string,
    root: string
  ) {
    this.dir = join(root, ASSETS_DIR)
  }

  image(assetId: string): string {
    return `${this.publicUrl}/${assetId}`
  }

  thumbnail(assetId: string): string {
    const id = thumbnailId(assetId)
    return existsSync(join(this.dir, id))
      ? `${this.publicUrl}/${id}`
      : this.image(assetId)
  }
}
