import { readFile } from 'node:fs/promises'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  BOSQUE_INPUT,
  createContentApp,
  FORCA_INPUT,
} from '../../../../../test/content-app'

const RED = 'test/fixtures/assets/red-4x2.png'

describe('GET /lab/content/collections/:collectionId/export (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = 'http://localhost:8080/assets'
    ctx = await createContentApp()
    const server = ctx.app.getHttpServer()
    await request(server).post('/lab/content/collections').send(BOSQUE_INPUT)
    await request(server)
      .patch('/lab/content/collections/bosque')
      .send({ name: 'Bosque Antigo' })
    await request(server)
      .post('/lab/content/collections/bosque/cards')
      .send({ ...FORCA_INPUT, slug: 'forca-bruta' })
    await request(server).post('/lab/content/cards/bosque.forca-bruta/publish')
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-48: devolve o arquivo com a coleção, as cartas com status e classes vazias', async () => {
    const response = await request(ctx.app.getHttpServer()).get(
      '/lab/content/collections/bosque/export'
    )

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      formatVersion: 2,
      collection: {
        id: 'bosque',
        name: 'Bosque Antigo',
        description: 'Coleção de teste do editor.',
      },
      cards: [
        {
          status: 'published',
          card: {
            type: 'attribute',
            id: 'bosque.forca-bruta',
            collectionId: 'bosque',
            artAssetId: null,
            imageUrl: null,
            thumbnailUrl: null,
            name: 'Força',
            flavorText: null,
            rarity: 'common',
            attributeArt: 'standard',
            attributeKind: 'basic',
            attributes: ['strength'],
            effects: [],
            priceMultiplier: 1,
          },
        },
      ],
      classes: [],
      abilities: [],
      assets: [],
    })
  })

  it('REQ-210: carta com arte → assets traz o arquivo em base64, uma vez, e a carta traz imageUrl', async () => {
    const server = ctx.app.getHttpServer()
    const uploaded = await request(server)
      .post('/lab/content/assets')
      .attach('file', RED)
    const id = (uploaded.body as { id: string }).id
    await request(server)
      .post('/lab/content/collections/bosque/cards')
      .send({ ...FORCA_INPUT, slug: 'forca-arte', artAssetId: id })
      .expect(201)
    await request(server)
      .post('/lab/content/collections/bosque/cards')
      .send({ ...FORCA_INPUT, slug: 'forca-arte-2', artAssetId: id })
      .expect(201)

    const response = await request(server).get(
      '/lab/content/collections/bosque/export'
    )

    expect(response.status).toBe(200)
    expect(response.body.formatVersion).toBe(2)
    expect(response.body.assets).toEqual([
      {
        id,
        contentType: 'image/png',
        base64: (await readFile(RED)).toString('base64'),
      },
    ])
    expect(
      response.body.cards.map(
        (entry: { card: { imageUrl: string | null } }) => entry.card.imageUrl
      )
    ).toEqual([
      `http://localhost:8080/assets/${id}`,
      `http://localhost:8080/assets/${id}`,
      null,
    ])
  })

  it('REQ-48: coleção inexistente → 404 COLLECTION_NOT_FOUND', async () => {
    const response = await request(ctx.app.getHttpServer()).get(
      '/lab/content/collections/nope/export'
    )

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('COLLECTION_NOT_FOUND')
  })
})
