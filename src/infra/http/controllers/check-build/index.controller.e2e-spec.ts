import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

// CONTRATO FEAT-39, `POST /catalog/classes/:playerClass/build-check` (REQ-231).
const BUILD_CHECK_URL = '/catalog/classes/warrior/build-check'
const S = 'fixture.strength-basic'
const E = 'fixture.endurance-basic'

describe('POST /catalog/classes/:playerClass/build-check (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(async (root) => {
      const file = join(root, 'fixture', 'attribute.json')
      const cards = JSON.parse(await readFile(file, 'utf8'))
      cards.push({
        id: 'fixture.strength-exclusive',
        name: 'Forca exclusiva',
        flavorText: null,
        rarity: 'common',
        attributeKind: 'basic',
        attributeArt: 'exclusive',
        attributes: ['strength'],
        effects: [],
      })
      await writeFile(file, JSON.stringify(cards))
    })
  })

  afterAll(async () => {
    await ctx.close()
  })

  const post = (path: string, body: unknown) =>
    request(ctx.app.getHttpServer())
      .post(path)
      .send(body as object)

  it('REQ-328: classe inativa sem erros', async () => {
    const response = await post(BUILD_CHECK_URL, {
      build: [{ cardId: 'fixture.dexterity-basic', copies: 60 }],
    })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      issues: [],
      deckLockMet: false,
      lockMinimums: { strength: 10, endurance: 10 },
    })
  })

  it('REQ-231: 30 + 30 → 200 com buildSize 60, deckLockMet true, issues vazio e standardBasics', async () => {
    const response = await post(BUILD_CHECK_URL, {
      build: [
        { cardId: S, copies: 30 },
        { cardId: E, copies: 30 },
      ],
    })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      buildSize: 60,
      minDeckSize: 60,
      deckLockMet: true,
      lockMinimums: { strength: 10, endurance: 10 },
      issues: [],
      standardBasics: {
        strength: S,
        endurance: E,
        dexterity: 'fixture.dexterity-basic',
      },
    })
  })

  it('REQ-231: 20 + 20 → issues com deckTooSmall', async () => {
    const response = await post(BUILD_CHECK_URL, {
      build: [
        { cardId: S, copies: 20 },
        { cardId: E, copies: 20 },
      ],
    })

    expect(response.status).toBe(200)
    expect(response.body.issues).toEqual([
      {
        reason: 'deckTooSmall',
        message: 'A build tem 40 cartas; o mínimo é 60.',
      },
    ])
  })

  it('REQ-231: com fixture.strength-exclusive → notStandardBasic', async () => {
    const response = await post(BUILD_CHECK_URL, {
      build: [
        { cardId: S, copies: 30 },
        { cardId: 'fixture.strength-exclusive', copies: 30 },
      ],
    })

    expect(response.status).toBe(200)
    expect(response.body.issues).toEqual([
      {
        reason: 'notStandardBasic',
        message: 'A carta fixture.strength-exclusive não é uma básica padrão.',
        cardId: 'fixture.strength-exclusive',
      },
    ])
  })

  it('REQ-231: classe sem publicação → 404 CLASS_NOT_FOUND', async () => {
    const response = await post('/catalog/classes/mage/build-check', {
      build: [],
    })

    expect(response.status).toBe(404)
    expect(response.body.error).toMatchObject({
      code: 'CLASS_NOT_FOUND',
      message: 'Classe não encontrada.',
    })
  })

  it('REQ-231: { build: 3 } → 400 BUILD_INVALID com notArray', async () => {
    const response = await post(BUILD_CHECK_URL, { build: 3 })

    expect(response.status).toBe(400)
    expect(response.body.error).toEqual({
      code: 'BUILD_INVALID',
      message: 'Build inválida.',
      details: { fields: [{ field: 'build', reason: 'notArray' }] },
    })
  })

  it('REQ-231: copies -1 → 400 BUILD_INVALID em build.0.copies', async () => {
    const response = await post(BUILD_CHECK_URL, {
      build: [{ cardId: S, copies: -1 }],
    })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      fields: [{ field: 'build.0.copies', reason: 'notNonNegativeInteger' }],
    })
  })

  it('REQ-231: corpo sem objeto → 400 BUILD_INVALID com invalidBody', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post(BUILD_CHECK_URL)
      .set('Content-Type', 'application/json')
      .send('[]')

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      fields: [{ field: null, reason: 'invalidBody' }],
    })
  })

  it('REQ-329: o catalogo acompanha o laboratorio sem alterar o Editor', async () => {
    const api = request(ctx.app.getHttpServer())
    await api.patch('/lab/config').send({ lockTwoEssentials: 12 }).expect(200)
    const catalog = await api.get('/catalog/classes').expect(200)
    expect(catalog.body).toContainEqual(
      expect.objectContaining({
        playerClass: 'warrior',
        lockMinimums: { strength: 12, endurance: 12 },
      })
    )
    const editor = await api.get('/lab/content/classes/warrior').expect(200)
    expect(editor.body).not.toHaveProperty('lockMinimums')
  })
})
