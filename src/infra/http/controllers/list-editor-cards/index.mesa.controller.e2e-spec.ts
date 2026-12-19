import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  CONTENT_INVALID,
  createContentApp,
  FORCA_INPUT,
} from '../../../../../test/content-app'

const RED = 'test/fixtures/assets/red-4x2.png'
const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const URL_BASE = 'http://localhost:8080/assets'

/** REQ-212 e REQ-213 de ponta a ponta (CONTRATO FEAT-36, coleção `mesa`). */
describe('GET /lab/content/collections/:collectionId/cards — mesa (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()

  /** Corpo `CardInput` de uma carta da fixture (D-179 d: a `mesa` nasce aqui). */
  async function inputOf(cardId: string): Promise<Record<string, unknown>> {
    const response = await request(server())
      .get(`/lab/content/cards/${cardId}`)
      .expect(200)
    const rest = { ...(response.body.card as Record<string, unknown>) }
    delete rest.id
    delete rest.collectionId
    delete rest.imageUrl // só na resposta (CONTRATO FEAT-35)
    delete rest.thumbnailUrl
    delete (rest as Record<string, unknown>).abilities
    return rest
  }

  async function ids(query: string): Promise<string[]> {
    const response = await request(server())
      .get(`/lab/content/collections/mesa/cards${query}`)
      .expect(200)
    return response.body.map(
      (editorCard: { card: { id: string } }) => editorCard.card.id
    )
  }

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp()
    await request(server()).post('/lab/content/assets').attach('file', RED)
    await request(server())
      .post('/lab/content/collections')
      .send({ id: 'mesa', name: 'Mesa', description: 'Cenários da FEAT-36.' })
      .expect(201)
    const sword = await inputOf('fixture.blade-of-dusk')
    const wolves = await inputOf('fixture.howling-wolves')
    const enemies = (wolves.enemies as Record<string, unknown>[]).map(
      (enemy) => {
        const { abilities, ...input } = enemy
        void abilities
        return input
      }
    )
    const bodies = [
      { ...FORCA_INPUT, slug: 'forca' },
      {
        ...sword,
        slug: 'espada',
        name: 'Espada',
        rarity: 'rare',
        slot: 'weapon',
        classRestriction: ['warrior'],
        artAssetId: RED_ID,
      },
      {
        ...sword,
        slug: 'manto',
        name: 'Manto',
        rarity: 'common',
        slot: 'cape',
        blocksShield: false,
        classRestriction: [],
        artAssetId: null,
      },
      {
        ...wolves,
        slug: 'lobos',
        enemies: [
          { ...enemies[0], enemyTypes: ['beast'], enemyCategory: 'elite' },
        ],
        artAssetId: null,
      },
    ]
    for (const body of bodies) {
      await request(server())
        .post('/lab/content/collections/mesa/cards')
        .send(body)
        .expect(201)
    }
    await request(server())
      .post('/lab/content/cards/mesa.espada/publish')
      .expect(200)
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-212: devolve EditorCard[] por id, cada card igual ao de GET /lab/content/cards/:cardId', async () => {
    const response = await request(server())
      .get('/lab/content/collections/mesa/cards')
      .expect(200)

    expect(
      response.body.map((e: { status: string; card: { id: string } }) => [
        e.card.id,
        e.status,
      ])
    ).toEqual([
      ['mesa.espada', 'published'],
      ['mesa.forca', 'draft'],
      ['mesa.lobos', 'draft'],
      ['mesa.manto', 'draft'],
    ])
    for (const editorCard of response.body as { card: { id: string } }[]) {
      const single = await request(server())
        .get(`/lab/content/cards/${editorCard.card.id}`)
        .expect(200)
      expect(editorCard).toEqual(single.body)
    }
    expect(response.body[0].card).toMatchObject({
      artAssetId: RED_ID,
      imageUrl: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
    })
  })

  it.each<[string, string[]]>([
    ['?rarity=common', ['mesa.forca', 'mesa.manto']],
    ['?rarity=common&type=equipment', ['mesa.manto']],
    ['?hasArt=true', ['mesa.espada']],
    ['?hasArt=false', ['mesa.forca', 'mesa.lobos', 'mesa.manto']],
    ['?slot=weapon', ['mesa.espada']],
    ['?zoneType=forest', []],
    ['?itemCategory=tool', []],
    ['?enemyType=beast', ['mesa.lobos']],
    ['?enemyCategory=boss', []],
    ['?enemyCategory=elite&status=draft', ['mesa.lobos']],
    ['?classRestriction=warrior', ['mesa.espada']],
    ['?classRestriction=mage', []],
    ['?status=published&q=espa', ['mesa.espada']],
  ])('REQ-213: %s → %j', async (query, expected) => {
    expect(await ids(query)).toEqual(expected)
  })

  it('REQ-213: rarity=mythic&hasArt=talvez → 400 CONTENT_INVALID, um campo por filtro', async () => {
    const response = await request(server()).get(
      '/lab/content/collections/mesa/cards?rarity=mythic&hasArt=talvez'
    )

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      error: {
        ...CONTENT_INVALID,
        details: {
          fields: [
            { path: 'rarity', message: 'Valor de filtro desconhecido.' },
            { path: 'hasArt', message: 'Valor de filtro desconhecido.' },
          ],
        },
      },
    })
  })

  it('REQ-213: filtro novo repetido ou vazio → "Valor de filtro desconhecido."', async () => {
    const response = await request(server()).get(
      '/lab/content/collections/mesa/cards?slot=weapon&slot=cape&enemyType='
    )

    expect(response.status).toBe(400)
    expect(response.body.error.details.fields).toEqual([
      { path: 'slot', message: 'Valor de filtro desconhecido.' },
      { path: 'enemyType', message: 'Valor de filtro desconhecido.' },
    ])
  })

  it('REQ-212: coleção inexistente com filtro válido → 404 COLLECTION_NOT_FOUND', async () => {
    const response = await request(server()).get(
      '/lab/content/collections/nope/cards?rarity=common'
    )

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('COLLECTION_NOT_FOUND')
  })
})
