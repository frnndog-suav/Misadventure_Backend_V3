import { access, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

const RED = 'test/fixtures/assets/red-4x2.png'
const BLUE = 'test/fixtures/assets/blue-1x1.webp'
const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const URL_BASE = 'http://localhost:8080/assets'

describe('POST /lab/content/assets (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp((root) =>
      writeFile(join(root, 'assets.json'), '[]')
    )
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()
  const listIds = async (): Promise<string[]> =>
    (
      (await request(server()).get('/lab/content/assets')).body as {
        id: string
      }[]
    ).map((asset) => asset.id)

  it('REQ-206: PNG válido → 201 com id, url e dimensões; arquivo e assets.json gravados', async () => {
    const response = await request(server())
      .post('/lab/content/assets')
      .attach('file', RED)

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: RED_ID,
      nickname: null,
      originAlias: null,
      originId: null,
      url: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
      contentType: 'image/png',
      bytes: (await readFile(RED)).length,
      width: 4,
      height: 2,
    })
    await expect(
      access(join(ctx.root, 'assets', RED_ID))
    ).resolves.toBeUndefined()
    const catalog = JSON.parse(
      await readFile(join(ctx.root, 'assets.json'), 'utf8')
    ) as { id: string }[]
    expect(catalog.map((asset) => asset.id)).toEqual([RED_ID])
  })

  it('REQ-206: o mesmo arquivo de novo → 201 com o mesmo corpo, sem duplicar', async () => {
    const first = await request(server())
      .post('/lab/content/assets')
      .attach('file', RED)
    const second = await request(server())
      .post('/lab/content/assets')
      .attach('file', RED)

    expect(second.status).toBe(201)
    expect(second.body).toEqual(first.body)
    expect(await listIds()).toEqual([RED_ID])
  })

  it('REQ-206: WebP válido → 201 com extensão webp', async () => {
    const response = await request(server())
      .post('/lab/content/assets')
      .attach('file', BLUE)

    expect(response.status).toBe(201)
    expect(response.body.id).toMatch(/^[0-9a-f]{64}\.webp$/)
    expect(response.body).toMatchObject({
      contentType: 'image/webp',
      width: 1,
      height: 1,
    })
  })

  it('REQ-206: texto com extensão .png → 400 ASSET_INVALID e nada é gravado', async () => {
    const before = await listIds()

    const response = await request(server())
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/fake.png')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      error: {
        code: 'ASSET_INVALID',
        message: 'Envie uma imagem PNG, JPEG ou WebP.',
      },
    })
    expect(await listIds()).toEqual(before)
  })

  it('REQ-206: SVG com Content-Type de imagem → 400 ASSET_INVALID', async () => {
    const response = await request(server())
      .post('/lab/content/assets')
      .attach(
        'file',
        Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
        {
          filename: 'x.png',
          contentType: 'image/png',
        }
      )

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('ASSET_INVALID')
  })

  it('REQ-206: sem o campo file → 400 ASSET_INVALID', async () => {
    const noFile = await request(server())
      .post('/lab/content/assets')
      .field('other', 'x')
    const json = await request(server())
      .post('/lab/content/assets')
      .send({ file: 'x' })
    const wrongField = await request(server())
      .post('/lab/content/assets')
      .attach('image', RED)

    for (const response of [noFile, json, wrongField]) {
      expect(response.status).toBe(400)
      expect(response.body).toEqual({
        error: {
          code: 'ASSET_INVALID',
          message: 'Envie uma imagem PNG, JPEG ou WebP.',
        },
      })
    }
  })

  it('REQ-206: acima de 2 MB → 413 ASSET_TOO_LARGE e nada é gravado', async () => {
    const before = await listIds()

    const response = await request(server())
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/big.png')

    expect(response.status).toBe(413)
    expect(response.body).toEqual({
      error: { code: 'ASSET_TOO_LARGE', message: 'A imagem passa de 2 MB.' },
    })
    expect(await listIds()).toEqual(before)
  })
})
