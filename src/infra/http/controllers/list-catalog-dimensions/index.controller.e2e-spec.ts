import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { createContentApp } from '../../../../../test/content-app'
import { prepareFeat48Content } from '../../../../../test/feat-48-content'

let ctx: Awaited<ReturnType<typeof createContentApp>>

beforeAll(async () => {
  ctx = await createContentApp(prepareFeat48Content)
})

afterAll(async () => {
  await ctx?.close()
})

it('REQ-299 (cenário 1): as dimensões publicadas em ordem de releaseOrder, sem o rascunho', async () => {
  const response = await request(ctx.app.getHttpServer())
    .get('/catalog/dimensions')
    .expect(200)

  expect(response.body).toEqual([
    {
      dimensionCardId: 'fixture.test-dimension',
      name: 'Dimensão de Teste',
      collectionId: 'fixture',
      collectionName: 'Coleção de Teste',
      releaseOrder: 1,
      imageUrl: null,
      thumbnailUrl: null,
    },
    {
      dimensionCardId: 'fixture-next.next-dimension',
      name: 'Segunda Dimensão',
      collectionId: 'fixture-next',
      collectionName: 'Coleção Sucessora',
      releaseOrder: 2,
      imageUrl: null,
      thumbnailUrl: null,
    },
  ])
})
