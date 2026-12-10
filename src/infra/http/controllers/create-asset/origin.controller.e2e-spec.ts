import { once } from 'node:events'
import { mkdir, readdir, readFile, rmdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { createContentApp } from '../../../../../test/content-app'

const PATH = '/lab/content/assets'
const RED = 'test/fixtures/assets/red-4x2.png'
const BLUE = 'test/fixtures/assets/blue-1x1.webp'
const FIRST = { originAlias: 'Bosque', originId: 'bosque' }
const SECOND = { originAlias: 'Ruínas', originId: 'ruinas' }
const NONE = { originAlias: null, originId: null }
const LEGACY = {
  id: 'a.png',
  contentType: 'image/png',
  bytes: 10,
  width: 4,
  height: 2,
}

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('REQ-241: origem da arte via multipart', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const api = () => request(ctx.app.getHttpServer())
  const upload = (file = RED) => api().post(PATH).attach('file', file)

  beforeAll(async () => {
    ctx = await createContentApp(
      (root) => writeFile(join(root, 'assets.json'), JSON.stringify([LEGACY])),
      { realThumbnails: true }
    )
    await ctx.app.listen(0, '127.0.0.1')
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    if (!ctx) return
    const catalog = ctx.app.get(AssetCatalog)
    for (const { id } of await catalog.list()) {
      if (id !== LEGACY.id) await api().delete(`${PATH}/${id}`).expect(204)
    }
  })

  afterAll(async () => {
    await ctx?.close()
  })

  it('valida campos ausentes, vazios e repetidos para hashes novos e existentes', async () => {
    const assetsPath = join(ctx.root, 'assets')
    const filesBefore = await readdir(assetsPath, { recursive: true })
    const check = async () => {
      for (const [fields, paths] of [
        [{ originAlias: 'Bosque' }, ['originId']],
        [{ originId: 'bosque' }, ['originAlias']],
        [{ originAlias: '', originId: '  ' }, ['originAlias', 'originId']],
        [
          { originAlias: ['Bosque', 'Bosque'], originId: 'bosque' },
          ['originAlias'],
        ],
        [
          { originAlias: 'Bosque', originId: ['bosque', 'ruinas'] },
          ['originId'],
        ],
      ] as const) {
        const pending = upload()
        for (const [field, values] of Object.entries(fields)) {
          for (const value of Array.isArray(values) ? values : [values]) {
            pending.field(field, value)
          }
        }
        const { body } = await pending.expect(400)
        expect(body.error).toMatchObject({
          code: 'CONTENT_INVALID',
          details: {
            fields: paths.map((path) => expect.objectContaining({ path })),
          },
        })
      }
    }
    await check()
    const catalogPath = join(ctx.root, 'assets.json')
    expect(JSON.parse(await readFile(catalogPath, 'utf8'))).toEqual([LEGACY])
    expect(await readdir(assetsPath, { recursive: true })).toEqual(filesBefore)

    const { body: created } = await upload().expect(201)
    expect(created).toMatchObject(NONE)
    await check()
    const { body: reused } = await upload().field(FIRST).expect(201)
    expect(reused).toEqual(created)
  })

  it('reabre o mesmo conteúdo, preserva a origem após PATCH e lista o legado', async () => {
    const { body: created } = await upload()
      .field({ originAlias: '  Bosque  ', originId: ' bosque ' })
      .expect(201)
    expect(created).toMatchObject(FIRST)
    const { id } = created as { id: string }
    const patched = await api()
      .patch(`${PATH}/${id}`)
      .send({ nickname: 'Arte' })
      .expect(200)
    expect(patched.body).toMatchObject({ ...FIRST, nickname: 'Arte' })

    await ctx.restart()
    await ctx.app.listen(0, '127.0.0.1')
    const persisted = { id, ...FIRST, nickname: 'Arte' }
    for (const query of ['', '?include=linkedCards']) {
      const { body } = await api()
        .get(PATH + query)
        .expect(200)
      expect(body).toEqual([
        expect.objectContaining({ id: LEGACY.id, ...NONE }),
        expect.objectContaining(persisted),
      ])
    }
  })

  it.each([FIRST, NONE])(
    'deduplica pedidos simultâneos e preserva o vencedor %j',
    async (winner) => {
      const catalog = ctx.app.get(AssetCatalog)
      const save = catalog.save.bind(catalog)
      const entered = deferred()
      const release = deferred()
      vi.spyOn(catalog, 'save').mockImplementationOnce(async (asset) => {
        entered.resolve()
        await release.promise
        return save(asset)
      })
      const first = (
        winner.originAlias === null ? upload() : upload().field(FIRST)
      )
        .expect(201)
        .then((response) => response.body)
      await Promise.race([entered.promise, first])
      const arrived = once(ctx.app.getHttpServer(), 'request')
      const second = upload()
        .field(SECOND)
        .expect(201)
        .then((response) => response.body)
      await arrived
      release.resolve()
      const [created, reused] = await Promise.all([first, second])

      expect(created).toMatchObject(winner)
      expect(reused).toEqual(created)
      const independent = await upload(BLUE).field(SECOND).expect(201)
      expect(independent.body).toMatchObject(SECOND)
      expect(independent.body.id).not.toBe(created.id)
      const { body } = await api().get(PATH).expect(200)
      expect(body).toEqual([
        independent.body,
        expect.objectContaining({ id: LEGACY.id }),
        created,
      ])
    }
  )

  it('permite que o segundo upload crie o hash após falha na publicação do primeiro', async () => {
    const catalog = ctx.app.get(AssetCatalog)
    const save = catalog.save.bind(catalog)
    const catalogPath = join(ctx.root, 'assets.json')
    const before = await readFile(catalogPath, 'utf8')
    const temporary = join(ctx.root, 'assets.json.tmp')
    let afterFailure: { onDisk: string; asset: unknown } | undefined
    const entered = deferred()
    const release = deferred()
    vi.spyOn(catalog, 'save').mockImplementationOnce(async (asset) => {
      entered.resolve()
      await release.promise
      await mkdir(temporary)
      try {
        return await save(asset)
      } finally {
        await rmdir(temporary)
        afterFailure = {
          onDisk: await readFile(catalogPath, 'utf8'),
          asset: await catalog.find(asset.id),
        }
      }
    })
    const first = upload()
      .field(FIRST)
      .expect(500)
      .then((response) => response)
    await Promise.race([entered.promise, first])
    const arrived = once(ctx.app.getHttpServer(), 'request')
    const second = upload()
      .field(SECOND)
      .expect(201)
      .then((response) => response)
    await arrived
    release.resolve()
    const [failed, created] = await Promise.all([first, second])
    expect(failed.body.error.code).toBe('INTERNAL_ERROR')
    expect(afterFailure).toEqual({ onDisk: before, asset: null })
    expect(created.body).toMatchObject(SECOND)
    const { body } = await api().get(PATH).expect(200)
    expect(body).toEqual([
      expect.objectContaining({ id: LEGACY.id }),
      created.body,
    ])
  })
})
