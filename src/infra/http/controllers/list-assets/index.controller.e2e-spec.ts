import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  BOSQUE_INPUT,
  createContentApp,
  FORCA_INPUT,
} from '../../../../../test/content-app'

const ASSETS = '/lab/content/assets'
const RED = 'test/fixtures/assets/red-4x2.png'
const BLUE = 'test/fixtures/assets/blue-1x1.webp'

describe('GET /lab/content/assets (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = 'http://localhost:8080/assets'
    ctx = await createContentApp((root) =>
      writeFile(join(root, 'assets.json'), '[]')
    )
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-207: sem imagens → 200 []; com imagens, em ordem de id', async () => {
    const server = ctx.app.getHttpServer()
    expect((await request(server).get('/lab/content/assets')).body).toEqual([])

    await request(server)
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/red-4x2.png')
    await request(server)
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/blue-1x1.webp')

    const response = await request(server).get('/lab/content/assets')

    expect(response.status).toBe(200)
    expect(response.body.map((a: { id: string }) => a.id)).toEqual([
      '86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp',
      'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png',
    ])
    expect(response.body[0]).toEqual({
      id: '86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp',
      url: 'http://localhost:8080/assets/86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp',
      thumbnailUrl:
        'http://localhost:8080/assets/thumbs/86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp.webp',
      contentType: 'image/webp',
      bytes: 34,
      width: 1,
      height: 1,
      nickname: null,
      originAlias: null,
      originId: null,
    })
    for (const { id } of response.body as { id: string }[]) {
      await request(server).delete(`${ASSETS}/${id}`).expect(204)
    }
  })

  it.each(['', 'other', 'linkedCards&include=linkedCards'])(
    'REQ-215: rejeita include inválido (%s)',
    async (include) => {
      const response = await request(ctx.app.getHttpServer())
        .get(`${ASSETS}?include=${include}`)
        .expect(400)
      expect(response.body.error).toMatchObject({
        code: 'CONTENT_INVALID',
        details: { fields: [{ path: 'include' }] },
      })
    }
  )

  it('REQ-214 e REQ-215: preserva apelidos e consulta vínculos após mutações', async () => {
    const api = request(ctx.app.getHttpServer())
    const uploaded = await api.post(ASSETS).attach('file', RED).expect(201)
    const { id } = uploaded.body as { id: string }
    expect(uploaded.body.nickname).toBeNull()
    const blue = await api.post(ASSETS).attach('file', BLUE).expect(201)
    const edit = `${ASSETS}/${id}`
    const nickname = '🌲'.repeat(80)

    for (const body of [
      {},
      { nickname: 1 },
      { nickname: ' ' },
      { nickname: nickname + '🌲' },
    ]) {
      const response = await api.patch(edit).send(body).expect(400)
      expect(response.body.error).toMatchObject({
        code: 'CONTENT_INVALID',
        details: { fields: [{ path: 'nickname' }] },
      })
    }
    const missing = await api
      .patch(`${ASSETS}/missing.png`)
      .send({ nickname })
      .expect(404)
    expect(missing.body.error.code).toBe('ASSET_NOT_FOUND')
    await api
      .patch(edit)
      .send({ nickname: `  ${nickname}  ` })
      .expect(200)
    await api.patch(`${ASSETS}/${blue.body.id}`).send({ nickname }).expect(200)
    const duplicate = await api.post(ASSETS).attach('file', RED).expect(201)
    expect(duplicate.body.nickname).toBe(nickname)

    const cards = '/lab/content/collections/bosque/cards'
    const card = (slug: string) => `/lab/content/cards/bosque.${slug}`
    const expanded = () => api.get(`${ASSETS}?include=linkedCards`).expect(200)
    await api.post('/lab/content/collections').send(BOSQUE_INPUT).expect(201)
    await api
      .post(cards)
      .send({ ...FORCA_INPUT, slug: 'z', artAssetId: id })
      .expect(201)
    await api
      .post(cards)
      .send({ ...FORCA_INPUT, slug: 'a', name: 'Publicada', artAssetId: id })
      .expect(201)
    await api.post(`${card('a')}/publish`).expect(200)
    expect((await expanded()).body).toMatchObject([
      { id: blue.body.id, linkedCards: [] },
      {
        id,
        nickname,
        linkedCards: [
          { cardId: 'bosque.a', name: 'Publicada' },
          { cardId: 'bosque.z', name: FORCA_INPUT.name },
        ],
      },
    ])
    const exported = await api
      .get('/lab/content/collections/bosque/export')
      .expect(200)
    expect(exported.body.assets[0]).not.toHaveProperty('nickname')
    await api
      .put(card('z'))
      .send({ ...FORCA_INPUT, slug: 'z', artAssetId: null })
      .expect(200)
    await api.delete(card('a')).expect(204)
    expect((await expanded()).body[1].linkedCards).toEqual([])
    await api
      .post('/lab/content/import?replace=true')
      .send(exported.body)
      .expect(201)
    expect((await expanded()).body[1]).toMatchObject({
      nickname,
      linkedCards: [
        { cardId: 'bosque.a', name: 'Publicada' },
        { cardId: 'bosque.z', name: FORCA_INPUT.name },
      ],
    })
    await api.patch(edit).send({ nickname: null }).expect(200)
    expect((await expanded()).body[1]).toMatchObject({
      nickname: null,
      originAlias: null,
      originId: null,
      linkedCards: [expect.any(Object), expect.any(Object)],
    })
    expect((await api.get(ASSETS).expect(200)).body[1]).not.toHaveProperty(
      'linkedCards'
    )
    await api.delete('/lab/content/collections/bosque').expect(204)
    await api.delete(edit).expect(204)
    await api
      .post('/lab/content/import?replace=true')
      .send(exported.body)
      .expect(201)
    expect((await expanded()).body[1].nickname).toBeNull()
  })
})
