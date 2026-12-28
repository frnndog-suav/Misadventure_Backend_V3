import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  CONTENT_INVALID,
  createContentApp,
} from '../../../../../test/content-app'
import { postParty } from '../../../../../test/parties-e2e'

const HINT = 'Dizem que as raízes mais velhas guardam promessas.'
const DIMENSION = 'fixture.test-dimension'
const SHARD = 'fixture.hint-shard'
const OUTPUT_ONLY = new Set(['id', 'collectionId', 'imageUrl', 'thumbnailUrl'])

describe('REQ-312 — dicas dos itens de conclusão (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  let dimension: Record<string, unknown>

  beforeAll(async () => {
    ctx = await createContentApp()
    await api().post('/lab/content/collections/fixture/cards').send({
      slug: 'hint-shard',
      type: 'item',
      name: 'Fragmento da Dica',
      flavorText: null,
      rarity: 'common',
      itemCategory: 'material',
      completionItem: true,
      tags: [],
      effects: [],
      toolKind: null,
      scavengeZoneTypes: [],
      scavengeTool: null,
    })
    await api().post(`/lab/content/cards/${SHARD}/publish`).expect(200)
    const current = await api().get(`/lab/content/cards/${DIMENSION}`)
    dimension = Object.fromEntries(
      Object.entries(current.body.card).filter(([key]) => !OUTPUT_ONLY.has(key))
    )
  })

  afterAll(async () => {
    await ctx.close()
  })

  function api() {
    return request(ctx.app.getHttpServer())
  }

  function replace(hint?: string) {
    return api()
      .put(`/lab/content/cards/${DIMENSION}`)
      .send({
        ...dimension,
        slug: 'test-dimension',
        // A fixture também cita um combate legado, que não pode ser regravado.
        eventDecks: [
          {
            zoneType: 'urban',
            cards: [{ cardId: 'fixture.wounded-traveler', copies: 1 }],
          },
        ],
        completion: {
          zoneTitle: 'Porto Cinzento',
          requirement: [
            { cardId: SHARD, count: 1, ...(hint !== undefined && { hint }) },
          ],
          grandPrize: { cards: [], gold: 0 },
          finalBoss: null,
        },
      })
  }

  const entry = (hint: string | null) => ({ cardId: SHARD, count: 1, hint })

  async function read() {
    const response = await api().get(`/lab/content/cards/${DIMENSION}`)
    return response.body.card.completion.requirement
  }

  it('REQ-312: sem a chave, a leitura traz null', async () => {
    await replace().expect(200)

    expect(await read()).toEqual([entry(null)])
  })

  it('REQ-312: a dica sai na leitura, no catálogo, na exportação, na importação e em objectives', async () => {
    await replace(HINT).expect(200)

    expect(await read()).toEqual([entry(HINT)])
    const catalog = await api().get(`/catalog/cards/${DIMENSION}`).expect(200)
    expect(catalog.body.completion.requirement).toEqual([entry(HINT)])

    const exported = await api()
      .get('/lab/content/collections/fixture/export')
      .expect(200)
    const card = exported.body.cards.find(
      (item: { card: { id: string } }) => item.card.id === DIMENSION
    )
    expect(card.card.completion.requirement).toEqual([entry(HINT)])

    await replace().expect(200)
    await api()
      .post('/lab/content/import?replace=true')
      .send(exported.body)
      .expect(201)
    expect(await read()).toEqual([entry(HINT)])

    const party = await postParty(ctx.app)
    const response = await api().get(`/parties/${party.id}`).expect(200)
    expect(response.body.objectives.current.steps[0].items).toEqual([
      { cardId: SHARD, required: 1, hint: HINT },
    ])
  })

  it('REQ-312: 201 caracteres → 400 CONTENT_INVALID e a carta não muda', async () => {
    await replace(HINT).expect(200)

    const response = await replace('a'.repeat(201)).expect(400)

    expect(response.body.error).toEqual({
      ...CONTENT_INVALID,
      details: {
        fields: [
          {
            path: 'completion.requirement.0.hint',
            message: 'Use no máximo 200 caracteres.',
          },
        ],
      },
    })
    expect(await read()).toEqual([entry(HINT)])
  })

  it('REQ-312: importar com 201 caracteres → 400 CONTENT_INVALID e a carta não muda', async () => {
    await replace(HINT).expect(200)
    const { body } = await api()
      .get('/lab/content/collections/fixture/export')
      .expect(200)
    const index = body.cards.findIndex(
      (item: { card: { id: string } }) => item.card.id === DIMENSION
    )
    body.cards[index].card.completion.requirement[0].hint = 'a'.repeat(201)

    const response = await api()
      .post('/lab/content/import?replace=true')
      .send(body)
      .expect(400)

    expect(response.body.error.code).toBe('CONTENT_INVALID')
    expect(response.body.error.details.fields).toEqual([
      {
        path: `cards.${index}.card.completion.requirement.0.hint`,
        message: 'Use no máximo 200 caracteres.',
      },
    ])
    expect(await read()).toEqual([entry(HINT)])
  })
})
