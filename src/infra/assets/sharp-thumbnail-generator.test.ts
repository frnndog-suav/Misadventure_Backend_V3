import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

import { SharpThumbnailGenerator } from './sharp-thumbnail-generator'

const generator = new SharpThumbnailGenerator()

const image = (width: number, height: number, format: 'png' | 'jpeg') => {
  const base = sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 200, g: 50, b: 50 },
    },
  })
  return (format === 'png' ? base.png() : base.jpeg()).toBuffer()
}

describe('SharpThumbnailGenerator (REQ-236)', () => {
  it('REQ-236: PNG 848×1264 → WebP com 384 px de altura e a mesma proporção', async () => {
    const thumbnail = await generator.generate(await image(848, 1264, 'png'))

    const meta = await sharp(thumbnail ?? new Uint8Array()).metadata()
    expect(meta.format).toBe('webp')
    expect(meta.height).toBe(384)
    expect(meta.width).toBe(Math.round((848 * 384) / 1264))
  })

  it('REQ-236: imagem larga → o lado maior (largura) fica em 384 px', async () => {
    const thumbnail = await generator.generate(await image(1000, 500, 'jpeg'))

    const meta = await sharp(thumbnail ?? new Uint8Array()).metadata()
    expect(meta).toMatchObject({ format: 'webp', width: 384, height: 192 })
  })

  it('REQ-236: imagem menor que 384 px não é ampliada', async () => {
    const thumbnail = await generator.generate(await image(100, 50, 'png'))

    const meta = await sharp(thumbnail ?? new Uint8Array()).metadata()
    expect(meta).toMatchObject({ format: 'webp', width: 100, height: 50 })
  })

  it('REQ-236: bytes que não são uma imagem legível → null', async () => {
    expect(
      await generator.generate(new TextEncoder().encode('texto'))
    ).toBeNull()
    expect(await generator.generate(new Uint8Array())).toBeNull()
  })
})
