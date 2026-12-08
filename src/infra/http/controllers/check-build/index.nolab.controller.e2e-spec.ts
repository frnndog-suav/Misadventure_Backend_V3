import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'

describe('POST /catalog/classes/:playerClass/build-check sem laboratório (e2e)', () => {
  let app: INestApplication

  beforeAll(async () => {
    app = await createApp(false)
  })

  afterAll(async () => {
    await app.close()
  })

  it('REQ-231: a rota não depende do laboratório', async () => {
    const response = await request(app.getHttpServer())
      .post('/catalog/classes/warrior/build-check')
      .send({ build: [] })

    expect(response.status).toBe(200)
    expect(response.body.buildSize).toBe(0)
  })
})
