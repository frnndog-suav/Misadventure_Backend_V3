import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { postParty, WARRIOR_BODY } from '../../../../../test/parties-e2e'

const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const URL_BASE = 'http://localhost:8080/assets'

describe('PUT /lab/content/avatars/:avatarId (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp()
    await request(ctx.app.getHttpServer())
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/red-4x2.png')
      .expect(201)
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()

  it('REQ-209: troca nome e imagem; a posição na galeria não muda', async () => {
    const response = await request(server())
      .put('/lab/content/avatars/test-avatar-a')
      .send({ id: 'test-avatar-a', name: 'Alfa', assetId: RED_ID })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      id: 'test-avatar-a',
      name: 'Alfa',
      assetId: RED_ID,
      imageUrl: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
      origin: 'gallery',
      ownerId: null,
    })
    const catalog = await request(server()).get('/catalog/avatars').expect(200)
    expect(catalog.body.map((a: { id: string }) => a.id)).toEqual([
      'test-avatar-a',
      'test-avatar-b',
    ])
  })

  it('REQ-209: avatar inexistente → 404 AVATAR_NOT_FOUND', async () => {
    const response = await request(server())
      .put('/lab/content/avatars/nope')
      .send({ id: 'nope', name: 'X', assetId: RED_ID })

    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      error: { code: 'AVATAR_NOT_FOUND', message: 'Avatar não encontrado.' },
    })
  })

  it('REQ-209: corpo inválido → 400; id de outro avatar → 409 CONTENT_ID_TAKEN', async () => {
    const invalid = await request(server())
      .put('/lab/content/avatars/test-avatar-b')
      .send({ id: 'test-avatar-b', name: '', assetId: 'nope.png' })
    expect(invalid.status).toBe(400)
    expect(invalid.body.error.code).toBe('CONTENT_INVALID')

    const taken = await request(server())
      .put('/lab/content/avatars/test-avatar-b')
      .send({ id: 'test-avatar-a', name: 'X', assetId: RED_ID })
    expect(taken.status).toBe(409)
    expect(taken.body.error.code).toBe('CONTENT_ID_TAKEN')
  })

  it('REQ-209: avatar de um save → id não muda (409 CONTENT_IN_USE); nome e imagem sim', async () => {
    await postParty(ctx.app, { ...WARRIOR_BODY, avatarId: 'test-avatar-b' })

    const rename = await request(server())
      .put('/lab/content/avatars/test-avatar-b')
      .send({ id: 'beta-nova', name: 'Beta', assetId: RED_ID })
    expect(rename.status).toBe(409)
    expect(rename.body).toEqual({
      error: {
        code: 'CONTENT_IN_USE',
        message: 'Este conteúdo é usado por algum save e não pode ser apagado.',
      },
    })

    const keep = await request(server())
      .put('/lab/content/avatars/test-avatar-b')
      .send({ id: 'test-avatar-b', name: 'Beta Nova', assetId: RED_ID })
    expect(keep.status).toBe(200)
    expect(keep.body.name).toBe('Beta Nova')

    // A imagem passou a ser de um avatar de save: não sai do servidor (REQ-207).
    const asset = await request(server()).delete(
      `/lab/content/assets/${RED_ID}`
    )
    expect(asset.status).toBe(409)
    expect(asset.body.error.code).toBe('CONTENT_IN_USE')
  })
})
