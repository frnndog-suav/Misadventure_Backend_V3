import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  BOSQUE_INPUT,
  CONTENT_INVALID,
  createContentApp,
  MAGE_INPUT,
} from '../../../../../test/content-app'

const RED = 'test/fixtures/assets/red-4x2.png'
const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const BLUE = 'test/fixtures/assets/blue-1x1.webp'
const BLUE_ID =
  '86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp'
const URL_BASE = 'http://localhost:8080/assets'

/** REQ-230 de ponta a ponta (CONTRATO FEAT-39: capa da coleção). */
describe('Capa da coleção (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    ctx = await createContentApp()
    await request(ctx.app.getHttpServer())
      .post('/lab/content/assets')
      .attach('file', RED)
      .expect(201)
    await request(ctx.app.getHttpServer())
      .post('/lab/content/assets')
      .attach('file', BLUE)
      .expect(201)
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()

  it('REQ-230: coleção sem capa → coverAssetId e coverImageUrl null no Editor e no catálogo', async () => {
    const editor = await request(server())
      .get('/lab/content/collections/fixture')
      .expect(200)
    expect(editor.body).toMatchObject({
      coverAssetId: null,
      coverImageUrl: null,
      coverThumbnailUrl: null,
    })

    const list = await request(server())
      .get('/lab/content/collections')
      .expect(200)
    expect(list.body[0]).toMatchObject({
      coverAssetId: null,
      coverImageUrl: null,
      coverThumbnailUrl: null,
    })

    const catalog = await request(server()).get('/catalog/collections')
    expect(catalog.status).toBe(200)
    expect(catalog.body[0]).toMatchObject({
      coverAssetId: null,
      coverImageUrl: null,
      coverThumbnailUrl: null,
    })
  })

  it('REQ-230: asset inexistente → 400 CONTENT_INVALID em coverAssetId (criar e alterar), nada muda', async () => {
    const created = await request(server())
      .post('/lab/content/collections')
      .send({ ...BOSQUE_INPUT, coverAssetId: 'nope.png' })
    expect(created.status).toBe(400)
    expect(created.body.error).toMatchObject(CONTENT_INVALID)
    expect(created.body.error.details.fields).toEqual([
      { path: 'coverAssetId', message: 'Imagem não encontrada.' },
    ])
    await request(server()).get('/lab/content/collections/bosque').expect(404)

    const patched = await request(server())
      .patch('/lab/content/collections/fixture')
      .send({ coverAssetId: 'nope.png' })
    expect(patched.status).toBe(400)
    expect(patched.body.error.details.fields).toEqual([
      { path: 'coverAssetId', message: 'Imagem não encontrada.' },
    ])
    const after = await request(server()).get(
      '/lab/content/collections/fixture'
    )
    expect(after.body.coverAssetId).toBeNull()
  })

  it('REQ-230: criar com capa → 201, grava no disco e aparece nos resumos e no catálogo', async () => {
    const created = await request(server())
      .post('/lab/content/collections')
      .send({ ...BOSQUE_INPUT, coverAssetId: RED_ID })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({
      id: 'bosque',
      coverAssetId: RED_ID,
      coverImageUrl: `${URL_BASE}/${RED_ID}`,
      coverThumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
    })

    const file = JSON.parse(
      await readFile(join(ctx.root, 'bosque/collection.json'), 'utf8')
    ) as Record<string, unknown>
    expect(file.coverAssetId).toBe(RED_ID)

    const list = await request(server())
      .get('/lab/content/collections')
      .expect(200)
    expect(
      (list.body as { id: string; coverImageUrl: string | null }[]).find(
        ({ id }) => id === 'bosque'
      )?.coverImageUrl
    ).toBe(`${URL_BASE}/${RED_ID}`)

    const catalog = await request(server()).get('/catalog/collections')
    expect(
      (
        catalog.body as {
          id: string
          coverAssetId: string | null
          coverImageUrl: string | null
        }[]
      ).find(({ id }) => id === 'bosque')
    ).toMatchObject({
      coverAssetId: RED_ID,
      coverImageUrl: `${URL_BASE}/${RED_ID}`,
      coverThumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
    })
  })

  it('REQ-230: a imagem usada como capa não pode ser excluída → 409 CONTENT_REFERENCED', async () => {
    const response = await request(server()).delete(
      `/lab/content/assets/${RED_ID}`
    )

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONTENT_REFERENCED')
  })

  it('REQ-230: o export leva a capa e a imagem; o import em outra coleção a recria', async () => {
    const exported = await request(server())
      .get('/lab/content/collections/bosque/export')
      .expect(200)
    expect(exported.body.collection.coverAssetId).toBe(RED_ID)
    expect(
      (exported.body.assets as { id: string }[]).map(({ id }) => id)
    ).toContain(RED_ID)

    const body = {
      ...exported.body,
      collection: { ...exported.body.collection, id: 'bosque2' },
      cards: [],
      classes: [],
    }
    const imported = await request(server())
      .post('/lab/content/import')
      .send(body)
    expect(imported.status).toBe(201)

    const copy = await request(server())
      .get('/lab/content/collections/bosque2')
      .expect(200)
    expect(copy.body).toMatchObject({
      coverAssetId: RED_ID,
      coverImageUrl: `${URL_BASE}/${RED_ID}`,
      coverThumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
    })
  })

  it('REQ-230: PATCH sem o campo mantém a capa; com null remove; a imagem é liberada', async () => {
    const kept = await request(server())
      .patch('/lab/content/collections/bosque')
      .send({ name: 'Bosque Antigo' })
    expect(kept.status).toBe(200)
    expect(kept.body.coverAssetId).toBe(RED_ID)

    const removed = await request(server())
      .patch('/lab/content/collections/bosque')
      .send({ coverAssetId: null })
    expect(removed.status).toBe(200)
    expect(removed.body).toMatchObject({
      coverAssetId: null,
      coverImageUrl: null,
      coverThumbnailUrl: null,
    })
    const file = JSON.parse(
      await readFile(join(ctx.root, 'bosque/collection.json'), 'utf8')
    ) as Record<string, unknown>
    expect('coverAssetId' in file).toBe(false)

    // `bosque2` (importada) ainda usa a imagem; ao tirar a capa dela, libera.
    await request(server()).delete(`/lab/content/assets/${RED_ID}`).expect(409)
    await request(server())
      .patch('/lab/content/collections/bosque2')
      .send({ coverAssetId: null })
      .expect(200)
    await request(server()).delete(`/lab/content/assets/${RED_ID}`).expect(204)
  })

  it('REQ-229: a imagem usada como arte de classe não pode ser excluída → 409 CONTENT_REFERENCED', async () => {
    await request(server())
      .post('/lab/content/collections/bosque/classes')
      .send({ ...MAGE_INPUT, artAssetId: BLUE_ID })
      .expect(201)

    const response = await request(server()).delete(
      `/lab/content/assets/${BLUE_ID}`
    )

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONTENT_REFERENCED')
  })
})
