import { beforeEach, describe, expect, it } from 'vitest'

import {
  FAKE_THUMBNAIL,
  FixedThumbnailGenerator,
} from '../../../test/fakes/fixed-thumbnail-generator'
import { InMemoryAssetStorage } from '../../../test/fakes/in-memory-asset-storage'
import { InMemoryAssetCatalog } from '../../../test/repositories/in-memory-asset-catalog'

import { generateMissingThumbnails } from './generate-missing-thumbnails'

const asset = (id: string) => ({
  id,
  nickname: null,
  originAlias: null,
  originId: null,
  contentType: 'image/png' as const,
  bytes: 3,
  width: 4,
  height: 2,
})

let catalog: InMemoryAssetCatalog
let storage: InMemoryAssetStorage
let generator: FixedThumbnailGenerator

const run = () => generateMissingThumbnails(catalog, storage, generator)

describe('generateMissingThumbnails (REQ-238)', () => {
  beforeEach(() => {
    catalog = new InMemoryAssetCatalog()
    storage = new InMemoryAssetStorage()
    generator = new FixedThumbnailGenerator()
  })

  it('REQ-238: gera a miniatura dos assets que não têm e informa quantas', async () => {
    catalog.items = [asset('a.png'), asset('b.png')]
    await storage.put('a.png', Uint8Array.from([1]))
    await storage.put('b.png', Uint8Array.from([2]))

    const report = await run()

    expect(report).toEqual({ generated: 2, failed: [] })
    expect(storage.files.get('thumbs/a.png.webp')).toEqual(FAKE_THUMBNAIL)
    expect(storage.files.get('thumbs/b.png.webp')).toEqual(FAKE_THUMBNAIL)
  })

  it('REQ-238: não toca nas miniaturas que já existem', async () => {
    catalog.items = [asset('a.png'), asset('b.png')]
    await storage.put('a.png', Uint8Array.from([1]))
    await storage.put('b.png', Uint8Array.from([2]))
    const existing = Uint8Array.from([9, 9])
    await storage.put('thumbs/a.png.webp', existing)

    const report = await run()

    expect(report).toEqual({ generated: 1, failed: [] })
    expect(storage.files.get('thumbs/a.png.webp')).toBe(existing)
    expect(generator.calls).toBe(1)
  })

  it('REQ-238: informa os que falharam (imagem ilegível ou arquivo ausente) e segue com os outros', async () => {
    catalog.items = [asset('a.png'), asset('b.png'), asset('c.png')]
    await storage.put('a.png', Uint8Array.from([1]))
    await storage.put('c.png', Uint8Array.from([3]))
    generator.fail()

    const bad = await run()

    expect(bad).toEqual({ generated: 0, failed: ['a.png', 'b.png', 'c.png'] })
    expect(storage.files.has('thumbs/a.png.webp')).toBe(false)

    generator.fail(false)
    const retry = await run()
    expect(retry).toEqual({ generated: 2, failed: ['b.png'] })
  })

  it('REQ-238: sem assets, não faz nada', async () => {
    expect(await run()).toEqual({ generated: 0, failed: [] })
  })
})
