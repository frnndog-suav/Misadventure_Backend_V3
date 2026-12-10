import { beforeEach, describe, expect, it } from 'vitest'

import { CreateCollectionUseCase } from '@/domain/catalog/application/use-cases/create-collection'
import { ExportCollectionUseCase } from '@/domain/catalog/application/use-cases/export-collection'
import { ImportCollectionUseCase } from '@/domain/catalog/application/use-cases/import-collection'
import { ListCollectionsUseCase } from '@/domain/catalog/application/use-cases/list-collections'
import { ListEditorCollectionsUseCase } from '@/domain/catalog/application/use-cases/list-editor-collections'
import { UpdateCollectionUseCase } from '@/domain/catalog/application/use-cases/update-collection'
import {
  makeSeededPng,
  pngAssetId,
} from '../../../../../../test/factories/make-asset-file'
import { makeCollection } from '../../../../../../test/factories/make-card'
import { FakeCardInputParser } from '../../../../../../test/fakes/fake-card-input-parser'
import { FakeClassInputParser } from '../../../../../../test/fakes/fake-class-input-parser'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { Sha256Hasher } from '../../../../../../test/fakes/sha256-hasher'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

/**
 * REQ-230 (D-184, D-190): capa da coleção (`coverAssetId`) ao criar, alterar,
 * listar, exportar e importar.
 */

const IMAGE = makeSeededPng(11)
const COVER = pngAssetId(IMAGE)
const NOT_FOUND = [{ path: 'coverAssetId', reason: 'assetNotFound' }]

let store: InMemoryContentStore
let assets: InMemoryAssetCatalog
let storage: InMemoryAssetStorage

async function seedAsset() {
  await assets.save({
    id: COVER,
    nickname: null,
    originAlias: null,
    originId: null,
    contentType: 'image/png',
    bytes: IMAGE.length,
    width: 4,
    height: 2,
  })
  await storage.put(COVER, IMAGE)
}

async function fieldsOf(
  promise: Promise<{ isLeft(): boolean; value: unknown }>
) {
  const result = await promise
  expect(result.isLeft()).toBe(true)
  return (result.value as { details?: { fields?: unknown } }).details?.fields
}

beforeEach(async () => {
  store = new InMemoryContentStore()
  assets = new InMemoryAssetCatalog()
  storage = new InMemoryAssetStorage()
  await seedAsset()
})

describe('REQ-230: criar coleção', () => {
  let sut: CreateCollectionUseCase
  beforeEach(() => {
    sut = new CreateCollectionUseCase(store, assets)
  })
  const body = { id: 'bosque', name: 'Bosque', description: '' }

  it('REQ-230: com coverAssetId existente → grava e devolve na EditorCollection', async () => {
    const result = await sut.execute({
      body: { ...body, coverAssetId: COVER },
    })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.collection.coverAssetId).toBe(COVER)
    expect(store.collections[0]?.coverAssetId).toBe(COVER)
  })

  it('REQ-230: ausente → null', async () => {
    const result = await sut.execute({ body })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.collection.coverAssetId).toBeNull()
    expect(store.collections[0]?.coverAssetId ?? null).toBeNull()
  })

  it('REQ-230: null explícito → null', async () => {
    const result = await sut.execute({ body: { ...body, coverAssetId: null } })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.collection.coverAssetId).toBeNull()
  })

  it('REQ-230: asset inexistente → assetNotFound em coverAssetId e nada é gravado', async () => {
    const fields = await fieldsOf(
      sut.execute({ body: { ...body, coverAssetId: 'nope.png' } })
    )

    expect(fields).toEqual(NOT_FOUND)
    expect(store.collections).toEqual([])
  })

  it('REQ-230: coverAssetId que não é texto → invalidFormat', async () => {
    const fields = await fieldsOf(
      sut.execute({ body: { ...body, coverAssetId: 7 } })
    )

    expect(fields).toEqual([{ path: 'coverAssetId', reason: 'invalidFormat' }])
  })
})

describe('REQ-230: alterar coleção', () => {
  let sut: UpdateCollectionUseCase
  beforeEach(() => {
    store.collections = [
      { id: 'bosque', name: 'Bosque', description: '', coverAssetId: null },
    ]
    sut = new UpdateCollectionUseCase(store, assets)
  })

  it('REQ-230: PATCH com coverAssetId existente → grava', async () => {
    const result = await sut.execute({
      collectionId: 'bosque',
      body: { coverAssetId: COVER },
    })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.collection.coverAssetId).toBe(COVER)
    expect(store.collections[0]?.coverAssetId).toBe(COVER)
  })

  it('REQ-230: PATCH sem o campo → mantém a capa', async () => {
    store.collections = [
      { id: 'bosque', name: 'Bosque', description: '', coverAssetId: COVER },
    ]

    const result = await sut.execute({
      collectionId: 'bosque',
      body: { name: 'Novo' },
    })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.collection.coverAssetId).toBe(COVER)
  })

  it('REQ-230: PATCH com null → remove a capa', async () => {
    store.collections = [
      { id: 'bosque', name: 'Bosque', description: '', coverAssetId: COVER },
    ]

    const result = await sut.execute({
      collectionId: 'bosque',
      body: { coverAssetId: null },
    })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.collection.coverAssetId).toBeNull()
    expect(store.collections[0]?.coverAssetId).toBeNull()
  })

  it('REQ-230: PATCH com asset inexistente → assetNotFound e nada muda', async () => {
    const fields = await fieldsOf(
      sut.execute({
        collectionId: 'bosque',
        body: { coverAssetId: 'nope.png' },
      })
    )

    expect(fields).toEqual(NOT_FOUND)
    expect(store.collections[0]?.coverAssetId).toBeNull()
  })
})

describe('REQ-230: resumos', () => {
  it('REQ-230: EditorCollectionSummary traz coverAssetId (null no conteúdo legado)', async () => {
    store.collections = [
      { id: 'a', name: 'A', description: '', coverAssetId: COVER },
      { id: 'b', name: 'B', description: '' },
    ]

    const result = await new ListEditorCollectionsUseCase(store).execute()

    expect(
      result.value.collections.map(({ id, coverAssetId }) => [id, coverAssetId])
    ).toEqual([
      ['a', COVER],
      ['b', null],
    ])
  })

  it('REQ-230: CollectionSummary do catálogo traz coverAssetId (null no conteúdo legado)', async () => {
    const catalog = new InMemoryCardCatalog()
    catalog.collections = [
      makeCollection({ id: 'a', name: 'A', coverAssetId: COVER }),
      makeCollection({ id: 'b', name: 'B' }),
    ]

    const result = await new ListCollectionsUseCase(catalog).execute()

    expect(
      result.value.collections.map(({ id, coverAssetId }) => [id, coverAssetId])
    ).toEqual([
      ['a', COVER],
      ['b', null],
    ])
  })
})

describe('REQ-230: export e import', () => {
  function exporter() {
    return new ExportCollectionUseCase(store, assets, storage)
  }
  function importer() {
    return new ImportCollectionUseCase(
      store,
      new FakeCardInputParser(),
      new FakeClassInputParser(),
      new InMemoryPartiesRepository(),
      assets,
      storage,
      new Sha256Hasher()
    )
  }

  it('REQ-230: export leva coverAssetId e a imagem entra em assets', async () => {
    store.collections = [
      { id: 'fixture', name: 'C', description: '', coverAssetId: COVER },
    ]

    const result = await exporter().execute({ collectionId: 'fixture' })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.file.collection.coverAssetId).toBe(COVER)
    expect(result.value.file.assets.map(({ id }) => id)).toEqual([COVER])
  })

  it('REQ-230: export sem capa mantém o formato anterior (sem coverAssetId)', async () => {
    store.collections = [{ id: 'fixture', name: 'C', description: '' }]

    const result = await exporter().execute({ collectionId: 'fixture' })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.file.collection).toEqual({
      id: 'fixture',
      name: 'C',
      description: '',
    })
    expect(result.value.file.assets).toEqual([])
  })

  it('REQ-230: import com capa que existe no servidor → grava coverAssetId', async () => {
    const result = await importer().execute({
      body: {
        formatVersion: 2,
        collection: {
          id: 'fixture',
          name: 'C',
          description: '',
          coverAssetId: COVER,
        },
        cards: [],
        classes: [],
        assets: [],
      },
    })

    expect(result.isRight()).toBe(true)
    expect(store.collections[0]?.coverAssetId).toBe(COVER)
  })

  it('REQ-230: import com a capa só em assets do arquivo → grava a imagem e a capa', async () => {
    await assets.delete(COVER)
    await storage.delete(COVER)

    const result = await importer().execute({
      body: {
        formatVersion: 2,
        collection: {
          id: 'fixture',
          name: 'C',
          description: '',
          coverAssetId: COVER,
        },
        cards: [],
        classes: [],
        assets: [
          {
            id: COVER,
            contentType: 'image/png',
            base64: Buffer.from(IMAGE).toString('base64'),
          },
        ],
      },
    })

    expect(result.isRight()).toBe(true)
    expect(storage.files.get(COVER)).toEqual(IMAGE)
    expect(store.collections[0]?.coverAssetId).toBe(COVER)
  })

  it('REQ-230: import com capa inexistente → assetNotFound em collection.coverAssetId e nada é gravado', async () => {
    const fields = await fieldsOf(
      importer().execute({
        body: {
          formatVersion: 2,
          collection: {
            id: 'fixture',
            name: 'C',
            description: '',
            coverAssetId: 'nope.png',
          },
          cards: [],
          classes: [],
        },
      })
    )

    expect(fields).toEqual([
      { path: 'collection.coverAssetId', reason: 'assetNotFound' },
    ])
    expect(store.collections).toEqual([])
  })
})
