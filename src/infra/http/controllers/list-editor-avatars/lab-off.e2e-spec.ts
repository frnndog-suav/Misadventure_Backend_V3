import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'

describe('/lab/content/avatars com laboratório desligado (e2e)', () => {
  let app: INestApplication

  beforeAll(async () => {
    app = await createApp(false)
  })

  afterAll(async () => {
    await app.close()
  })

  it('REQ-209: GET, POST, PUT e DELETE → 404 NOT_FOUND', async () => {
    const server = app.getHttpServer()
    const responses = [
      await request(server).get('/lab/content/avatars'),
      await request(server).post('/lab/content/avatars').send({}),
      await request(server).put('/lab/content/avatars/test-avatar-a').send({}),
      await request(server).delete('/lab/content/avatars/test-avatar-a'),
    ]

    for (const response of responses) {
      expect(response.status).toBe(404)
      expect(response.body.error.code).toBe('NOT_FOUND')
    }
  })
})
