import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  BOSQUE_INPUT,
  createContentApp,
  FORCA_INPUT,
} from '../../../../../test/content-app'

const RED = 'test/fixtures/assets/red-4x2.png'
const ORIGIN = { originAlias: 'Bosque', originId: 'bosque' }

type TExport = {
  formatVersion: number
  collection: object
  cards: { card: { artAssetId: string | null; imageUrl: string | null } }[]
  assets: { id: string; contentType: string; base64: string }[]
}

describe('POST /lab/content/import — imagens (e2e, REQ-210)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  let exported: TExport
  let redId: string

  const server = () => ctx.app.getHttpServer()
  const ids = async (path: string): Promise<string[]> =>
    ((await request(server()).get(path)).body as { id: string }[]).map(
      ({ id }) => id
    )
  const clear = async () => {
    await request(server()).delete('/lab/content/collections/bosque')
    await request(server()).delete(`/lab/content/assets/${redId}`)
  }

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = 'http://localhost:8080/assets'
    ctx = await createContentApp((root) =>
      writeFile(join(root, 'assets.json'), '[]')
    )
    const uploaded = await request(server())
      .post('/lab/content/assets')
      .field(ORIGIN)
      .attach('file', RED)
    redId = (uploaded.body as { id: string }).id
    await request(server()).post('/lab/content/collections').send(BOSQUE_INPUT)
    await request(server())
      .post('/lab/content/collections/bosque/cards')
      .send({ ...FORCA_INPUT, slug: 'forca-bruta', artAssetId: redId })
      .expect(201)
    await request(server()).post(
      '/lab/content/cards/bosque.forca-bruta/publish'
    )
    exported = (
      await request(server()).get('/lab/content/collections/bosque/export')
    ).body as TExport
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-210 / REQ-241: importa o export v2 com origem nula para hash novo e preserva a origem existente', async () => {
    expect(exported.formatVersion).toBe(2)
    expect(exported.assets.map(({ id }) => id)).toEqual([redId])
    expect(Object.keys(exported.assets[0]).sort()).toEqual([
      'base64',
      'contentType',
      'id',
    ])

    await request(server())
      .post('/lab/content/import?replace=true')
      .send(exported)
      .expect(201)
    const existing = await request(server())
      .get('/lab/content/assets?include=linkedCards')
      .expect(200)
    expect(existing.body).toEqual([
      expect.objectContaining({ id: redId, ...ORIGIN }),
    ])

    await clear()
    expect(await ids('/lab/content/assets')).toEqual([])

    const response = await request(server())
      .post('/lab/content/import?replace=true')
      .send(exported)

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      collectionId: 'bosque',
      cardCount: 1,
      classCount: 0,
    })
    expect(await ids('/lab/content/assets')).toEqual([redId])
    const created = await request(server())
      .get('/lab/content/assets')
      .expect(200)
    expect(created.body).toEqual([
      expect.objectContaining({ id: redId, originAlias: null, originId: null }),
    ])
    expect(await readFile(join(ctx.root, 'assets', redId))).toEqual(
      await readFile(RED)
    )
    const card = (
      await request(server()).get('/lab/content/cards/bosque.forca-bruta')
    ).body as { card: { imageUrl: string } }
    expect(card.card.imageUrl).toBe(`http://localhost:8080/assets/${redId}`)
  })

  it('REQ-210: base64 alterado → 400 CONTENT_INVALID em assets.0 e nada é gravado (nem coleção, nem imagem)', async () => {
    await clear()
    const tampered = {
      ...exported,
      assets: [
        {
          ...exported.assets[0],
          base64: Buffer.from('outra coisa').toString('base64'),
        },
      ],
    }

    const response = await request(server())
      .post('/lab/content/import')
      .send(tampered)

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('CONTENT_INVALID')
    expect(response.body.error.details.fields).toContainEqual({
      path: 'assets.0',
      message: 'Imagem inválida ou corrompida.',
    })
    expect(await ids('/lab/content/collections')).not.toContain('bosque')
    expect(await ids('/lab/content/assets')).toEqual([])
  })

  it('REQ-210: o formato 1 antigo (sem assets) continua sendo importado', async () => {
    // A imagem já está no servidor: a carta do arquivo v1 a cita.
    await request(server())
      .post('/lab/content/assets')
      .attach('file', RED)
      .expect(201)
    const v1: Partial<TExport> = { ...exported }
    delete v1.assets

    const response = await request(server())
      .post('/lab/content/import')
      .send({ ...v1, formatVersion: 1 })

    expect(response.status).toBe(201)
    expect(await ids('/lab/content/collections')).toContain('bosque')
  })

  it('REQ-210: corpo acima de 50 MB → 413 IMPORT_TOO_LARGE e nada muda', async () => {
    const collections = await ids('/lab/content/collections')
    const assets = await ids('/lab/content/assets')

    const response = await request(server())
      .post('/lab/content/import')
      .send({
        formatVersion: 2,
        collection: BOSQUE_INPUT,
        cards: [],
        pad: 'x'.repeat(51 * 1024 * 1024),
      })

    expect(response.status).toBe(413)
    expect(response.body).toEqual({
      error: {
        code: 'IMPORT_TOO_LARGE',
        message: 'O arquivo de importação passa de 50 MB.',
      },
    })
    expect(await ids('/lab/content/collections')).toEqual(collections)
    expect(await ids('/lab/content/assets')).toEqual(assets)
  })
})
