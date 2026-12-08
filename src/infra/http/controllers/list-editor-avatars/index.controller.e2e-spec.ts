import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

describe('GET /lab/content/avatars (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = 'http://localhost:8080/assets'
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-209: laboratório ligado → a mesma lista de /catalog/avatars', async () => {
    const server = ctx.app.getHttpServer()
    const editor = await request(server).get('/lab/content/avatars')
    const catalog = await request(server).get('/catalog/avatars')

    expect(editor.status).toBe(200)
    expect(editor.body).toEqual([
      {
        id: 'test-avatar-a',
        name: 'Avatar A',
        assetId: null,
        imageUrl: null,
        thumbnailUrl: null,
        origin: 'gallery',
        ownerId: null,
      },
      {
        id: 'test-avatar-b',
        name: 'Avatar B',
        assetId: null,
        imageUrl: null,
        thumbnailUrl: null,
        origin: 'gallery',
        ownerId: null,
      },
    ])
    expect(editor.body).toEqual(catalog.body)
  })
})
