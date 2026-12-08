import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  BOSQUE_INPUT,
  createContentApp,
  FORCA_INPUT,
} from '../../../../../test/content-app'

describe('POST /lab/content/cards/:cardId/publish (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(async (root) => {
      const path = join(root, 'fixture', 'attribute.json')
      const cards: unknown[] = JSON.parse(await readFile(path, 'utf8'))
      cards.push({
        id: 'fixture.legacy-synergy',
        name: 'Sinergia legada',
        flavorText: null,
        rarity: 'common',
        attributeKind: 'synergy',
        attributes: ['strength', 'dexterity'],
        effects: [],
      })
      await writeFile(path, JSON.stringify(cards))
    })
    const server = ctx.app.getHttpServer()
    await request(server).post('/lab/content/collections').send(BOSQUE_INPUT)
    await request(server)
      .post('/lab/content/collections/bosque/cards')
      .send(FORCA_INPUT)
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-45: publica o rascunho (200) e ele entra no catálogo', async () => {
    const server = ctx.app.getHttpServer()
    const response = await request(server).post(
      '/lab/content/cards/bosque.forca/publish'
    )

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('published')
    expect(response.body.card.id).toBe('bosque.forca')
    expect(
      (await request(server).get('/catalog/cards/bosque.forca')).status
    ).toBe(200)
  })

  it('REQ-45: publicar de novo → 200 sem mudança', async () => {
    const response = await request(ctx.app.getHttpServer()).post(
      '/lab/content/cards/bosque.forca/publish'
    )

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('published')
  })

  it('REQ-45/D-50: publicar a cópia de uma zona com título repetido → 400 CONTENT_INVALID em title', async () => {
    const server = ctx.app.getHttpServer()
    const copy = await request(server).post(
      '/lab/content/cards/fixture.whispering-grove/duplicate'
    )
    const response = await request(server).post(
      `/lab/content/cards/${copy.body.card.id as string}/publish`
    )

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('CONTENT_INVALID')
    expect(response.body.error.details.fields).toEqual([
      { path: 'title', message: 'Título repetido na coleção.' },
    ])
  })

  it('REQ-219: publica exclusiva com vínculo e mantém a classificação nas consultas e na exportação', async () => {
    const server = ctx.app.getHttpServer()
    const collection = '/lab/content/collections/bosque'
    const id = 'bosque.forca-exclusiva'
    const card = `/lab/content/cards/${id}`
    const input = {
      ...FORCA_INPUT,
      slug: 'forca-exclusiva',
      attributeArt: 'exclusive',
    }
    const draft = await request(server)
      .post(`${collection}/cards`)
      .send(input)
      .expect(201)
    expect(draft.body.card).toMatchObject({
      id,
      attributeArt: 'exclusive',
      artAssetId: null,
      imageUrl: null,
      thumbnailUrl: null,
    })

    const rejected = await request(server).post(`${card}/publish`).expect(400)
    expect(rejected.body.error).toMatchObject({
      code: 'CONTENT_INVALID',
      details: {
        fields: [
          {
            path: 'artAssetId',
            message:
              'Vincule uma imagem para publicar esta carta de atributo exclusiva.',
          },
        ],
      },
    })

    const upload = await request(server)
      .post('/lab/content/assets')
      .attach('file', 'test/fixtures/assets/red-4x2.png')
      .expect(201)
    const artAssetId = upload.body.id
    expect(artAssetId).toEqual(expect.any(String))
    await request(server)
      .put(card)
      .send({ ...input, artAssetId })
      .expect(200)
    const published = await request(server).post(`${card}/publish`).expect(200)
    const expected = {
      id,
      attributeArt: 'exclusive',
      artAssetId,
      imageUrl: expect.any(String),
    }
    expect(published.body.card).toMatchObject(expected)
    const catalog = await request(server)
      .get(`/catalog/cards/${id}`)
      .expect(200)
    expect(catalog.body).toMatchObject(expected)
    const editor = await request(server).get(card).expect(200)
    expect(editor.body.card).toMatchObject(expected)
    const exported = await request(server)
      .get(`${collection}/export`)
      .expect(200)
    expect(exported.body.cards).toContainEqual(
      expect.objectContaining({
        status: 'published',
        card: expect.objectContaining(expected),
      })
    )
  })

  it.each([
    ['fixture.strength-basic', 'standard'],
    ['fixture.legacy-synergy', 'exclusive'],
  ])(
    'REQ-224: consulta e exporta %s como %s com o ID original',
    async (id, attributeArt) => {
      const server = ctx.app.getHttpServer()
      const expected = { id, attributeArt, artAssetId: null, imageUrl: null }
      const catalog = await request(server)
        .get(`/catalog/cards/${id}`)
        .expect(200)
      expect(catalog.body).toMatchObject(expected)
      const editor = await request(server)
        .get(`/lab/content/cards/${id}`)
        .expect(200)
      expect(editor.body.card).toMatchObject(expected)
      const listed = await request(server)
        .get('/catalog/collections/fixture/cards?type=attribute')
        .expect(200)
      expect(listed.body).toContainEqual(expect.objectContaining(expected))
      const exported = await request(server)
        .get('/lab/content/collections/fixture/export')
        .expect(200)
      expect(exported.body.cards).toContainEqual(
        expect.objectContaining({
          status: 'published',
          card: expect.objectContaining(expected),
        })
      )
    }
  )

  it('REQ-45: carta inexistente → 404 CARD_NOT_FOUND', async () => {
    const response = await request(ctx.app.getHttpServer()).post(
      '/lab/content/cards/bosque.nope/publish'
    )

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('CARD_NOT_FOUND')
  })
})
