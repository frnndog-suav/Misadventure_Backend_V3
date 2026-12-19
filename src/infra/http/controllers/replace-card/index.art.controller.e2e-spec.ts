import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createContentApp } from '../../../../../test/content-app'

const RED = 'test/fixtures/assets/red-4x2.png'
const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const URL_BASE = 'http://localhost:8080/assets'
const CARD = 'fixture.blade-of-dusk'

/** REQ-208 de ponta a ponta (CONTRATO FEAT-35: cenários de arte da carta). */
describe('Arte das cartas (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()

  async function inputOf(cardId: string): Promise<Record<string, unknown>> {
    const response = await request(server())
      .get(`/lab/content/cards/${cardId}`)
      .expect(200)
    const { id, collectionId, ...rest } = response.body.card as Record<
      string,
      unknown
    > & { id: string; collectionId: string }
    delete rest.imageUrl // só na resposta (CONTRATO FEAT-35)
    delete rest.thumbnailUrl
    delete (rest as Record<string, unknown>).abilities
    return { ...rest, slug: id.slice(collectionId.length + 1) }
  }

  it('REQ-208: carta sem arte → artAssetId null e imageUrl null no catálogo e no editor', async () => {
    const catalog = await request(server())
      .get(`/catalog/cards/${CARD}`)
      .expect(200)
    expect(catalog.body).toMatchObject({ artAssetId: null, imageUrl: null })

    const editor = await request(server())
      .get(`/lab/content/cards/${CARD}`)
      .expect(200)
    expect(editor.body.card).toMatchObject({ artAssetId: null, imageUrl: null })
  })

  it('REQ-208: asset inexistente → 400 CONTENT_INVALID com path artAssetId', async () => {
    const body = await inputOf(CARD)
    const response = await request(server())
      .put(`/lab/content/cards/${CARD}`)
      .send({ ...body, artAssetId: 'nope.png' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('CONTENT_INVALID')
    expect(response.body.error.details.fields).toEqual([
      { path: 'artAssetId', message: 'Imagem não encontrada.' },
    ])
  })

  it('REQ-208: com o asset enviado, PUT devolve artAssetId e imageUrl; o catálogo também; a exclusão do asset é barrada', async () => {
    await request(server()).post('/lab/content/assets').attach('file', RED)

    const body = await inputOf(CARD)
    const put = await request(server())
      .put(`/lab/content/cards/${CARD}`)
      .send({ ...body, artAssetId: RED_ID })
    expect(put.status).toBe(200)
    expect(put.body.card).toMatchObject({
      artAssetId: RED_ID,
      imageUrl: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
    })

    const catalog = await request(server())
      .get(`/catalog/cards/${CARD}`)
      .expect(200)
    expect(catalog.body).toMatchObject({
      artAssetId: RED_ID,
      imageUrl: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
    })

    const listed = await request(server())
      .get('/catalog/collections/fixture/cards?type=equipment')
      .expect(200)
    expect(
      (listed.body as { id: string; imageUrl: string | null }[]).find(
        (card) => card.id === CARD
      )?.imageUrl
    ).toBe(`${URL_BASE}/${RED_ID}`)

    const del = await request(server()).delete(`/lab/content/assets/${RED_ID}`)
    expect(del.status).toBe(409)
    expect(del.body.error.code).toBe('CONTENT_REFERENCED')
  })

  it('REQ-208: o export carrega artAssetId e imageUrl da carta', async () => {
    const response = await request(server())
      .get('/lab/content/collections/fixture/export')
      .expect(200)
    const entry = (
      response.body.cards as { card: { id: string; imageUrl: string | null } }[]
    ).find(({ card }) => card.id === CARD)
    expect(entry?.card.imageUrl).toBe(`${URL_BASE}/${RED_ID}`)
  })
})
