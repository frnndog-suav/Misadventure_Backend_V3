import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'

import { createContentApp } from '../../../../../test/content-app'
import {
  FEAT_49_COLLECTIONS,
  FEAT_49_DIMENSIONS,
  FEAT_49_ORDERS,
  makeFeat49Saves,
} from '../../../../../test/feat-49-saves'
import { resetCampaign } from '../../../../../test/parties-e2e'

async function prepareContent(root: string): Promise<void> {
  for (const { id, name } of FEAT_49_COLLECTIONS) {
    await mkdir(join(root, id))
    const write = (file: string, value: unknown) =>
      writeFile(join(root, id, `${file}.json`), JSON.stringify(value))
    await write('collection', { name })
    await write('zone', [
      {
        id: `${id}.city`,
        title: `Porto de ${name}`,
        location: 'Costa',
        zoneType: 'urban',
        connectionArrows: 4,
        arrowLayout: null,
        zoneActions: ['startEvent', 'useVault', 'saveRespawnPoint'],
        effects: [],
      },
    ])
    await write(
      'dimension',
      FEAT_49_DIMENSIONS.filter((card) => card.collectionId === id).map(
        (card) => ({
          id: card.id,
          name: card.name,
          flavorText: null,
          releaseOrder: 10 + FEAT_49_DIMENSIONS.indexOf(card),
          arrivalZoneTitle: `Porto de ${name}`,
          effects: [],
          status: 'published',
          rewardDecks: [],
        })
      )
    )
  }
}

describe('GET /parties — FEAT-49 (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(prepareContent)
    await resetCampaign(ctx.app)
    const repository = ctx.app.get(PartiesRepository)
    for (const party of makeFeat49Saves()) await repository.create(party)
  })

  afterAll(async () => {
    if (!ctx) return
    await resetCampaign(ctx.app)
    await ctx.close()
  })

  const list = (query: Record<string, string | number>) =>
    request(ctx.app.getHttpServer()).get('/parties').query(query)

  it('REQ-306: os saves saem com os valores da tabela do contrato', async () => {
    const { body } = await list({ sort: 'name' }).expect(200)

    expect(
      body.items.map(
        ({
          name,
          characterNames,
          currentDimension: current,
          completedDimensionCount,
        }: {
          name: string
          characterNames: string[]
          currentDimension: Record<string, unknown> | null
          completedDimensionCount: number
        }) => [
          name,
          current && `${current.collectionName} / ${current.name}`,
          characterNames.join(', '),
          current && current.round,
          current && current.playTimeSeconds,
          completedDimensionCount,
        ]
      )
    ).toEqual([
      ['Ordem 1', 'Ártico / Vale', 'Bia, Zeca', 2, 600, 10],
      ['Ordem 2', 'Bosque / Abismo', 'Ávila', 10, 90, 2],
      ['Ordem 3', 'Ártico / Cume', 'bia, Ana', 2, 90, 0],
      ['Ordem 4', null, 'Caio', null, null, 2],
      ['Ordem 5', null, 'Caio', null, null, 2],
      ['Outro', 'Bosque / Abismo', 'Davi', 1, 0, 0],
    ])
  })

  it.each(FEAT_49_ORDERS)(
    'REQ-306: sort=%s order=%s → %j em três páginas',
    async (sort, order, expected) => {
      const all = expected.map((n) => `Ordem ${n}`)
      for (const page of [1, 2, 3]) {
        const { body } = await list({
          q: 'ordem',
          pageSize: 2,
          page,
          sort,
          ...(order && { order }),
        }).expect(200)
        expect(body).toMatchObject({ total: 5, page, pageSize: 2 })
        expect(body.items.map(({ name }: { name: string }) => name)).toEqual(
          all.slice((page - 1) * 2, page * 2)
        )
      }
    }
  )

  it.each([1, 9])('REQ-307: pageSize=%i → 200', async (pageSize) => {
    const { body } = await list({ pageSize }).expect(200)
    expect(body).toMatchObject({ total: 6, pageSize })
    expect(body.items).toHaveLength(Math.min(6, pageSize))
  })

  it.each([
    ['pageSize', '0'],
    ['pageSize', '11'],
    ['pageSize', '07'],
    ['pageSize', ''],
    ['sort', 'collection'],
  ])('REQ-307: %s=%j → 400 PARTY_QUERY_INVALID', async (field, value) => {
    const { body } = await list({ [field]: value }).expect(400)
    expect(body).toEqual({
      error: {
        code: 'PARTY_QUERY_INVALID',
        message: 'Filtro de jogos inválido.',
        details: { fields: [{ field, reason: 'invalidValue' }] },
      },
    })
  })
})
