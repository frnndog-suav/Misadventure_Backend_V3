import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

describe('GET /lab/content/assets (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = 'http://localhost:8080/assets'
    ctx = await createContentApp()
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
      contentType: 'image/webp',
      bytes: 34,
      width: 1,
      height: 1,
    })
  })
})
