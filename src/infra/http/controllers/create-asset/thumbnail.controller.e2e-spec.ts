import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { makePng } from '../../../../../test/factories/make-image'

const URL_BASE = 'http://localhost:8080/assets'

// Usa o `sharp` de verdade (REQ-236): os outros e2e usam o fake.
describe('Miniaturas no upload (e2e, FEAT-40)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  let png: Buffer

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp(undefined, { realThumbnails: true })
    png = await sharp({
      create: {
        width: 848,
        height: 1264,
        channels: 3,
        background: { r: 180, g: 40, b: 40 },
      },
    })
      .png()
      .toBuffer()
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()
  const thumbFile = (id: string) =>
    join(ctx.root, 'assets', 'thumbs', `${id}.webp`)

  it('REQ-236 / REQ-237: PNG 848×1264 → 201 com thumbnailUrl; a miniatura gravada é WebP com 384 px de altura', async () => {
    const response = await request(server())
      .post('/lab/content/assets')
      .attach('file', png, 'arte.png')

    expect(response.status).toBe(201)
    const id = response.body.id as string
    expect(response.body.url).toBe(`${URL_BASE}/${id}`)
    expect(response.body.thumbnailUrl).toBe(`${URL_BASE}/thumbs/${id}.webp`)
    const meta = await sharp(await readFile(thumbFile(id))).metadata()
    expect(meta).toMatchObject({ format: 'webp', height: 384 })
    expect(meta.width).toBeLessThanOrEqual(384)
    expect(await readFile(join(ctx.root, 'assets', id))).toEqual(png)
  })

  it('REQ-238: sem o arquivo da miniatura, thumbnailUrl repete a url da imagem', async () => {
    const uploaded = await request(server())
      .post('/lab/content/assets')
      .attach('file', png, 'arte.png')
    const id = uploaded.body.id as string
    await rm(thumbFile(id))

    const list = await request(server()).get('/lab/content/assets')

    const asset = (
      list.body as { id: string; url: string; thumbnailUrl: string }[]
    ).find((item) => item.id === id)
    expect(asset?.thumbnailUrl).toBe(asset?.url)
  })

  it('REQ-236: arquivo com cabeçalho de PNG mas ilegível → 400 ASSET_INVALID e nada gravado', async () => {
    const before = (await request(server()).get('/lab/content/assets')).body

    const response = await request(server())
      .post('/lab/content/assets')
      .attach('file', Buffer.from(makePng(4, 2, 77)), 'quebrada.png')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('ASSET_INVALID')
    expect((await request(server()).get('/lab/content/assets')).body).toEqual(
      before
    )
  })
})
