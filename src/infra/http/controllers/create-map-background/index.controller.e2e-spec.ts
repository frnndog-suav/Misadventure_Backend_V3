import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'

const RED = 'test/fixtures/assets/red-4x2.png'
const RED_ID =
  'b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png'
const BLUE = 'test/fixtures/assets/blue-1x1.webp'
const BLUE_ID =
  '86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp'
const URL_BASE = 'http://localhost:8080/assets'

/** REQ-233 e REQ-234 com o laboratório DESLIGADO: as rotas /player/* não dependem dele. */
describe('/player/map-backgrounds e /player/avatars sem laboratório (e2e)', () => {
  let app: INestApplication
  let root: string
  let previousContentDir: string | undefined

  beforeAll(async () => {
    process.env.PUBLIC_ASSETS_URL = URL_BASE
    root = await mkdtemp(join(tmpdir(), 'player-e2e-'))
    await cp('test/fixtures/content', root, { recursive: true })
    previousContentDir = process.env.CONTENT_DIR
    process.env.CONTENT_DIR = root
    app = await createApp(false)
  })

  afterAll(async () => {
    await app.close()
    process.env.CONTENT_DIR = previousContentDir
    await rm(root, { recursive: true, force: true })
  })

  const server = () => app.getHttpServer()

  it('REQ-234: fixture sem capa e sem envios → GET 200 []', async () => {
    const response = await request(server()).get('/player/map-backgrounds')

    expect(response.status).toBe(200)
    expect(response.body).toEqual([])
  })

  it('REQ-234: POST de PNG → 201 MapBackgroundOption uploaded; GET lista em ordem de envio', async () => {
    const first = await request(server())
      .post('/player/map-backgrounds')
      .attach('file', RED)
    const second = await request(server())
      .post('/player/map-backgrounds')
      .attach('file', BLUE)

    expect(first.status).toBe(201)
    expect(first.body).toEqual({
      id: expect.stringMatching(/^upload-/),
      origin: 'uploaded',
      name: 'Imagem enviada',
      imageUrl: `${URL_BASE}/${RED_ID}`,
      thumbnailUrl: `${URL_BASE}/thumbs/${RED_ID}.webp`,
      ownerId: null,
    })
    expect(second.status).toBe(201)
    expect(second.body.imageUrl).toBe(`${URL_BASE}/${BLUE_ID}`)

    const list = await request(server()).get('/player/map-backgrounds')
    expect(list.body).toEqual([first.body, second.body])
  })

  it('REQ-234: texto → 400 ASSET_INVALID; 3 MB → 413 ASSET_TOO_LARGE; nada é registrado', async () => {
    const before = (await request(server()).get('/player/map-backgrounds')).body

    const invalid = await request(server())
      .post('/player/map-backgrounds')
      .attach('file', Buffer.from('não sou imagem'), 'nota.png')
    const tooLarge = await request(server())
      .post('/player/map-backgrounds')
      .attach('file', 'test/fixtures/assets/big.png')

    expect(invalid.status).toBe(400)
    expect(invalid.body.error.code).toBe('ASSET_INVALID')
    expect(tooLarge.status).toBe(413)
    expect(tooLarge.body.error.code).toBe('ASSET_TOO_LARGE')
    expect(
      (await request(server()).get('/player/map-backgrounds')).body
    ).toEqual(before)
  })

  it('REQ-233: POST /player/avatars também funciona sem laboratório', async () => {
    const response = await request(server())
      .post('/player/avatars')
      .attach('file', RED)

    expect(response.status).toBe(201)
    expect(response.body.origin).toBe('uploaded')
  })
})
