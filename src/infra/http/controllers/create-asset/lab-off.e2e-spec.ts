import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'

describe('/lab/content/assets com o laboratório desligado (e2e)', () => {
  let app: Awaited<ReturnType<typeof createApp>>

  beforeAll(async () => {
    process.env.CONTENT_DIR = 'test/fixtures/content'
    app = await createApp(false)
  })

  afterAll(async () => {
    await app.close()
  })

  it('REQ-04, REQ-206: POST, GET e DELETE → 404 NOT_FOUND', async () => {
    const server = app.getHttpServer()
    const responses = [
      // Sem arquivo: o 404 sai antes de ler o corpo e um upload daria ECONNRESET.
      await request(server).post('/lab/content/assets'),
      await request(server).get('/lab/content/assets'),
      await request(server).delete('/lab/content/assets/x.png'),
      await request(server)
        .patch('/lab/content/assets/x.png')
        .send({ nickname: 'Arte' }),
    ]

    for (const response of responses) {
      expect(response.status).toBe(404)
      expect(response.body.error.code).toBe('NOT_FOUND')
    }
  })
})
