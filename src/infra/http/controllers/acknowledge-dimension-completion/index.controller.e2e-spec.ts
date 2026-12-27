import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { SystemClock } from '@/infra/clock/system-clock'
import { type Database, DRIZZLE } from '@/infra/database/database.tokens'
import { DrizzlePartyMapper } from '@/infra/database/drizzle/mappers/drizzle-party-mapper'
import { parties, partyActionReceipts } from '@/infra/database/drizzle/schema'

import { createContentApp } from '../../../../../test/content-app'
import {
  prepareFeat48Content,
  SHARD_ID,
} from '../../../../../test/feat-48-content'
import {
  PARTY_NOT_FOUND,
  postParty,
  resetCampaign,
  WARRIOR_BODY,
} from '../../../../../test/parties-e2e'

let ctx: Awaited<ReturnType<typeof createContentApp>>
let now: number

beforeAll(async () => {
  ctx = await createContentApp(prepareFeat48Content)
})

afterAll(async () => {
  vi.restoreAllMocks()
  await ctx?.close()
})

beforeEach(async () => {
  vi.restoreAllMocks()
  now = Date.parse('2026-12-26T10:00:00.000Z')
  vi.spyOn(SystemClock.prototype, 'now').mockImplementation(() => new Date(now))
  await resetCampaign(ctx.app)
})

const api = () => request(ctx.app.getHttpServer())
const database = () => ctx.app.get<Database>(DRIZZLE)
const notify = (id: string, state: 'active' | 'paused') =>
  api().post(`/parties/${id}/play-time`).send({ state }).expect(204)
const acknowledge = (id: string) =>
  api().post(`/parties/${id}/dimension-completion/acknowledge`)
const complete = (id: string, key?: string) => {
  const post = api().post(`/parties/${id}/actions`)
  if (key) post.set('Idempotency-Key', key)
  return post.send({ type: 'completeDimension' })
}
const detail = async (id: string) =>
  (await api().get(`/parties/${id}`).expect(200)).body
const summary = async (id: string) =>
  (await api().get('/parties').expect(200)).body.items.find(
    (item: { id: string }) => item.id === id
  )

/** Grupo na vez do humano, com o Fragmento, 40 s somados e sem marca. */
async function readyParty(aiHelperCount = 0): Promise<string> {
  const { id } = await postParty(ctx.app, { ...WARRIOR_BODY, aiHelperCount })
  const repository = ctx.app.get(PartiesRepository)
  const party = await repository.findById(id)
  if (!party) throw new Error('Save ausente')
  const row = DrizzlePartyMapper.toDrizzle(party)
  const [human, ...helpers] = row.state.members.map((member) => member.id)
  row.state.turnOrder = [human, ...helpers]
  row.state.turn.memberId = human
  await repository.save(DrizzlePartyMapper.toDomain(row))
  await api().post(`/parties/${id}/session`).expect(200)
  await api()
    .post(`/lab/parties/${id}/members/${human}/grants`)
    .send({ type: 'card', cardId: SHARD_ID, quantity: 1 })
    .expect(200)
  await notify(id, 'active')
  now += 40_000
  await notify(id, 'paused')
  return id
}

it('REQ-303 (cenário 8): a conclusão leva o total ao resumo e zera o tempo da próxima', async () => {
  const id = await readyParty()

  const completed = (await complete(id).expect(200)).body

  expect(completed.lastDimensionCompletion.playTimeSeconds).toBe(40)
  expect((await detail(id)).lastDimensionCompletion.playTimeSeconds).toBe(40)
  expect(await summary(id)).toMatchObject({
    completedDimensionCount: 1,
    currentDimension: {
      dimensionCardId: 'fixture-next.next-dimension',
      name: 'Segunda Dimensão',
      collectionId: 'fixture-next',
      collectionName: 'Coleção Sucessora',
      round: 1,
      playTimeSeconds: 0,
    },
  })
})

it('REQ-304 (cenário 9): acknowledge duas vezes apaga só o tempo', async () => {
  const id = await readyParty()
  await complete(id).expect(200)
  const before = await detail(id)

  await acknowledge(id).expect(204)
  await acknowledge(id).expect(204)

  const after = await detail(id)
  expect(after.lastDimensionCompletion).toEqual({
    ...before.lastDimensionCompletion,
    playTimeSeconds: null,
  })
  expect(after.savedAt).toBe(before.savedAt)
  expect(after.revision).toBe(before.revision)
})

it('REQ-304 (cenário 10): o recibo reenviado volta igual, com o tempo apagado', async () => {
  const id = await readyParty(2)
  const key = randomUUID()
  const first = (await complete(id, key).expect(200)).body
  expect(first.lastDimensionCompletion.playTimeSeconds).toBe(40)

  await acknowledge(id).expect(204)
  const replay = (await complete(id, key).expect(200)).body

  expect(replay).toEqual({
    ...first,
    lastDimensionCompletion: {
      ...first.lastDimensionCompletion,
      playTimeSeconds: null,
    },
  })
})

it('REQ-304: conclusão e recibo anteriores à FEAT-48 trazem playTimeSeconds null', async () => {
  const id = await readyParty(2)
  const key = randomUUID()
  await complete(id, key).expect(200)
  const db = database()
  await db
    .update(partyActionReceipts)
    .set({
      response: sql`${partyActionReceipts.response} #- '{lastDimensionCompletion,playTimeSeconds}'`,
    })
    .where(eq(partyActionReceipts.partyId, id))
  await db
    .update(parties)
    .set({
      state: sql`${parties.state} #- '{lastDimensionCompletion,playTimeSeconds}'`,
    })
    .where(eq(parties.id, id))

  const replay = (await complete(id, key).expect(200)).body

  expect(replay.lastDimensionCompletion).toHaveProperty('playTimeSeconds', null)
  expect((await detail(id)).lastDimensionCompletion).toHaveProperty(
    'playTimeSeconds',
    null
  )
})

it('REQ-300/REQ-304 (cenário 11): sem sucessora, congela sem dimensão atual e o acknowledge apaga', async () => {
  const id = await readyParty()
  const catalog = ctx.app.get(CardCatalog)
  const listCards = catalog.listCards.bind(catalog)
  vi.spyOn(catalog, 'listCards').mockImplementation(async (collectionId) =>
    collectionId === 'fixture-next' ? [] : listCards(collectionId)
  )

  const frozen = (await complete(id).expect(200)).body

  expect(frozen.status).toBe('frozen')
  expect(frozen.lastDimensionCompletion.playTimeSeconds).toBe(40)
  expect(await summary(id)).toMatchObject({
    status: 'frozen',
    currentDimension: null,
    completedDimensionCount: 1,
  })
  await acknowledge(id).expect(204)
  expect((await detail(id)).lastDimensionCompletion.playTimeSeconds).toBeNull()

  vi.mocked(catalog.listCards).mockImplementation(listCards)
  expect(await summary(id)).toMatchObject({
    status: 'idle',
    currentDimension: null,
    completedDimensionCount: 1,
  })
})

it('REQ-305: avanço de IA pendente não recusa o acknowledge', async () => {
  const id = await readyParty()
  await complete(id).expect(200)
  await database()
    .insert(partyActionReceipts)
    .values({ partyId: id, key: randomUUID(), combatUpdates: [] })

  await acknowledge(id).expect(204)

  expect((await detail(id)).lastDimensionCompletion.playTimeSeconds).toBeNull()
})

it('REQ-304 (cenário 12): grupo inexistente → 404', async () => {
  const response = await acknowledge('nope').expect(404)

  expect(response.body).toEqual(PARTY_NOT_FOUND)
})
