import { randomUUID } from 'node:crypto'
import request from 'supertest'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { SystemClock } from '@/infra/clock/system-clock'
import { type Database, DRIZZLE } from '@/infra/database/database.tokens'
import { partyActionReceipts } from '@/infra/database/drizzle/schema'

import { createContentApp } from '../../../../../test/content-app'
import {
  PARTY_NOT_FOUND,
  postParty,
  resetCampaign,
} from '../../../../../test/parties-e2e'

let ctx: Awaited<ReturnType<typeof createContentApp>>
let now: number

beforeAll(async () => {
  ctx = await createContentApp()
})

afterAll(async () => {
  vi.restoreAllMocks()
  await ctx?.close()
})

beforeEach(async () => {
  now = Date.parse('2026-12-26T10:00:00.000Z')
  vi.spyOn(SystemClock.prototype, 'now').mockImplementation(() => new Date(now))
  await resetCampaign(ctx.app)
})

const api = () => request(ctx.app.getHttpServer())
const wait = (seconds: number) => {
  now += seconds * 1000
}
const send = (id: string, body: object) =>
  api().post(`/parties/${id}/play-time`).send(body)
const notify = (id: string, state: 'active' | 'paused') =>
  send(id, { state }).expect(204)
const session = (id: string, key?: string) => {
  const post = api().post(`/parties/${id}/session`)
  return key === undefined ? post : post.set('Idempotency-Key', key)
}
const detail = async (id: string) =>
  (await api().get(`/parties/${id}`).expect(200)).body
const summary = async (id: string) =>
  (await api().get('/parties').expect(200)).body.items.find(
    (item: { id: string }) => item.id === id
  )
const seconds = async (id: string) =>
  (await summary(id)).currentDimension.playTimeSeconds

async function openParty(): Promise<string> {
  const { id } = await postParty(ctx.app)
  await session(id).expect(200)
  return id
}

describe('REQ-300: resumo do save na lista', () => {
  it('cenário 2: save recém-criado traz a dimensão atual e nenhuma concluída', async () => {
    const { id } = await postParty(ctx.app)

    const item = await summary(id)

    expect(item.completedDimensionCount).toBe(0)
    expect(item.currentDimension).toEqual({
      dimensionCardId: 'fixture.test-dimension',
      name: 'Dimensão de Teste',
      collectionId: 'fixture',
      collectionName: 'Coleção de Teste',
      round: 1,
      playTimeSeconds: 0,
    })
  })
})

describe('REQ-301 e REQ-305: contagem do tempo', () => {
  it('cenário 3: soma 40 s sem mudar savedAt nem revision', async () => {
    const id = await openParty()
    const before = await detail(id)

    await notify(id, 'active')
    wait(30)
    await notify(id, 'active')
    wait(10)
    await notify(id, 'paused')

    expect(await seconds(id)).toBe(40)
    const after = await detail(id)
    expect(after.savedAt).toBe(before.savedAt)
    expect(after.revision).toBe(before.revision)
  })

  it('cenário 4: depois de pausar, 5 min sem avisos não somam', async () => {
    const id = await openParty()
    await notify(id, 'active')
    wait(40)
    await notify(id, 'paused')
    wait(300)
    await notify(id, 'active')

    expect(await seconds(id)).toBe(40)
  })

  it('cenário 5: intervalo de 61 s não é somado', async () => {
    const id = await openParty()
    await notify(id, 'active')
    wait(61)
    await notify(id, 'active')

    expect(await seconds(id)).toBe(0)
  })

  it('REQ-305: avanço de IA pendente não recusa o aviso', async () => {
    const id = await openParty()
    await ctx.app
      .get<Database>(DRIZZLE)
      .insert(partyActionReceipts)
      .values({ partyId: id, key: randomUUID(), combatUpdates: [] })

    await notify(id, 'active')
    wait(5)
    await notify(id, 'paused')

    expect(await seconds(id)).toBe(5)
  })
})

describe('REQ-303: sessão', () => {
  it('cenário 6: encerrar soma o pendente e o aviso seguinte é recusado', async () => {
    const id = await openParty()
    await notify(id, 'active')
    wait(20)
    await api().post(`/parties/${id}/session/end`).expect(200)

    expect(await seconds(id)).toBe(20)
    const response = await send(id, { state: 'active' }).expect(409)
    expect(response.body.error.code).toBe('PARTY_SESSION_NOT_ACTIVE')
  })

  it('abrir a sessão já aberta apaga a marca sem somar', async () => {
    const id = await openParty()
    await notify(id, 'active')
    wait(10)
    await session(id).expect(200)
    wait(10)
    await notify(id, 'paused')

    expect(await seconds(id)).toBe(0)
  })

  it('abrir a sessão com avanço pendente também apaga a marca', async () => {
    const id = await openParty()
    await notify(id, 'active')
    await ctx.app
      .get<Database>(DRIZZLE)
      .insert(partyActionReceipts)
      .values({ partyId: id, key: randomUUID(), combatUpdates: [] })
    wait(10)
    await session(id).expect(200)
    wait(10)
    await notify(id, 'paused')

    expect(await seconds(id)).toBe(0)
  })

  it('reenviar uma chave já concluída não mexe na marca', async () => {
    const id = await openParty()
    const key = randomUUID()
    await session(id, key).expect(200)
    await notify(id, 'active')
    wait(10)
    await session(id, key).expect(200)
    wait(10)
    await notify(id, 'paused')

    expect(await seconds(id)).toBe(20)
  })
})

describe('REQ-302: aviso inválido', () => {
  it.each([
    ['{ "state": "x" }', 'state', 'invalidValue'],
    ['{}', 'state', 'required'],
    ['[]', null, 'invalidBody'],
    ['{', null, 'invalidBody'],
  ])('cenário 7: %s → 400 PLAY_TIME_INVALID', async (body, field, reason) => {
    const id = await openParty()

    const response = await api()
      .post(`/parties/${id}/play-time`)
      .set('Content-Type', 'application/json')
      .send(body)
      .expect(400)

    expect(response.body).toEqual({
      error: {
        code: 'PLAY_TIME_INVALID',
        message: 'Aviso de tempo inválido.',
        details: { fields: [{ field, reason }] },
      },
    })
  })

  it('cenário 7: grupo inexistente → 404, mesmo com corpo inválido', async () => {
    const valid = await send('nope', { state: 'active' }).expect(404)
    expect(valid.body).toEqual(PARTY_NOT_FOUND)
    await send('nope', { state: 'x' }).expect(404)
  })

  it('corpo inválido vem antes da sessão fechada; campo a mais é ignorado', async () => {
    const { id } = await postParty(ctx.app)
    await send(id, { state: 'x' }).expect(400)
    await send(id, { state: 'active' }).expect(409)
    await session(id).expect(200)
    await send(id, { state: 'active', extra: 1 }).expect(204)
  })
})
