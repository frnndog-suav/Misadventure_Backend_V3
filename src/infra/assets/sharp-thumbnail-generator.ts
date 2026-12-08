import sharp from 'sharp'

import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'

/** Lado maior da miniatura, em pixels (REQ-236, README II.6). */
export const THUMBNAIL_MAX_SIDE = 384

/**
 * Adaptador `sharp` da porta (D-188 a): WebP com o lado maior em até 384 px,
 * proporção mantida e sem ampliar. `rotate()` aplica a orientação EXIF para a
 * miniatura sair como o navegador mostra a original. Imagem ilegível → `null`.
 */
export class SharpThumbnailGenerator extends ThumbnailGenerator {
  async generate(bytes: Uint8Array): Promise<Uint8Array | null> {
    try {
      return await sharp(bytes)
        .rotate()
        .resize({
          width: THUMBNAIL_MAX_SIDE,
          height: THUMBNAIL_MAX_SIDE,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer()
    } catch {
      return null
    }
  }
}
