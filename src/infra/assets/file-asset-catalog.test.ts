import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

import { FileAssetCatalog, loadAssets } from './file-asset-catalog'

let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'asset-catalog-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

const asset = (id: string): TAsset => ({
  id,
  nickname: null,
  originAlias: null,
  originId: null,
  contentType: 'image/png',
  bytes: 10,
  width: 4,
  height: 2,
})

describe('loadAssets (REQ-206, D-168)', () => {
  it('REQ-206: sem assets.json, o catálogo é vazio', async () => {
    expect(await loadAssets(root)).toEqual({ ok: true, assets: [] })
  })

  it('REQ-206: lê a lista e devolve em ordem de id', async () => {
    await writeFile(
      join(root, 'assets.json'),
      JSON.stringify([asset('b.png'), asset('a.png')])
    )

    const result = await loadAssets(root)

    expect(result).toEqual({
      ok: true,
      assets: [asset('a.png'), asset('b.png')],
    })
  })

  it.each([
    ['JSON malformado', '{ nope'],
    ['não é lista', '{"id":"a.png"}'],
    ['sem id', '[{"contentType":"image/png","bytes":1,"width":1,"height":1}]'],
    [
      'tipo não aceito',
      '[{"id":"a.svg","contentType":"image/svg+xml","bytes":1,"width":1,"height":1}]',
    ],
    [
      'dimensão zero',
      '[{"id":"a.png","contentType":"image/png","bytes":1,"width":0,"height":1}]',
    ],
    ['id repetido', JSON.stringify([asset('a.png'), asset('a.png')])],
  ])('REQ-206: %s → conteúdo inválido', async (_label, content) => {
    await writeFile(join(root, 'assets.json'), content)

    const result = await loadAssets(root)

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.problems).toHaveLength(1)
  })
})

describe('FileAssetCatalog (REQ-206, REQ-207)', () => {
  it('REQ-214: carrega apelido legado e persiste a edição ao reabrir', async () => {
    const image = {
      id: 'a.png',
      contentType: 'image/png',
      bytes: 10,
      width: 4,
      height: 2,
    }
    await writeFile(join(root, 'assets.json'), JSON.stringify([image]))
    const loaded = await loadAssets(root)
    if (!loaded.ok) throw new Error('Catálogo inválido')
    const legacyOrigin = { originAlias: null, originId: null }
    expect(loaded.assets[0]).toEqual({
      ...image,
      ...legacyOrigin,
      nickname: null,
    })

    const catalog = new FileAssetCatalog(root, loaded.assets)
    await expect(catalog.updateNickname(image.id, 'Arte')).resolves.toEqual({
      ...image,
      ...legacyOrigin,
      nickname: 'Arte',
    })
    expect(await loadAssets(root)).toEqual({
      ok: true,
      assets: [{ ...image, ...legacyOrigin, nickname: 'Arte' }],
    })
  })

  it('REQ-241: reabre o catálogo com o par da primeira criação', async () => {
    const image = {
      ...asset('a.png'),
      originAlias: 'Bosque',
      originId: 'bosque',
    }
    const catalog = new FileAssetCatalog(root, [])
    await catalog.save(image)
    await catalog.updateNickname(image.id, 'Arte')

    const loaded = await loadAssets(root)
    if (!loaded.ok) throw new Error('Catálogo inválido')
    const reopened = new FileAssetCatalog(root, loaded.assets)
    await expect(reopened.save(asset(image.id))).resolves.toEqual({
      ...image,
      nickname: 'Arte',
    })
  })

  it('REQ-206: save grava assets.json em ordem de id e find acha', async () => {
    const catalog = new FileAssetCatalog(root, [])

    await catalog.save(asset('b.png'))
    await catalog.save(asset('a.png'))

    expect(await catalog.find('a.png')).toEqual(asset('a.png'))
    expect(await catalog.find('nope.png')).toBeNull()
    expect((await catalog.list()).map((a) => a.id)).toEqual(['a.png', 'b.png'])
    const onDisk = JSON.parse(
      await readFile(join(root, 'assets.json'), 'utf8')
    ) as TAsset[]
    expect(onDisk.map((a) => a.id)).toEqual(['a.png', 'b.png'])
  })

  it('REQ-207: delete tira do catálogo e do arquivo; o que existe depois do boot persiste', async () => {
    const catalog = new FileAssetCatalog(root, [asset('a.png'), asset('b.png')])

    await catalog.delete('a.png')

    expect((await catalog.list()).map((a) => a.id)).toEqual(['b.png'])
    const reloaded = await loadAssets(root)
    expect(reloaded).toEqual({ ok: true, assets: [asset('b.png')] })
  })

  it('REQ-206: gravações simultâneas não se perdem', async () => {
    const catalog = new FileAssetCatalog(root, [])

    await Promise.all(
      ['c.png', 'a.png', 'b.png', 'd.png'].map((id) => catalog.save(asset(id)))
    )

    const reloaded = await loadAssets(root)
    expect(reloaded.ok && reloaded.assets.map((a) => a.id)).toEqual([
      'a.png',
      'b.png',
      'c.png',
      'd.png',
    ])
  })
})
