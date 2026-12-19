import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

describe('Cartas por referência a habilidades (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()

  beforeAll(async () => {
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  const inputOf = async (id: string) => {
    const response = await request(server())
      .get(`/lab/content/cards/${id}`)
      .expect(200)
    const {
      id: cardId,
      collectionId,
      ...rest
    } = response.body.card as Record<string, unknown> & {
      id: string
      collectionId: string
    }
    delete rest.imageUrl
    delete rest.thumbnailUrl
    delete rest.abilities
    return { ...rest, slug: cardId.slice(collectionId.length + 1) }
  }

  it('REQ-261 (cenário "Pool de inimigo"): equipamento com habilidade de inimigo → 400 no campo abilityIds.0', async () => {
    const base = await inputOf('fixture.arcane-wand')
    const response = await request(server())
      .post('/lab/content/collections/fixture/cards')
      .send({ ...base, slug: 'wand-2', abilityIds: ['fixture.shatter'] })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('CONTENT_INVALID')
    expect(response.body.error.details.fields).toEqual([
      { path: 'abilityIds.0', message: expect.any(String) },
    ])
  })

  it('REQ-261: id inexistente → 400 no campo abilityIds.0; id válido → 201 com a habilidade resolvida', async () => {
    const base = await inputOf('fixture.arcane-wand')
    const missing = await request(server())
      .post('/lab/content/collections/fixture/cards')
      .send({ ...base, slug: 'wand-3', abilityIds: ['nao-existe'] })
    expect(missing.status).toBe(400)
    expect(missing.body.error.details.fields[0].path).toBe('abilityIds.0')

    const created = await request(server())
      .post('/lab/content/collections/fixture/cards')
      .send({ ...base, slug: 'wand-4', abilityIds: ['cleave'] })
    expect(created.status).toBe(201)
    expect(created.body.card.abilityIds).toEqual(['cleave'])
    expect(
      created.body.card.abilities.map((a: { id: string }) => a.id)
    ).toEqual(['cleave'])
  })

  it('REQ-266 (cenário "Migração"): a lista traz as habilidades migradas e a carta mostra abilityIds com as mesmas habilidades resolvidas', async () => {
    const list = await request(server())
      .get('/lab/content/abilities?pageSize=100')
      .expect(200)
    const ids = list.body.items.map((item: { id: string }) => item.id)
    expect(ids).toEqual(expect.arrayContaining(['cleave', 'pony-rest']))

    const card = await request(server())
      .get('/lab/content/cards/fixture.rune-axe')
      .expect(200)
    expect(card.body.card.abilityIds).toEqual(['cleave'])
    expect(card.body.card.abilities).toMatchObject([
      { id: 'cleave', name: expect.any(String) },
    ])
  })
})
