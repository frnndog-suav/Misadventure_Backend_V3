import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  makeCombatEventCard,
  makeRandomEventCard,
  toCardInput,
} from '../../../../../test/factories/make-card'
import { BOSQUE_INPUT, createContentApp } from '../../../../../test/content-app'

const empty = { text: '', steps: [] }
const step = { type: 'drawRewards', count: 1 }

describe('Desfechos opcionais no evento de combate (REQ-242, e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()
  const combat = (slug: string, override: Record<string, unknown> = {}) => ({
    ...toCardInput(makeCombatEventCard(), slug),
    ...override,
  })
  const create = (body: object) =>
    request(server()).post('/lab/content/collections/bosque/cards').send(body)

  beforeAll(async () => {
    ctx = await createContentApp()
    await request(server()).post('/lab/content/collections').send(BOSQUE_INPUT)
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-242: cria, publica e edita carta com os dois desfechos vazios', async () => {
    const body = combat('sem-desfecho', {
      goodOutcome: empty,
      badOutcome: { text: '' },
    })
    const created = await create(body)
    expect(created.status).toBe(201)
    expect(created.body.card.goodOutcome).toEqual(empty)

    const published = await request(server()).post(
      '/lab/content/cards/bosque.sem-desfecho/publish'
    )
    expect(published.status).toBe(200)

    const edited = await request(server())
      .put('/lab/content/cards/bosque.sem-desfecho')
      .send({ ...body, badOutcome: empty })
    expect(edited.status).toBe(200)
  })

  it.each(['goodOutcome', 'badOutcome'])(
    'REQ-242: %s com text vazio e passos → 400 CONTENT_INVALID em .text',
    async (field) => {
      const response = await create(
        combat('texto-vazio', { [field]: { text: '', steps: [step] } })
      )
      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('CONTENT_INVALID')
      expect(response.body.error.details.fields).toEqual([
        expect.objectContaining({ path: `${field}.text` }),
      ])
    }
  )

  it('REQ-242: evento aleatório com desfecho de texto vazio → 400 CONTENT_INVALID', async () => {
    const response = await create({
      ...toCardInput(makeRandomEventCard(), 'aleatorio'),
      badOutcome: empty,
    })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('CONTENT_INVALID')
  })

  it('REQ-242: importa coleção com carta de desfecho vazio e recusa texto vazio com passos', async () => {
    const card = (id: string, badOutcome: object) => ({
      status: 'published',
      card: {
        ...makeCombatEventCard({ id: `imp.${id}`, collectionId: 'imp' }),
        badOutcome,
      },
    })
    const file = (cards: unknown[]) => ({
      formatVersion: 1,
      collection: { id: 'imp', name: 'imp', description: '' },
      cards,
    })
    const ok = await request(server())
      .post('/lab/content/import')
      .send(file([card('vazio', empty)]))
    expect(ok.status).toBe(201)

    const bad = await request(server())
      .post('/lab/content/import')
      .send(file([card('invalido', { text: '', steps: [step] })]))
    expect(bad.status).toBe(400)
    expect(bad.body.error.details.fields).toEqual([
      expect.objectContaining({ path: 'cards.0.card.badOutcome.text' }),
    ])
  })
})
