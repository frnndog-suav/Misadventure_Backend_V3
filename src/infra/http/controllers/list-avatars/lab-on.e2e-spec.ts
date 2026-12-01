import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

describe('GET /catalog/avatars com laboratório ligado (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-201: 200 com a mesma galeria', async () => {
    const response = await request(ctx.app.getHttpServer()).get(
      '/catalog/avatars'
    )
    expect(response.status).toBe(200)
    expect(response.body.map((a: { id: string }) => a.id)).toEqual([
      'test-avatar-a',
      'test-avatar-b',
    ])
  })
})
