import { beforeEach, describe, expect, it } from 'vitest'

import { CreateCardUseCase } from '@/domain/catalog/application/use-cases/create-card'
import { ImportCollectionUseCase } from '@/domain/catalog/application/use-cases/import-collection'
import { PublishCardUseCase } from '@/domain/catalog/application/use-cases/publish-card'
import { ReplaceCardUseCase } from '@/domain/catalog/application/use-cases/replace-card'
import { checkCatalogIntegrity } from '@/domain/catalog/enterprise/catalog-integrity'
import {
  makeAttributeCard,
  makeEffect,
  toCardInput,
} from '../../../../../../test/factories/make-card'
import { FakeCardInputParser } from '../../../../../../test/fakes/fake-card-input-parser'
import { FakeClassInputParser } from '../../../../../../test/fakes/fake-class-input-parser'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

/**
 * REQ-208: `artAssetId` precisa existir no catálogo de assets ao salvar,
 * publicar e importar (`CONTENT_INVALID`, path `artAssetId`).
 */

const ART = `${'a'.repeat(64)}.png`
const collection = { id: 'fixture', name: 'Coleção', description: '' }
const NOT_FOUND = { path: 'artAssetId', reason: 'assetNotFound' }

let store: InMemoryContentStore
let parser: FakeCardInputParser
let assets: InMemoryAssetCatalog

async function fieldsOf(
  promise: Promise<{ isLeft(): boolean; value: unknown }>
) {
  const result = await promise
  expect(result.isLeft()).toBe(true)
  return (result.value as { details?: { fields?: unknown } }).details?.fields
}

describe('REQ-208: arte da carta nos casos de uso', () => {
  beforeEach(async () => {
    store = new InMemoryContentStore()
    store.collections = [collection]
    parser = new FakeCardInputParser()
    assets = new InMemoryAssetCatalog()
    await assets.save({
      id: ART,
      nickname: null,
      originAlias: null,
      originId: null,
      contentType: 'image/png',
      bytes: 10,
      width: 4,
      height: 2,
    })
  })

  const body = (artAssetId: string | null | undefined) =>
    toCardInput(makeAttributeCard({ artAssetId }), 'strength-basic')

  it('REQ-208: integridade — id fora de assetIds → assetNotFound em artAssetId', () => {
    const issues = checkCatalogIntegrity({
      collections: [collection],
      cards: [makeAttributeCard({ artAssetId: 'nope.png' })],
      assetIds: new Set([ART]),
    })
    expect(issues).toEqual([
      {
        collectionId: 'fixture',
        cardId: 'fixture.strength-basic',
        field: 'artAssetId',
        reason: 'assetNotFound',
      },
    ])
  })

  it('REQ-208: integridade — sem assetIds, ou com null/ausente, não confere nada', () => {
    const cards = [
      makeAttributeCard({ id: 'fixture.a', artAssetId: 'nope.png' }),
      makeAttributeCard({ id: 'fixture.b', artAssetId: null }),
      makeAttributeCard({ id: 'fixture.c' }),
    ]
    expect(checkCatalogIntegrity({ collections: [collection], cards })).toEqual(
      []
    )
    expect(
      checkCatalogIntegrity({
        collections: [collection],
        cards: cards.slice(1),
        assetIds: new Set(),
      })
    ).toEqual([])
  })

  it('REQ-208: criar com asset existente → rascunho com artAssetId', async () => {
    const sut = new CreateCardUseCase(store, parser, assets)
    const result = await sut.execute({
      collectionId: 'fixture',
      body: body(ART),
    })
    expect(result.isRight()).toBe(true)
    expect(store.cards[0]?.card).toMatchObject({ artAssetId: ART })
  })

  it('REQ-208: criar com asset inexistente → CONTENT_INVALID em artAssetId; nada gravado', async () => {
    const sut = new CreateCardUseCase(store, parser, assets)
    const fields = await fieldsOf(
      sut.execute({ collectionId: 'fixture', body: body('nope.png') })
    )
    expect(fields).toEqual([NOT_FOUND])
    expect(store.cards).toEqual([])
  })

  it('REQ-208: artAssetId null ou ausente → aceito', async () => {
    const sut = new CreateCardUseCase(store, parser, assets)
    for (const art of [null, undefined]) {
      store.cards = []
      const result = await sut.execute({
        collectionId: 'fixture',
        body: body(art),
      })
      expect(result.isRight()).toBe(true)
    }
  })

  it('REQ-208: substituir com asset inexistente → CONTENT_INVALID; com existente → ok', async () => {
    store.cards = [{ status: 'draft', card: makeAttributeCard() }]
    const sut = new ReplaceCardUseCase(store, parser, assets)

    const fields = await fieldsOf(
      sut.execute({ cardId: 'fixture.strength-basic', body: body('nope.png') })
    )
    expect(fields).toEqual([NOT_FOUND])

    const ok = await sut.execute({
      cardId: 'fixture.strength-basic',
      body: body(ART),
    })
    expect(ok.isRight()).toBe(true)
  })

  it('REQ-208: publicar rascunho cujo asset sumiu → CONTENT_INVALID; nada publicado', async () => {
    store.cards = [
      { status: 'draft', card: makeAttributeCard({ artAssetId: 'gone.png' }) },
    ]
    const sut = new PublishCardUseCase(store, assets)
    const fields = await fieldsOf(
      sut.execute({ cardId: 'fixture.strength-basic' })
    )
    expect(fields).toEqual([NOT_FOUND])
    expect(store.cards[0]?.status).toBe('draft')
  })

  it('REQ-208: importar carta com imageUrl (vinda do export) → aceito, imageUrl ignorada', async () => {
    const sut = new ImportCollectionUseCase(
      store,
      parser,
      new FakeClassInputParser(),
      new InMemoryPartiesRepository(),
      assets
    )
    store.collections = []
    const result = await sut.execute({
      body: {
        formatVersion: 1,
        collection,
        cards: [
          {
            status: 'draft',
            card: {
              ...makeAttributeCard({ artAssetId: ART }),
              imageUrl: `http://localhost:8080/assets/${ART}`,
            },
          },
        ],
      },
    })
    expect(result.isRight()).toBe(true)
    expect(store.cards[0]?.card).not.toHaveProperty('imageUrl')
  })

  it('REQ-208: importar carta com asset inexistente → path cards.N.card.artAssetId', async () => {
    const sut = new ImportCollectionUseCase(
      store,
      parser,
      new FakeClassInputParser(),
      new InMemoryPartiesRepository(),
      assets
    )
    store.collections = []
    const fields = await fieldsOf(
      sut.execute({
        body: {
          formatVersion: 1,
          collection,
          cards: [
            {
              status: 'draft',
              card: makeAttributeCard({ artAssetId: 'nope.png' }),
            },
          ],
        },
      })
    )
    expect(fields).toEqual([
      { path: 'cards.0.card.artAssetId', reason: 'assetNotFound' },
    ])
    expect(store.cards).toEqual([])
  })
})

describe('REQ-219: publicação da arte exclusiva', () => {
  it.each(['basic', 'synergy', 'enhanced'] as const)(
    'recusa publicar %s exclusiva sem arte e publica depois de vincular',
    async (attributeKind) => {
      const store = new InMemoryContentStore()
      store.collections = [collection]
      const assets = new InMemoryAssetCatalog()
      await assets.save({
        id: ART,
        nickname: null,
        originAlias: null,
        originId: null,
        contentType: 'image/png',
        bytes: 10,
        width: 4,
        height: 2,
      })
      const card = makeAttributeCard({
        attributeKind,
        attributeArt: 'exclusive',
        attributes:
          attributeKind === 'synergy' ? ['strength', 'luck'] : ['strength'],
        effects: attributeKind === 'enhanced' ? [makeEffect({ cost: [] })] : [],
      })
      const sut = new PublishCardUseCase(store, assets)
      store.cards = [{ status: 'draft', card }]

      expect(await fieldsOf(sut.execute({ cardId: card.id }))).toEqual([
        { path: 'artAssetId', reason: 'attributeArtRequired' },
      ])
      expect(store.cards[0]?.status).toBe('draft')

      store.cards = [{ status: 'draft', card: { ...card, artAssetId: ART } }]
      const result = await sut.execute({ cardId: card.id })
      expect(result.isRight()).toBe(true)
      expect(store.cards[0]).toMatchObject({
        status: 'published',
        card: { attributeArt: 'exclusive', artAssetId: ART },
      })
    }
  )
})

describe('REQ-219: restrições da arte padrão', () => {
  it('rejeita arte padrão em sinérgica e aprimorada', () => {
    for (const attributeKind of ['synergy', 'enhanced'] as const) {
      expect(
        checkCatalogIntegrity({
          collections: [collection],
          cards: [
            makeAttributeCard({
              attributeKind,
              attributeArt: 'standard',
              attributes:
                attributeKind === 'synergy'
                  ? ['strength', 'luck']
                  : ['strength'],
              effects:
                attributeKind === 'enhanced' ? [makeEffect({ cost: [] })] : [],
            }),
          ],
        })
      ).toMatchObject([
        { field: 'attributeArt', reason: 'standardArtOnlyForBasic' },
      ])
    }
  })

  it('rejeita vínculo em básica padrão', () => {
    expect(
      checkCatalogIntegrity({
        collections: [collection],
        cards: [
          makeAttributeCard({ attributeArt: 'standard', artAssetId: ART }),
        ],
        assetIds: new Set([ART]),
      })
    ).toMatchObject([
      { field: 'artAssetId', reason: 'assetNotAllowedForStandardArt' },
    ])
  })
})
