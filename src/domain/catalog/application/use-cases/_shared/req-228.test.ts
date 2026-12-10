import { beforeEach, describe, expect, it } from 'vitest'

import { CreateClassUseCase } from '@/domain/catalog/application/use-cases/create-class'
import { ExportCollectionUseCase } from '@/domain/catalog/application/use-cases/export-collection'
import { ImportCollectionUseCase } from '@/domain/catalog/application/use-cases/import-collection'
import { PublishClassUseCase } from '@/domain/catalog/application/use-cases/publish-class'
import { ReplaceClassUseCase } from '@/domain/catalog/application/use-cases/replace-class'
import { checkCatalogIntegrity } from '@/domain/catalog/enterprise/catalog-integrity'
import {
  ATTRIBUTES,
  resolveAttributeAffinity,
  type TAttributeAffinity,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  makeAttributeCard,
  makeClassDefinition,
  toClassInput,
} from '../../../../../../test/factories/make-card'
import {
  makeSeededPng,
  pngAssetId,
} from '../../../../../../test/factories/make-asset-file'
import { FakeCardInputParser } from '../../../../../../test/fakes/fake-card-input-parser'
import { FakeClassInputParser } from '../../../../../../test/fakes/fake-class-input-parser'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

/**
 * REQ-228 e REQ-229 (D-184): apresentação das classes (descrição, texto de
 * ambientação, afinidade de atributos e arte) e sua validação ao salvar,
 * publicar, importar e exportar.
 */

const IMAGE = makeSeededPng(7)
const ART = pngAssetId(IMAGE)
const collection = { id: 'fixture', name: 'Coleção', description: '' }
const dexterity = makeAttributeCard({
  id: 'fixture.dexterity-basic',
  name: 'Destreza',
  attributes: ['dexterity'],
})

function affinity(
  essentials: readonly string[],
  rest: TAttributeAffinity = 'low'
): Record<string, TAttributeAffinity> {
  return Object.fromEntries(
    ATTRIBUTES.map((attribute) => [
      attribute,
      essentials.includes(attribute) ? 'essential' : rest,
    ])
  )
}

let store: InMemoryContentStore
let assets: InMemoryAssetCatalog
let storage: InMemoryAssetStorage
let classParser: FakeClassInputParser

async function fieldsOf(
  promise: Promise<{ isLeft(): boolean; value: unknown }>
) {
  const result = await promise
  expect(result.isLeft()).toBe(true)
  return (result.value as { details?: { fields?: unknown } }).details?.fields
}

describe('REQ-228: leitura legada e afinidade resolvida', () => {
  it('REQ-228: classe sem os campos novos → essenciais `essential`, demais `low`', () => {
    const legacy = makeClassDefinition({
      essentialAttributes: ['strength', 'endurance'],
    })
    expect(resolveAttributeAffinity(legacy)).toEqual(
      affinity(['strength', 'endurance'], 'low')
    )
  })

  it('REQ-228: classe com afinidade → devolve a própria afinidade', () => {
    const custom = {
      ...affinity(['strength'], 'medium'),
      dexterity: 'high',
    } as Record<(typeof ATTRIBUTES)[number], TAttributeAffinity>
    expect(
      resolveAttributeAffinity(
        makeClassDefinition({ attributeAffinity: custom })
      )
    ).toEqual(custom)
  })
})

describe('REQ-229: integridade dos campos de apresentação', () => {
  const check = (
    override: Parameters<typeof makeClassDefinition>[0],
    assetIds?: ReadonlySet<string>
  ) =>
    checkCatalogIntegrity({
      collections: [collection],
      cards: [makeAttributeCard(), dexterity],
      classes: [makeClassDefinition(override)],
      assetIds,
    }).map(({ field, reason }) => ({ field, reason }))

  it('REQ-229: campos válidos e legado → sem problemas', () => {
    expect(check({})).toEqual([])
    expect(
      check({
        description: 'a'.repeat(600),
        flavorText: null,
        attributeAffinity: affinity(['strength'], 'medium') as never,
        artAssetId: ART,
      })
    ).toEqual([])
  })

  it('REQ-229: description com 601 caracteres → outOfRange em description', () => {
    expect(check({ description: 'a'.repeat(601) })).toEqual([
      { field: 'description', reason: 'outOfRange' },
    ])
  })

  it('REQ-229: description da especialização acima de 600 → outOfRange no caminho dela', () => {
    const option = (id: string, description: string | null) => ({
      id,
      name: id,
      additionalAttributes: [],
      reinforcedAttributes: [],
      effects: [],
      description,
      flavorText: null,
    })
    expect(
      check({
        specializations: [
          option('a', 'a'.repeat(601)),
          option('b', null),
          option('c', null),
          option('d', null),
        ],
      })
    ).toEqual([
      { field: 'specializations.0.description', reason: 'outOfRange' },
    ])
  })

  it('REQ-229: essencial fora dos essenciais da classe → affinityEssentialMismatch', () => {
    expect(
      check({
        attributeAffinity: affinity(['strength', 'luck']) as never,
      })
    ).toEqual([
      { field: 'attributeAffinity.luck', reason: 'affinityEssentialMismatch' },
    ])
  })

  it('REQ-229: atributo essencial da classe sem `essential` → affinityEssentialMismatch', () => {
    expect(check({ attributeAffinity: affinity([], 'high') as never })).toEqual(
      [
        {
          field: 'attributeAffinity.strength',
          reason: 'affinityEssentialMismatch',
        },
      ]
    )
  })

  it('REQ-229: artAssetId fora de assetIds → assetNotFound; com assetIds ausente, não confere', () => {
    expect(check({ artAssetId: 'nope.png' }, new Set([ART]))).toEqual([
      { field: 'artAssetId', reason: 'assetNotFound' },
    ])
    expect(check({ artAssetId: 'nope.png' })).toEqual([])
    expect(check({ artAssetId: null }, new Set())).toEqual([])
  })
})

describe('REQ-229: casos de uso do editor de classes', () => {
  beforeEach(async () => {
    store = new InMemoryContentStore()
    assets = new InMemoryAssetCatalog()
    storage = new InMemoryAssetStorage()
    classParser = new FakeClassInputParser()
    store.collections = [collection]
    store.cards = [
      { status: 'published', card: makeAttributeCard() },
      { status: 'published', card: dexterity },
    ]
    await assets.save({
      id: ART,
      nickname: null,
      originAlias: null,
      originId: null,
      contentType: 'image/png',
      bytes: IMAGE.length,
      width: 4,
      height: 2,
    })
    await storage.put(ART, IMAGE)
  })

  const body = (override: Parameters<typeof makeClassDefinition>[0]) =>
    toClassInput(makeClassDefinition(override))

  it('REQ-229: criar com arte existente → rascunho com os campos novos', async () => {
    const sut = new CreateClassUseCase(store, classParser, assets)
    const result = await sut.execute({
      collectionId: 'fixture',
      body: body({ artAssetId: ART, description: 'Linha de frente.' }),
    })
    expect(result.isRight()).toBe(true)
    expect(store.classes[0]?.classDefinition).toMatchObject({
      artAssetId: ART,
      description: 'Linha de frente.',
    })
  })

  it('REQ-229: criar com arte inexistente → CONTENT_INVALID em artAssetId; nada gravado', async () => {
    const sut = new CreateClassUseCase(store, classParser, assets)
    expect(
      await fieldsOf(
        sut.execute({
          collectionId: 'fixture',
          body: body({ artAssetId: 'nope.png' }),
        })
      )
    ).toEqual([{ path: 'artAssetId', reason: 'assetNotFound' }])
    expect(store.classes).toEqual([])
  })

  it('REQ-229: substituir com description longa ou arte inexistente → CONTENT_INVALID', async () => {
    store.classes = [
      { status: 'draft', classDefinition: makeClassDefinition() },
    ]
    const sut = new ReplaceClassUseCase(store, classParser, assets)
    expect(
      await fieldsOf(
        sut.execute({
          playerClass: 'warrior',
          body: body({ description: 'a'.repeat(601), artAssetId: 'nope.png' }),
        })
      )
    ).toEqual([
      { path: 'description', reason: 'outOfRange' },
      { path: 'artAssetId', reason: 'assetNotFound' },
    ])
    const ok = await sut.execute({
      playerClass: 'warrior',
      body: body({ artAssetId: ART }),
    })
    expect(ok.isRight()).toBe(true)
  })

  it('REQ-229: publicar rascunho cuja arte sumiu → CONTENT_INVALID; nada publicado', async () => {
    store.classes = [
      {
        status: 'draft',
        classDefinition: makeClassDefinition({ artAssetId: 'gone.png' }),
      },
    ]
    const sut = new PublishClassUseCase(store, assets)
    expect(await fieldsOf(sut.execute({ playerClass: 'warrior' }))).toEqual([
      { path: 'artAssetId', reason: 'assetNotFound' },
    ])
    expect(store.classes[0]?.status).toBe('draft')
  })

  it('REQ-229: importar classe com arte inexistente → path classes.N.classDefinition.artAssetId', async () => {
    store.collections = []
    store.cards = []
    const sut = new ImportCollectionUseCase(
      store,
      new FakeCardInputParser(),
      classParser,
      new InMemoryPartiesRepository(),
      assets
    )
    expect(
      await fieldsOf(
        sut.execute({
          body: {
            formatVersion: 1,
            collection,
            cards: [
              { status: 'published', card: makeAttributeCard() },
              { status: 'published', card: dexterity },
            ],
            classes: [
              {
                status: 'published',
                classDefinition: makeClassDefinition({
                  artAssetId: 'nope.png',
                }),
              },
            ],
          },
        })
      )
    ).toEqual([
      {
        path: 'classes.0.classDefinition.artAssetId',
        reason: 'assetNotFound',
      },
    ])
    expect(store.classes).toEqual([])
  })

  it('REQ-229: importar classe com imageUrl (vinda do export) → aceito, imageUrl ignorada', async () => {
    store.collections = []
    store.cards = []
    const sut = new ImportCollectionUseCase(
      store,
      new FakeCardInputParser(),
      classParser,
      new InMemoryPartiesRepository(),
      assets
    )
    const result = await sut.execute({
      body: {
        formatVersion: 1,
        collection,
        cards: [
          { status: 'published', card: makeAttributeCard() },
          { status: 'published', card: dexterity },
        ],
        classes: [
          {
            status: 'published',
            classDefinition: {
              ...makeClassDefinition({ artAssetId: ART }),
              imageUrl: `http://localhost:8080/assets/${ART}`,
            },
          },
        ],
      },
    })
    expect(result.isRight()).toBe(true)
    expect(store.classes[0]?.classDefinition).not.toHaveProperty('imageUrl')
    expect(store.classes[0]?.classDefinition.artAssetId).toBe(ART)
  })

  it('REQ-229: exportar leva a imagem da arte da classe nos assets', async () => {
    store.cards = []
    store.classes = [
      {
        status: 'draft',
        classDefinition: makeClassDefinition({ artAssetId: ART }),
      },
    ]
    const sut = new ExportCollectionUseCase(store, assets, storage)
    const result = await sut.execute({ collectionId: 'fixture' })
    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.file.assets).toEqual([
      { id: ART, contentType: 'image/png', bytes: IMAGE },
    ])
  })
})
