import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'
import { resetCampaign } from '../../../../../test/parties-e2e'

const BODY = {
  dimensionCardId: 'fixture.test-dimension',
  aiCount: 2,
  runs: 3,
  seed: 42,
}

interface TRun {
  index: number
  seed: number
  completed: boolean
  rounds: number
  knockouts: number
  knockoutsPer100Rounds: number
}

describe('FEAT-24: POST /lab/ai-simulations (e2e)', () => {
  let app: INestApplication

  beforeAll(async () => {
    app = await createApp(true)
  })

  beforeEach(async () => {
    await resetCampaign(app)
  })

  afterAll(async () => {
    await app?.close()
  })

  it('REQ-196: GET /lab/config traz as quatro chaves com padrões e limites', async () => {
    const response = await request(app.getHttpServer())
      .get('/lab/config')
      .expect(200)

    const defaults = {
      aiSimulationMaxRuns: 20,
      aiSimulationMaxRounds: 200,
      aiTargetMaxKnockoutsPer100Rounds: 10,
      aiTargetMaxRoundsToComplete: 60,
    }
    expect(response.body.values).toMatchObject(defaults)
    expect(response.body.defaults).toMatchObject(defaults)
    expect(response.body.limits).toMatchObject({
      aiSimulationMaxRuns: { min: 1, max: 100 },
      aiSimulationMaxRounds: { min: 1, max: 300 },
      aiTargetMaxKnockoutsPer100Rounds: { min: 0, max: 100 },
      aiTargetMaxRoundsToComplete: { min: 1, max: 1000 },
    })
  })

  it('REQ-196: PATCH com valor fora da faixa → 400 LAB_CONFIG_INVALID, sem salvar', async () => {
    const server = app.getHttpServer()
    const response = await request(server)
      .patch('/lab/config')
      .send({ aiSimulationMaxRuns: 0 })
      .expect(400)

    expect(response.body.error).toMatchObject({
      code: 'LAB_CONFIG_INVALID',
      details: {
        fields: [{ field: 'aiSimulationMaxRuns', reason: 'outOfRange' }],
      },
    })
    const config = await request(server).get('/lab/config').expect(200)
    expect(config.body.values.aiSimulationMaxRuns).toBe(20)
  })

  it('REQ-196 (D-165 d): teto de rodadas 300; 301 → 400 outOfRange, 300 aceito', async () => {
    const server = app.getHttpServer()
    const response = await request(server)
      .patch('/lab/config')
      .send({ aiSimulationMaxRounds: 301 })
      .expect(400)

    expect(response.body.error).toMatchObject({
      code: 'LAB_CONFIG_INVALID',
      details: {
        fields: [{ field: 'aiSimulationMaxRounds', reason: 'outOfRange' }],
      },
    })
    const accepted = await request(server)
      .patch('/lab/config')
      .send({ aiSimulationMaxRounds: 300 })
      .expect(200)
    expect(accepted.body.values.aiSimulationMaxRounds).toBe(300)
  })

  it('REQ-196: PATCH salva as chaves e o reset volta aos padrões', async () => {
    const server = app.getHttpServer()
    const patched = await request(server)
      .patch('/lab/config')
      .send({ aiSimulationMaxRuns: 5, aiTargetMaxRoundsToComplete: 9 })
      .expect(200)
    expect(patched.body.values).toMatchObject({
      aiSimulationMaxRuns: 5,
      aiTargetMaxRoundsToComplete: 9,
    })

    const reset = await request(server).post('/lab/config/reset').expect(200)
    expect(reset.body.values).toMatchObject({
      aiSimulationMaxRuns: 20,
      aiTargetMaxRoundsToComplete: 60,
    })
  })

  it('REQ-197/REQ-198/REQ-199: 200 com o relatório; nada é gravado', async () => {
    const server = app.getHttpServer()
    const response = await request(server)
      .post('/lab/ai-simulations')
      .send(BODY)
      .expect(200)

    const report = response.body
    expect(report.request).toEqual(BODY)
    expect(report.maxRounds).toBe(200)
    expect(report.runs.map(({ index, seed }: TRun) => [index, seed])).toEqual([
      [0, 42],
      [1, 43],
      [2, 44],
    ])
    for (const run of report.runs as TRun[]) {
      expect(run.rounds).toBeGreaterThanOrEqual(1)
      expect(run.rounds).toBeLessThanOrEqual(200)
      expect(run.knockoutsPer100Rounds).toBeCloseTo(
        (run.knockouts * 100) / (2 * run.rounds),
        2
      )
    }
    expect(Object.keys(report.summary)).toEqual([
      'completionRate',
      'meanRoundsToComplete',
      'knockoutsPer100Rounds',
    ])
    expect(report.targets.knockoutsPer100Rounds.target).toBe(10)
    expect(report.targets.roundsToComplete.target).toBe(60)
    expect(
      (await request(server).get('/parties').expect(200)).body.items
    ).toEqual([])
  })

  it('REQ-197: o mesmo pedido devolve o corpo idêntico', async () => {
    const server = app.getHttpServer()
    const first = await request(server).post('/lab/ai-simulations').send(BODY)
    const second = await request(server).post('/lab/ai-simulations').send(BODY)

    expect(first.status).toBe(200)
    expect(second.body).toEqual(first.body)
  })

  it('REQ-196/REQ-197: o teto de rodadas vigente limita cada execução', async () => {
    const server = app.getHttpServer()
    await request(server)
      .patch('/lab/config')
      .send({ aiSimulationMaxRounds: 1 })
      .expect(200)

    const response = await request(server)
      .post('/lab/ai-simulations')
      .send(BODY)
      .expect(200)

    expect(response.body.maxRounds).toBe(1)
    for (const run of response.body.runs as TRun[]) expect(run.rounds).toBe(1)
    const completed = (response.body.runs as TRun[]).filter(
      (run) => run.completed
    )
    if (completed.length === 0) {
      expect(response.body.summary.meanRoundsToComplete).toBeNull()
      expect(response.body.targets.roundsToComplete).toEqual({
        target: 60,
        value: null,
        met: false,
      })
    }
  })

  it('REQ-200: campos inválidos → 400 AI_SIMULATION_INVALID, na ordem do contrato', async () => {
    const response = await request(app.getHttpServer())
      .post('/lab/ai-simulations')
      .send({ ...BODY, aiCount: 0, runs: 21, seed: 1.5, foo: 1 })
      .expect(400)

    expect(response.body).toEqual({
      error: {
        code: 'AI_SIMULATION_INVALID',
        message: 'Simulação do laboratório inválida.',
        details: {
          fields: [
            { field: 'aiCount', reason: 'outOfRange' },
            { field: 'runs', reason: 'outOfRange' },
            { field: 'seed', reason: 'notInteger' },
            { field: 'foo', reason: 'unknownKey' },
          ],
        },
      },
    })
  })

  it('REQ-200: corpo vazio → required nos quatro campos', async () => {
    const response = await request(app.getHttpServer())
      .post('/lab/ai-simulations')
      .send({})
      .expect(400)

    expect(response.body.error.code).toBe('AI_SIMULATION_INVALID')
    expect(response.body.error.details.fields).toEqual([
      { field: 'dimensionCardId', reason: 'required' },
      { field: 'aiCount', reason: 'required' },
      { field: 'runs', reason: 'required' },
      { field: 'seed', reason: 'required' },
    ])
  })

  it('REQ-200: corpo que não é objeto → invalidBody', async () => {
    const response = await request(app.getHttpServer())
      .post('/lab/ai-simulations')
      .send([1])
      .expect(400)

    expect(response.body.error.details.fields).toEqual([
      { field: null, reason: 'invalidBody' },
    ])
  })

  it('REQ-197: runs acima do teto vigente é recusado', async () => {
    const server = app.getHttpServer()
    await request(server)
      .patch('/lab/config')
      .send({ aiSimulationMaxRuns: 2 })
      .expect(200)

    const response = await request(server)
      .post('/lab/ai-simulations')
      .send(BODY)
      .expect(400)

    expect(response.body.error.details.fields).toEqual([
      { field: 'runs', reason: 'outOfRange' },
    ])
  })

  it('REQ-200: dimensão inexistente → 404 CARD_NOT_FOUND', async () => {
    const response = await request(app.getHttpServer())
      .post('/lab/ai-simulations')
      .send({ ...BODY, dimensionCardId: 'fixture.nope' })
      .expect(404)

    expect(response.body).toEqual({
      error: { code: 'CARD_NOT_FOUND', message: 'Carta não encontrada.' },
    })
  })
})
