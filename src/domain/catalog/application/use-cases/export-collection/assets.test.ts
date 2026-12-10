import { beforeEach, describe, expect, it } from 'vitest'

import { makeAttributeCard } from '../../../../../../test/factories/make-card'
import {
  makeSeededPng,
  pngAssetId,
} from '../../../../../../test/factories/make-asset-file'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'

import { ExportCollectionUseCase } from '.'

const IMAGE_A = makeSeededPng(1)
const IMAGE_B = makeSeededPng(2)
const IMAGE_C = makeSeededPng(3)
const ID_A = pngAssetId(IMAGE_A)
const ID_B = pngAssetId(IMAGE_B)
const ID_C = pngAssetId(IMAGE_C)

let store: InMemoryContentStore
let catalog: InMemoryAssetCatalog
let storage: InMemoryAssetStorage
let sut: ExportCollectionUseCase

async function addAsset(id: string, bytes: Uint8Array) {
  await catalog.save({
    id,
    nickname: null,
    originAlias: null,
    originId: null,
    contentType: 'image/png',
    bytes: bytes.length,
    width: 4,
    height: 2,
  })
  await storage.put(id, bytes)
}

describe('ExportCollectionUseCase — assets (REQ-210)', () => {
  beforeEach(async () => {
    store = new InMemoryContentStore()
    catalog = new InMemoryAssetCatalog()
    storage = new InMemoryAssetStorage()
    store.collections = [
      { id: 'fixture', name: 'Coleção de Teste', description: 'Teste.' },
      { id: 'other', name: 'Outra', description: '' },
    ]
    sut = new ExportCollectionUseCase(store, catalog, storage)
    await addAsset(ID_A, IMAGE_A)
    await addAsset(ID_B, IMAGE_B)
    await addAsset(ID_C, IMAGE_C)
  })

  it('REQ-210: formatVersion 2 com os assets citados, cada um uma vez, em ordem de id', async () => {
    store.cards = [
      {
        status: 'published',
        card: makeAttributeCard({ id: 'fixture.z', artAssetId: ID_B }),
      },
      {
        status: 'draft',
        card: makeAttributeCard({ id: 'fixture.a', artAssetId: ID_A }),
      },
      {
        status: 'draft',
        card: makeAttributeCard({ id: 'fixture.m', artAssetId: ID_B }),
      },
      {
        status: 'published',
        card: makeAttributeCard({
          id: 'other.x',
          collectionId: 'other',
          artAssetId: ID_C,
        }),
      },
    ]

    const result = await sut.execute({ collectionId: 'fixture' })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.file.formatVersion).toBe(2)
    const expected = [
      { id: ID_A, contentType: 'image/png', bytes: IMAGE_A },
      { id: ID_B, contentType: 'image/png', bytes: IMAGE_B },
    ].sort((a, b) => a.id.localeCompare(b.id))
    expect(result.value.file.assets).toEqual(expected)
  })

  it('REQ-210: cartas sem arte → assets vazio', async () => {
    store.cards = [{ status: 'draft', card: makeAttributeCard() }]

    const result = await sut.execute({ collectionId: 'fixture' })

    expect(result.isRight() && result.value.file.assets).toEqual([])
  })

  it('REQ-210: asset citado que não está no catálogo ou sem arquivo é omitido', async () => {
    await catalog.delete(ID_A)
    await storage.delete(ID_B)
    store.cards = [
      {
        status: 'draft',
        card: makeAttributeCard({ id: 'fixture.a', artAssetId: ID_A }),
      },
      {
        status: 'draft',
        card: makeAttributeCard({ id: 'fixture.b', artAssetId: ID_B }),
      },
      {
        status: 'draft',
        card: makeAttributeCard({ id: 'fixture.c', artAssetId: ID_C }),
      },
    ]

    const result = await sut.execute({ collectionId: 'fixture' })

    expect(
      result.isRight() && result.value.file.assets.map(({ id }) => id)
    ).toEqual([ID_C])
  })
})
