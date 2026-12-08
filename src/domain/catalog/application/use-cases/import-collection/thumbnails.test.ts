import { beforeEach, describe, expect, it } from 'vitest'

import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import {
  base64Of,
  makeSeededPng,
  pngAssetId,
} from '../../../../../../test/factories/make-asset-file'
import { makeAttributeCard } from '../../../../../../test/factories/make-card'
import { FakeCardInputParser } from '../../../../../../test/fakes/fake-card-input-parser'
import { FakeClassInputParser } from '../../../../../../test/fakes/fake-class-input-parser'
import {
  FAKE_THUMBNAIL,
  FixedThumbnailGenerator,
} from '../../../../../../test/fakes/fixed-thumbnail-generator'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { Sha256Hasher } from '../../../../../../test/fakes/sha256-hasher'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

import { ImportCollectionUseCase } from '.'

const IMAGE = makeSeededPng(1)
const ID = pngAssetId(IMAGE)

let store: InMemoryContentStore
let catalog: InMemoryAssetCatalog
let storage: InMemoryAssetStorage
let thumbnails: FixedThumbnailGenerator
let sut: ImportCollectionUseCase

const file = () => ({
  formatVersion: 2,
  collection: { id: 'fixture', name: 'Coleção', description: '' },
  cards: [{ status: 'published', card: makeAttributeCard({ artAssetId: ID }) }],
  assets: [{ id: ID, contentType: 'image/png', base64: base64Of(IMAGE) }],
})

describe('ImportCollectionUseCase — miniaturas (REQ-236)', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    catalog = new InMemoryAssetCatalog()
    storage = new InMemoryAssetStorage()
    thumbnails = new FixedThumbnailGenerator()
    sut = new ImportCollectionUseCase(
      store,
      new FakeCardInputParser(),
      new FakeClassInputParser(),
      new InMemoryPartiesRepository(),
      catalog,
      storage,
      new Sha256Hasher(),
      thumbnails
    )
  })

  it('REQ-236: asset novo do arquivo → grava também a miniatura', async () => {
    const result = await sut.execute({ body: file() })

    expect(result.isRight()).toBe(true)
    expect(storage.files.get(ID)).toEqual(IMAGE)
    expect(storage.files.get(`thumbs/${ID}.webp`)).toEqual(FAKE_THUMBNAIL)
  })

  it('REQ-236: miniatura que não sai → o arquivo é recusado (assets.0 invalidAsset) e nada é gravado', async () => {
    thumbnails.fail()

    const result = await sut.execute({ body: file() })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect((result.value as ContentInvalidError).details.fields).toContainEqual(
      {
        path: 'assets.0',
        reason: 'invalidAsset',
      }
    )
    expect(store.collections).toEqual([])
    expect(catalog.items).toEqual([])
    expect(storage.files.size).toBe(0)
  })

  it('REQ-236: asset que já existe no servidor não gera miniatura de novo', async () => {
    await sut.execute({ body: file() })
    store.collections = []
    thumbnails.calls = 0

    const again = await sut.execute({ body: file() })

    expect(again.isRight()).toBe(true)
    expect(thumbnails.calls).toBe(0)
  })

  it('REQ-237: o export traz imageUrl e o import ignora também thumbnailUrl nas cartas', async () => {
    const card: Record<string, unknown> = {
      ...makeAttributeCard({ artAssetId: ID }),
      imageUrl: 'http://x/a.png',
      thumbnailUrl: 'http://x/thumbs/a.png.webp',
    }
    const body = { ...file(), cards: [{ status: 'published', card }] }

    const result = await sut.execute({ body })

    expect(result.isRight()).toBe(true)
    const stored = store.cards[0]?.card as Record<string, unknown>
    expect(stored).not.toHaveProperty('thumbnailUrl')
    expect(stored).not.toHaveProperty('imageUrl')
  })
})
