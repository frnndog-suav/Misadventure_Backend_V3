import { access } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { postParty, WARRIOR_BODY } from '../../../../../test/parties-e2e'

const RED = 'test/fixtures/assets/red-4x2.png'
const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const URL_BASE = 'http://localhost:8080/assets'

describe('POST /player/avatars (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()
  let avatarId = ''

  it('REQ-233: PNG válido → 201 AvatarOption uploaded, dono nulo, arquivo gravado', async () => {
    const response = await request(server())
      .post('/player/avatars')
      .attach('file', RED)

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.stringMatching(/^upload-/),
      name: 'Imagem enviada',
      assetId: RED_ID,
      imageUrl: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
      origin: 'uploaded',
      ownerId: null,
    })
    avatarId = response.body.id
    await expect(
      access(join(ctx.root, 'assets', RED_ID))
    ).resolves.toBeUndefined()
  })

  it('REQ-233: GET /catalog/avatars traz a galeria e, no fim, o enviado', async () => {
    const response = await request(server()).get('/catalog/avatars')

    expect(response.status).toBe(200)
    expect(
      response.body.map((a: { id: string; origin: string }) => [a.id, a.origin])
    ).toEqual([
      ['test-avatar-a', 'gallery'],
      ['test-avatar-b', 'gallery'],
      [avatarId, 'uploaded'],
    ])
  })

  it('REQ-233: o id enviado vale no POST /parties e protege o asset (CONTENT_IN_USE)', async () => {
    const party = await postParty(ctx.app, { ...WARRIOR_BODY, avatarId })
    const members = party.members as { avatarId: string | null }[]
    expect(members[0]?.avatarId).toBe(avatarId)

    const response = await request(server()).delete(
      `/lab/content/assets/${RED_ID}`
    )
    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONTENT_IN_USE')
  })

  it('REQ-233: texto → 400 ASSET_INVALID', async () => {
    const response = await request(server())
      .post('/player/avatars')
      .attach('file', Buffer.from('não sou imagem'), 'nota.png')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('ASSET_INVALID')
  })

  it('REQ-233: sem arquivo → 400 ASSET_INVALID', async () => {
    const response = await request(server()).post('/player/avatars')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('ASSET_INVALID')
  })

  it('REQ-233: acima de 2 MB → 413 ASSET_TOO_LARGE e nada é registrado', async () => {
    const before = (await request(server()).get('/catalog/avatars')).body
    const response = await request(server())
      .post('/player/avatars')
      .attach('file', 'test/fixtures/assets/big.png')

    expect(response.status).toBe(413)
    expect(response.body.error.code).toBe('ASSET_TOO_LARGE')
    expect((await request(server()).get('/catalog/avatars')).body).toEqual(
      before
    )
  })
})
