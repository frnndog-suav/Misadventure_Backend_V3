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

describe('GET/PUT /player/preferences (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await request(ctx.app.getHttpServer())
      .put('/player/preferences')
      .send({ mapBackgroundId: null })
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()

  it('REQ-235: sem escolha e sem capas, mapBackgroundUrl é null', async () => {
    await request(server())
      .put('/player/preferences')
      .send({ mapBackgroundId: null })
      .expect(200)

    const response = await request(server()).get('/player/preferences')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      mapBackgroundId: null,
      mapBackgroundUrl: null,
    })
  })

  it('REQ-235: padrão = capa da coleção mais recente; escolher fundo enviado, voltar ao padrão', async () => {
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

    const standard = await request(server()).get('/player/preferences')
    expect(standard.body).toEqual({
      mapBackgroundId: null,
      mapBackgroundUrl: `${URL_BASE}/${RED_ID}`,
    })

    const chosen = await request(server())
      .put('/player/preferences')
      .send({ mapBackgroundId: uploaded.body.id })
    expect(chosen.status).toBe(200)
    expect(chosen.body).toEqual({
      mapBackgroundId: uploaded.body.id,
      mapBackgroundUrl: `${URL_BASE}/${BLUE_ID}`,
    })
    const read = await request(server()).get('/player/preferences')
    expect(read.body).toEqual(chosen.body)

    const reset = await request(server())
      .put('/player/preferences')
      .send({ mapBackgroundId: null })
    expect(reset.status).toBe(200)
    expect(reset.body).toEqual(standard.body)
  })

  it('REQ-235: id desconhecido → 400 PREFERENCES_INVALID e a escolha anterior fica', async () => {
    const chosen = await request(server())
      .put('/player/preferences')
      .send({ mapBackgroundId: 'cover-fixture' })
      .expect(200)

    const response = await request(server())
      .put('/player/preferences')
      .send({ mapBackgroundId: 'nope' })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      error: {
        code: 'PREFERENCES_INVALID',
        message: 'Preferências inválidas.',
        details: { field: 'mapBackgroundId', reason: 'unknownMapBackground' },
      },
    })
    const read = await request(server()).get('/player/preferences')
    expect(read.body).toEqual(chosen.body)
  })

  it('REQ-235: valor que não é texto nem null → 400 notString', async () => {
    const response = await request(server())
      .put('/player/preferences')
      .send({ mapBackgroundId: 3 })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      error: {
        code: 'PREFERENCES_INVALID',
        message: 'Preferências inválidas.',
        details: { field: 'mapBackgroundId', reason: 'notString' },
      },
    })
  })
})
