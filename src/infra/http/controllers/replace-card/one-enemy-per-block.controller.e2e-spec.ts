import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import {
  makeCombatEventCard,
  makeEnemy,
  toCardInput,
  withAbilityIds,
} from '../../../../../test/factories/make-card'
import { BOSQUE_INPUT, createContentApp } from '../../../../../test/content-app'
import { postParty } from '../../../../../test/parties-e2e'
import { openCombat, seed } from '../../../../../test/prepare-feat-47.cjs'
import { writeContent } from '../../../../../test/prepare-one-enemy-per-block.cjs'

const WOLVES = 'fixture.howling-wolves'
const A = withAbilityIds(makeEnemy({ name: 'A' }))
const B = withAbilityIds(makeEnemy({ name: 'B' }))

/** CONTRATO v1.155, aditivo "Um inimigo por bloco": cenários 1 a 8. */
describe('Um inimigo por bloco (REQ-296 e REQ-297, e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()
  const path = '/lab/content/cards/bosque.bando'
  const body = (enemies: object[]) => ({
    ...toCardInput(makeCombatEventCard(), 'bando'),
    enemies,
  })
  const enemiesOf = async () =>
    (await request(server()).get(path).expect(200)).body.card.enemies
  const names = (enemies: { name: string }[]) => enemies.map(({ name }) => name)

  beforeAll(async () => {
    ctx = await createContentApp(writeContent)
    await request(server()).post('/lab/content/collections').send(BOSQUE_INPUT)
    await request(server())
      .post('/lab/content/collections/bosque/cards')
      .send(body([A]))
      .expect(201)
  })
  afterAll(async () => ctx.close())

  it('REQ-296 (cenário 1): o arquivo com count 2 é lido como dois blocos iguais', async () => {
    const { body: card } = await request(server())
      .get(`/catalog/cards/${WOLVES}`)
      .expect(200)
    expect(card.enemies).toHaveLength(2)
    expect(card.enemies[0]).toMatchObject({ name: 'Lobo Cinzento', health: 6 })
    expect(card.enemies[1]).toEqual(card.enemies[0])
    expect(card.enemies[0]).not.toHaveProperty('count')
  })

  it('REQ-296 (cenário 2): substituir com A ×3 e B grava, lê e exporta [A, A, A, B]', async () => {
    await request(server())
      .put(path)
      .send(body([{ ...A, count: 3 }, B]))
      .expect(200)
    const read = await enemiesOf()
    expect(names(read)).toEqual(['A', 'A', 'A', 'B'])
    const { body: file } = await request(server())
      .get('/lab/content/collections/bosque/export')
      .expect(200)
    const exported = file.cards[0].card.enemies
    expect(names(exported)).toEqual(['A', 'A', 'A', 'B'])
    for (const enemy of [...read, ...exported])
      expect(enemy).not.toHaveProperty('count')
    const stored = JSON.parse(
      await readFile(join(ctx.root, 'bosque', 'combatEvent.json'), 'utf8')
    )
    expect(names(stored[0].enemies)).toEqual(['A', 'A', 'A', 'B'])
    expect(stored[0].enemies[0]).not.toHaveProperty('count')
  })

  const importFile = (enemies: object[]) => ({
    formatVersion: 1,
    collection: { id: 'imp', name: 'imp', description: '' },
    cards: [
      {
        status: 'published',
        card: {
          ...makeCombatEventCard({ id: 'imp.bando', collectionId: 'imp' }),
          enemies,
        },
      },
    ],
  })

  it('REQ-296 (cenário 3): importa count 2 como dois blocos e aponta o índice do arquivo', async () => {
    const bad = await request(server())
      .post('/lab/content/import')
      .send(
        importFile([
          { ...A, count: 3 },
          { ...B, health: 0, count: 2 },
        ])
      )
    expect(bad.status).toBe(400)
    expect(
      bad.body.error.details.fields.map((f: { path: string }) => f.path)
    ).toEqual(['cards.0.card.enemies.1.health'])
    await request(server())
      .post('/lab/content/import')
      .send(importFile([{ ...A, count: 2 }]))
      .expect(201)
    const { body: card } = await request(server())
      .get('/catalog/cards/imp.bando')
      .expect(200)
    expect(names(card.enemies)).toEqual(['A', 'A'])
    expect(card.enemies[1]).toEqual(card.enemies[0])
  })

  it.each([
    ['cenário 4', [{ ...A, count: 0 }], 'enemies.0.count'],
    ['cenário 7', [{ ...A, count: 100 }], 'enemies.0.count'],
    ['não inteiro', [A, { ...B, count: 1.5 }], 'enemies.1.count'],
    [
      'cenário 8',
      [
        { ...A, count: 3 },
        { ...B, health: 0 },
      ],
      'enemies.1.health',
    ],
    ['cópias inválidas', [{ ...A, health: 0, count: 3 }], 'enemies.0.health'],
  ])('REQ-296 (%s): 400 e a carta não muda', async (_name, enemies, field) => {
    const before = await enemiesOf()
    const refused = await request(server()).put(path).send(body(enemies))
    expect(refused.status).toBe(400)
    expect(refused.body.error).toMatchObject({
      code: 'CONTENT_INVALID',
      details: {
        fields: [{ path: field, message: 'Valor fora da faixa permitida.' }],
      },
    })
    expect(refused.body.error.details.fields).toHaveLength(1)
    expect(await enemiesOf()).toEqual(before)
  })

  it('REQ-296 e REQ-297 (cenários 5 e 6): combate novo e save v13 com um lobo ferido', async () => {
    const { id } = await postParty(ctx.app)
    const db = ctx.app.get<Database>(DRIZZLE)
    const load = async () =>
      (await db.select().from(parties).where(eq(parties.id, id)))[0]
        .state as Record<string, never>
    const store = (state: object) =>
      db.update(parties).set({ state }).where(eq(parties.id, id))
    const post = async (route: string, payload: object) =>
      (
        await request(server())
          .post(`/parties/${id}/${route}`)
          .set('Idempotency-Key', randomUUID())
          .send(payload)
          .expect(200)
      ).body

    const created = await load()
    seed(created, { key: 'lobos', scene: 5, event: WOLVES, steps: [] })
    await store(created)
    await post('session', {})
    const party = await openCombat((payload) => post('actions', payload))
    expect(party.combat.enemies).toHaveLength(2)
    const [first, second] = party.combat.enemies
    expect(first.id).not.toBe(second.id)
    expect([first.blockIndex, second.blockIndex]).toEqual([0, 1])
    expect(first).not.toHaveProperty('copyIndex')
    const started = party.combatUpdates.find(
      ({ type }: { type: string }) => type === 'combatStarted'
    )
    expect(started.participants.slice(1)).toEqual(
      [first, second].map((enemy, blockIndex) => ({
        type: 'enemy',
        id: enemy.id,
        name: 'Lobo Cinzento',
        blockIndex,
      }))
    )

    // O mesmo combate como a v13 o gravava.
    const state = structuredClone(await load()) as unknown as {
      schemaVersion: number
      combat: {
        order: string[]
        card: { enemies: object[] }
        enemies: { id: string; health: number }[]
      }
    }
    const oldId = (copy: number) => `${party.combat.id}:enemy:0:${copy}`
    const ids = new Map([
      [first.id, oldId(0)],
      [second.id, oldId(1)],
    ])
    state.schemaVersion = 13
    state.combat.card.enemies = [{ ...state.combat.card.enemies[0], count: 2 }]
    state.combat.order = state.combat.order.map((key) => ids.get(key) ?? key)
    state.combat.enemies = state.combat.enemies.map((enemy, copyIndex) => ({
      ...enemy,
      id: oldId(copyIndex),
      blockIndex: 0,
      copyIndex,
      health: copyIndex === 0 ? 2 : 6,
    }))
    await store(state)

    const { body: reopened } = await request(server())
      .get(`/parties/${id}`)
      .expect(200)
    expect(reopened.combat.card.enemies).toHaveLength(2)
    expect(reopened.combat.card.enemies[0]).not.toHaveProperty('count')
    expect(reopened.combat.order).toEqual(state.combat.order)
    expect(reopened.combat.enemies).toMatchObject([
      { id: oldId(0), blockIndex: 0, health: 2 },
      { id: oldId(1), blockIndex: 1, health: 6 },
    ])
    expect(reopened.combat.enemies[0]).not.toHaveProperty('copyIndex')
    // O save antigo continua jogável e passa a ser gravado como v14.
    await post('actions', {
      type: 'combatAttack',
      combatId: reopened.combat.id,
      turnId: reopened.combat.turn.id,
      targetId: oldId(1),
    })
    expect((await load()).schemaVersion).toBe(14)
  })
})
