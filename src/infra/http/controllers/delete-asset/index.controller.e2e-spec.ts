import { access } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

const BLUE_ID =
  '86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp'

describe('DELETE /lab/content/assets/:assetId (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = 'http://localhost:8080/assets'
    ctx = await createContentApp()
    await request(ctx.app.getHttpServer())
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/blue-1x1.webp')
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-207: imagem inexistente → 404 ASSET_NOT_FOUND', async () => {
    const response = await request(ctx.app.getHttpServer()).delete(
      '/lab/content/assets/nope.png'
    )

    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      error: { code: 'ASSET_NOT_FOUND', message: 'Imagem não encontrada.' },
    })
  })

  it('REQ-207: sem uso → 204, o arquivo some do disco e da lista', async () => {
    const server = ctx.app.getHttpServer()

    const response = await request(server).delete(
      `/lab/content/assets/${BLUE_ID}`
    )

    expect(response.status).toBe(204)
    await expect(access(join(ctx.root, 'assets', BLUE_ID))).rejects.toThrow()
    expect((await request(server).get('/lab/content/assets')).body).toEqual([])
  })
})
