import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { postParty, WARRIOR_BODY } from '../../../../../test/parties-e2e'

const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'

describe('DELETE /lab/content/avatars/:avatarId (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = 'http://localhost:8080/assets'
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

  it('REQ-209: avatar inexistente → 404 AVATAR_NOT_FOUND', async () => {
    const response = await request(server()).delete('/lab/content/avatars/nope')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      error: { code: 'AVATAR_NOT_FOUND', message: 'Avatar não encontrado.' },
    })
  })

  it('REQ-209: avatar de um save → 409 CONTENT_IN_USE; sem uso → 204 e some da galeria', async () => {
    await postParty(ctx.app, { ...WARRIOR_BODY, avatarId: 'test-avatar-b' })

    const used = await request(server()).delete(
      '/lab/content/avatars/test-avatar-b'
    )
    expect(used.status).toBe(409)
    expect(used.body.error.code).toBe('CONTENT_IN_USE')

    const free = await request(server()).delete(
      '/lab/content/avatars/test-avatar-a'
    )
    expect(free.status).toBe(204)
    const catalog = await request(server()).get('/catalog/avatars').expect(200)
    expect(catalog.body.map((a: { id: string }) => a.id)).toEqual([
      'test-avatar-b',
    ])
  })

  it('REQ-209: imagem de um avatar da galeria → 409 CONTENT_REFERENCED; liberada ao excluir o avatar', async () => {
    await request(server())
      .post('/lab/content/avatars')
      .send({ id: 'lia', name: 'Lia', assetId: RED_ID })
      .expect(201)

    const referenced = await request(server()).delete(
      `/lab/content/assets/${RED_ID}`
    )
    expect(referenced.status).toBe(409)
    expect(referenced.body).toEqual({
      error: {
        code: 'CONTENT_REFERENCED',
        message:
          'Esta imagem é usada por uma carta ou avatar e não pode ser apagada.',
      },
    })

    await request(server()).delete('/lab/content/avatars/lia').expect(204)
    await request(server()).delete(`/lab/content/assets/${RED_ID}`).expect(204)
  })

  it('REQ-309/D-236: ajudante usa o avatar da classe, que passa a contar como em uso', async () => {
    await request(server())
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/red-4x2.png')
      .expect(201)
    for (const id of ['guerreiro', 'ladino']) {
      await request(server())
        .post('/lab/content/avatars')
        .send({ id, name: id, assetId: RED_ID })
        .expect(201)
    }

    const party = await postParty(ctx.app, {
      ...WARRIOR_BODY,
      aiHelperCount: 2,
    })
    const { body } = await request(server())
      .get(`/parties/${String(party.id)}`)
      .expect(200)
    const table: Record<string, string> = {
      warrior: 'guerreiro',
      rogue: 'ladino',
    }
    const helpers = body.members.slice(1) as {
      avatarId: string | null
      player: { playerClasses: { playerClass: string }[] }
    }[]
    expect(helpers).toHaveLength(2)
    for (const helper of helpers) {
      expect(helper.avatarId).toBe(
        table[helper.player.playerClasses[0].playerClass]
      )
    }

    const used = await request(server()).delete(
      `/lab/content/avatars/${helpers[0].avatarId}`
    )
    expect(used.status).toBe(409)
    expect(used.body.error.code).toBe('CONTENT_IN_USE')
  })
})
