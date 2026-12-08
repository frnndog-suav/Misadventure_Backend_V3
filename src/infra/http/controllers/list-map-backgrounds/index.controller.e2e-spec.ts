import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

const RED = 'test/fixtures/assets/red-4x2.png'
const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const BLUE = 'test/fixtures/assets/blue-1x1.webp'
const BLUE_ID =
  '86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp'
const URL_BASE = 'http://localhost:8080/assets'

describe('GET /player/map-backgrounds (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()

  it('REQ-234: capa da coleção com Dimensão primeiro, depois o fundo enviado', async () => {
    await request(server())
      .post('/lab/content/assets')
      .attach('file', RED)
      .expect(201)
    await request(server())
      .patch('/lab/content/collections/fixture')
      .send({ coverAssetId: RED_ID })
      .expect(200)
    const uploaded = await request(server())
      .post('/player/map-backgrounds')
      .attach('file', BLUE)
      .expect(201)

    const response = await request(server()).get('/player/map-backgrounds')

    expect(response.status).toBe(200)
    expect(response.body).toEqual([
      {
        id: 'cover-fixture',
        origin: 'collectionCover',
        name: 'Coleção de Teste',
        imageUrl: `${URL_BASE}/${RED_ID}`,
        thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
        ownerId: null,
      },
      {
        id: uploaded.body.id,
        origin: 'uploaded',
        name: 'Imagem enviada',
        imageUrl: `${URL_BASE}/${BLUE_ID}`,
        thumbnailUrl: `${URL_BASE}/thumbs/${BLUE_ID}.webp`,
        ownerId: null,
      },
    ])
  })
})
