import { beforeEach, describe, expect, it } from 'vitest'

import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { ExportCollectionUseCase } from '@/domain/catalog/application/use-cases/export-collection'
import { makeAttributeCard } from '../../../../../../test/factories/make-card'
import {
  base64Of,
  makeSeededPng,
  pngAssetId,
} from '../../../../../../test/factories/make-asset-file'
import { FakeCardInputParser } from '../../../../../../test/fakes/fake-card-input-parser'
import { FakeClassInputParser } from '../../../../../../test/fakes/fake-class-input-parser'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { Sha256Hasher } from '../../../../../../test/fakes/sha256-hasher'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

import { ImportCollectionUseCase } from '.'

const IMAGE = makeSeededPng(1)
const ID = pngAssetId(IMAGE)
const collection = { id: 'fixture', name: 'Coleção', description: '' }

let store: InMemoryContentStore
let catalog: InMemoryAssetCatalog
let storage: InMemoryAssetStorage
let sut: ImportCollectionUseCase

const assetFile = (bytes = IMAGE, id = pngAssetId(bytes)) => ({
  id,
  contentType: 'image/png',
  base64: base64Of(bytes),
})

function file(overrides: Record<string, unknown> = {}) {
  return {
    formatVersion: 2,
    collection,
    cards: [
      {
        status: 'published',
        card: makeAttributeCard({ artAssetId: ID }),
      },
    ],
    assets: [assetFile()],
    ...overrides,
  }
}

function makeSut() {
  store = new InMemoryContentStore()
  catalog = new InMemoryAssetCatalog()
  storage = new InMemoryAssetStorage()
  sut = new ImportCollectionUseCase(
    store,
    new FakeCardInputParser(),
    new FakeClassInputParser(),
    new InMemoryPartiesRepository(),
    catalog,
    storage,
    new Sha256Hasher()
  )
}

async function problems(body: unknown, replace?: string) {
  const result = await sut.execute({ body, replace })
  expect(result.isLeft()).toBe(true)
  if (result.isRight()) return null
  return (result.value as ContentInvalidError | ContentIdTakenError).details
    .fields
}

function expectNothingWritten() {
  expect(store.collections).toEqual([])
  expect(store.cards).toEqual([])
  expect(catalog.items).toEqual([])
  expect(storage.files.size).toBe(0)
}

describe('ImportCollectionUseCase — assets do arquivo (REQ-210)', () => {
  beforeEach(makeSut)

  it('REQ-210: v2 com asset que falta no servidor → grava arquivo e catálogo, e a carta cita o asset', async () => {
    const result = await sut.execute({ body: file() })

    expect(result.isRight()).toBe(true)
    expect(storage.files.get(ID)).toEqual(IMAGE)
    expect(catalog.items).toEqual([
      {
        id: ID,
        nickname: null,
        originAlias: null,
        originId: null,
        contentType: 'image/png',
        bytes: IMAGE.length,
        width: 4,
        height: 2,
      },
    ])
    expect(store.cards[0]?.card.artAssetId).toBe(ID)
  })

  it('REQ-210: o import aceita o formato 1 (sem assets) e o v2 sem a chave assets', async () => {
    const v1 = await sut.execute({
      body: file({ formatVersion: 1, assets: undefined, cards: [] }),
    })
    expect(v1.isRight()).toBe(true)
    store.collections = []
    const v2 = await sut.execute({
      body: file({ assets: undefined, cards: [] }),
    })
    expect(v2.isRight()).toBe(true)
    expect(catalog.items).toEqual([])
  })

  it('REQ-210: export e import em servidor sem o asset reproduzem coleção e imagem', async () => {
    await sut.execute({ body: file() })
    const exported = await new ExportCollectionUseCase(
      store,
      catalog,
      storage
    ).execute({ collectionId: 'fixture' })
    expect(exported.isRight()).toBe(true)
    if (exported.isLeft()) return
    const body = JSON.parse(
      JSON.stringify({
        ...exported.value.file,
        assets: exported.value.file.assets.map((asset) => ({
          id: asset.id,
          contentType: asset.contentType,
          base64: base64Of(asset.bytes),
        })),
      })
    ) as unknown

    makeSut()
    const result = await sut.execute({ body })

    expect(result.isRight()).toBe(true)
    expect(storage.files.get(ID)).toEqual(IMAGE)
    expect(catalog.items.map(({ id }) => id)).toEqual([ID])
  })

  it('REQ-210: conteúdo alterado (hash não bate com o id) → assets.0, nada gravado', async () => {
    const tampered = { ...assetFile(), base64: base64Of(makeSeededPng(9)) }

    expect(await problems(file({ assets: [tampered] }))).toContainEqual({
      path: 'assets.0',
      reason: 'invalidAsset',
    })
    expectNothingWritten()
  })

  it('REQ-210: base64 inválido, tipo declarado diferente do conteúdo, tipo desconhecido e id sem extensão → assets.N', async () => {
    const other = makeSeededPng(2)
    const body = file({
      cards: [],
      assets: [
        { ...assetFile(), base64: 'não é base64' },
        { ...assetFile(other), contentType: 'image/jpeg' },
        { ...assetFile(other), contentType: 'image/svg+xml' },
        { ...assetFile(other), id: new Sha256Hasher().sha256Hex(other) },
        assetFile(makeSeededPng(3)),
      ],
    })

    expect(await problems(body)).toEqual([
      { path: 'assets.0', reason: 'invalidAsset' },
      { path: 'assets.1', reason: 'invalidAsset' },
      { path: 'assets.2', reason: 'invalidAsset' },
      { path: 'assets.3', reason: 'invalidAsset' },
    ])
    expectNothingWritten()
  })

  it('REQ-210: conteúdo que não é imagem, ou acima de 2 MB → assets.N', async () => {
    const text = new TextEncoder().encode('isto não é uma imagem de verdade')
    const big = new Uint8Array(2 * 1024 * 1024 + 1)
    big.set(makeSeededPng(1))

    expect(
      await problems(
        file({ cards: [], assets: [assetFile(text), assetFile(big)] })
      )
    ).toEqual([
      { path: 'assets.0', reason: 'invalidAsset' },
      { path: 'assets.1', reason: 'invalidAsset' },
    ])
  })

  it('REQ-210: assets que não é lista e entrada que não é objeto → problemas de forma', async () => {
    expect(await problems(file({ assets: 'x' }))).toContainEqual({
      path: 'assets',
      reason: 'invalidFormat',
    })
    expect(await problems(file({ cards: [], assets: [42] }))).toEqual([
      { path: 'assets.0', reason: 'notAnObject' },
    ])
  })

  it('REQ-210: asset inválido junto de outro problema do arquivo → todos juntos, nada gravado', async () => {
    const out = await problems(
      file({ formatVersion: 3, assets: [{ ...assetFile(), base64: '!' }] })
    )

    expect(out).toContainEqual({
      path: 'formatVersion',
      reason: 'unsupportedFormatVersion',
    })
    expect(out).toContainEqual({ path: 'assets.0', reason: 'invalidAsset' })
    expectNothingWritten()
  })

  it('REQ-210: carta que cita asset que não está no servidor nem no arquivo → cards.N.card.artAssetId', async () => {
    expect(await problems(file({ assets: [] }))).toEqual([
      { path: 'cards.0.card.artAssetId', reason: 'assetNotFound' },
    ])
    expectNothingWritten()
  })

  it('REQ-210: conflito de id (409) não grava imagem', async () => {
    store.collections = [collection]

    const result = await sut.execute({ body: file() })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toBeInstanceOf(ContentIdTakenError)
    expect(catalog.items).toEqual([])
    expect(storage.files.size).toBe(0)
  })

  it('REQ-210 / REQ-241: import restaura o arquivo ausente e preserva a origem do hash existente', async () => {
    const origin = { originAlias: 'Bosque', originId: 'bosque' }
    await catalog.save({
      id: ID,
      nickname: null,
      ...origin,
      contentType: 'image/png',
      bytes: IMAGE.length,
      width: 4,
      height: 2,
    })

    const result = await sut.execute({
      body: file({ assets: [assetFile(), assetFile()] }),
    })

    expect(result.isRight()).toBe(true)
    expect(catalog.items).toHaveLength(1)
    expect(catalog.items[0]).toMatchObject(origin)
    expect(storage.files.get(ID)).toEqual(IMAGE)
  })

  it('REQ-210: sem as portas de armazenamento e hash, assets do arquivo são ignorados', async () => {
    sut = new ImportCollectionUseCase(
      store,
      new FakeCardInputParser(),
      new FakeClassInputParser(),
      new InMemoryPartiesRepository()
    )

    const result = await sut.execute({ body: file({ cards: [] }) })

    expect(result.isRight()).toBe(true)
    expect(storage.files.size).toBe(0)
  })
})
