import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'

const EXPECTED = [
  {
    id: 'test-avatar-a',
    name: 'Avatar A',
    assetId: null,
    imageUrl: null,
    thumbnailUrl: null,
    origin: 'gallery',
    ownerId: null,
  },
  {
    id: 'test-avatar-b',
    name: 'Avatar B',
    assetId: null,
    imageUrl: null,
    thumbnailUrl: null,
    origin: 'gallery',
    ownerId: null,
  },
]

describe('GET /catalog/avatars (e2e)', () => {
  let app: INestApplication

  beforeAll(async () => {
    app = await createApp(false)
  })

  afterAll(async () => {
    await app.close()
  })

  it('REQ-201: 200 com a galeria na ordem do arquivo, laboratório desligado', async () => {
    const response = await request(app.getHttpServer()).get('/catalog/avatars')

    expect(response.status).toBe(200)
    expect(response.body).toEqual(EXPECTED)
  })
})
