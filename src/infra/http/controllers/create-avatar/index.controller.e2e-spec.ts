import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'

const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const URL_BASE = 'http://localhost:8080/assets'

describe('POST /lab/content/avatars (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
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

  it('REQ-209: cria no fim da galeria, com imageUrl, e grava no avatars.json', async () => {
    const response = await request(server())
      .post('/lab/content/avatars')
      .send({ id: 'lia', name: 'Lia', assetId: RED_ID })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: 'lia',
      name: 'Lia',
      assetId: RED_ID,
      imageUrl: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
      origin: 'gallery',
      ownerId: null,
    })

    const catalog = await request(server()).get('/catalog/avatars').expect(200)
    expect(catalog.body.map((a: { id: string }) => a.id)).toEqual([
      'test-avatar-a',
      'test-avatar-b',
      'lia',
    ])
    expect(catalog.body[2].imageUrl).toBe(`${URL_BASE}/${RED_ID}`)

    const file = JSON.parse(
      await readFile(join(ctx.root, 'avatars.json'), 'utf8')
    ) as unknown[]
    expect(file).toHaveLength(3)
  })

  it('REQ-209: id repetido → 409 CONTENT_ID_TAKEN com fields', async () => {
    const response = await request(server())
      .post('/lab/content/avatars')
      .send({ id: 'lia', name: 'Outra', assetId: RED_ID })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONTENT_ID_TAKEN')
    expect(response.body.error.details.fields).toEqual([
      { path: 'id', message: 'Já existe um avatar com este identificador.' },
    ])
  })

  it('REQ-209: nome vazio e imagem inexistente → 400 CONTENT_INVALID com os dois campos', async () => {
    const response = await request(server())
      .post('/lab/content/avatars')
      .send({ id: 'lia-2', name: ' ', assetId: 'nope.png' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('CONTENT_INVALID')
    expect(response.body.error.details.fields).toEqual([
      { path: 'name', message: 'Informe o nome.' },
      { path: 'assetId', message: 'Imagem não encontrada.' },
    ])
  })

  it('REQ-209: id inválido → 400 com a mensagem do contrato', async () => {
    const response = await request(server())
      .post('/lab/content/avatars')
      .send({ id: 'Lia Nova', name: 'Lia', assetId: RED_ID })

    expect(response.status).toBe(400)
    expect(response.body.error.details.fields).toEqual([
      { path: 'id', message: 'Use só letras minúsculas, números e hífens.' },
    ])
  })
})
