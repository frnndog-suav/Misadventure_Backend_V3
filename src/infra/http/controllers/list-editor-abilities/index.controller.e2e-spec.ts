import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  CONTENT_INVALID,
  createContentApp,
} from '../../../../../test/content-app'

describe('GET /lab/content/abilities (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  async function list(query: string) {
    return request(ctx.app.getHttpServer()).get(
      `/lab/content/abilities${query}`
    )
  }

  const ids = (body: { items: { id: string }[] }) =>
    body.items.map(({ id }) => id)

  it('REQ-260 (cenário "Lista paginada"): pageSize=25 → 200 com total ≥ 3, página 1 e ordem por nome', async () => {
    const response = await list('?pageSize=25')

    expect(response.status).toBe(200)
    expect(response.body.total).toBeGreaterThanOrEqual(3)
    expect(response.body).toMatchObject({ page: 1, pageSize: 25 })
    expect(ids(response.body)).toEqual([
      'fixture.flame-cut',
      'pony-rest',
      'fixture.shatter',
      'cleave',
      'fixture.sword-only',
    ])
    expect(response.body.items[0]).toEqual({
      id: 'fixture.flame-cut',
      name: 'Corte Flamejante',
      status: 'published',
      holder: 'player',
      form: 'targeted',
      element: 'fire',
      timing: 'combat',
      usedByCount: 0,
    })
  })

  it('REQ-260: pageSize=30 → 400 CONTENT_INVALID em pageSize', async () => {
    const response = await list('?pageSize=30')

    expect(response.status).toBe(400)
    expect(response.body.error).toMatchObject({
      ...CONTENT_INVALID,
      details: {
        fields: [{ path: 'pageSize', message: expect.any(String) }],
      },
    })
  })

  it('REQ-260 (cenário "Filtros"): holder=enemy → só E; inUse=false → só sem uso; q=flame → H', async () => {
    const enemy = await list('?holder=enemy')
    const unused = await list('?inUse=false')
    const search = await list('?q=flame')

    expect(ids(enemy.body)).toEqual(['fixture.shatter'])
    expect(
      unused.body.items.every(
        ({ usedByCount }: { usedByCount: number }) => usedByCount === 0
      )
    ).toBe(true)
    expect(ids(search.body)).toEqual(['fixture.flame-cut'])
  })

  it('REQ-260 (cenário "Compatível"): arma Espada → H e R, não E; torso → H, sem R nem E', async () => {
    const sword = await list('?fitHolder=player&fitSlot=weapon&fitTag=Espada')
    const torso = await list('?fitHolder=player&fitSlot=torso')

    expect(ids(sword.body)).toEqual([
      'fixture.flame-cut',
      'pony-rest',
      'cleave',
      'fixture.sword-only',
    ])
    expect(ids(torso.body)).toEqual([
      'fixture.flame-cut',
      'pony-rest',
      'cleave',
    ])
  })

  it('REQ-260: fitTag repetido e filtro desconhecido', async () => {
    const repeated = await list('?fitSlot=weapon&fitTag=Adaga&fitTag=Espada')
    const unknown = await list('?holder=monster')

    expect(ids(repeated.body)).toEqual([
      'fixture.flame-cut',
      'pony-rest',
      'cleave',
      'fixture.sword-only',
    ])
    expect(unknown.status).toBe(400)
  })
})
