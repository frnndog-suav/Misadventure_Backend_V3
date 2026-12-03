import { beforeEach, describe, expect, it } from 'vitest'

import { CollectionNotFoundError } from '@/domain/catalog/application/use-cases/_errors/collection-not-found-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import {
  makeAttributeCard,
  makeCombatEventCard,
  makeEnemy,
  makeEquipmentCard,
  makeItemCard,
  makeZoneCard,
} from '../../../../../../test/factories/make-card'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { ListEditorCardsUseCase } from '.'

let store: InMemoryContentStore
let sut: ListEditorCardsUseCase

describe('ListEditorCardsUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    store.collections = [
      { id: 'fixture', name: 'Coleção de Teste', description: '' },
      { id: 'other', name: 'Outra', description: '' },
    ]
    store.cards = [
      { status: 'published', card: makeZoneCard() },
      { status: 'draft', card: makeAttributeCard() },
      {
        status: 'published',
        card: makeAttributeCard({
          id: 'fixture.agility',
          name: 'Agilidade',
          attributes: ['dexterity'],
        }),
      },
      { status: 'draft', card: makeItemCard() },
      {
        status: 'published',
        card: makeItemCard({ id: 'other.x', collectionId: 'other' }),
      },
    ]
    sut = new ListEditorCardsUseCase(store)
  })

  async function list(request: Record<string, unknown> = {}) {
    const result = await sut.execute({ collectionId: 'fixture', ...request })
    expect(result.isRight()).toBe(true)
    return result.isRight() ? result.value.cards : []
  }

  it('REQ-212: devolve EditorCard (status e carta completa) por id, de todos os status', async () => {
    const cards = await list()

    expect(cards.map(({ status, card }) => [card.id, status])).toEqual([
      ['fixture.agility', 'published'],
      ['fixture.healing-potion', 'draft'],
      ['fixture.strength-basic', 'draft'],
      ['fixture.whispering-grove', 'published'],
    ])
    expect(cards[2]).toEqual({ status: 'draft', card: makeAttributeCard() })
  })

  it('REQ-46: filtra por type', async () => {
    const cards = await list({ type: 'attribute' })

    expect(cards.map(({ card }) => card.id)).toEqual([
      'fixture.agility',
      'fixture.strength-basic',
    ])
  })

  it('REQ-46: filtra por status', async () => {
    const cards = await list({ status: 'draft' })

    expect(cards.map(({ card }) => card.id)).toEqual([
      'fixture.healing-potion',
      'fixture.strength-basic',
    ])
  })

  it('REQ-46: q contém, sem diferenciar maiúsculas nem acentos', async () => {
    expect((await list({ q: 'forca' })).map(({ card }) => card.id)).toEqual([
      'fixture.strength-basic',
    ])
    expect((await list({ q: 'POÇÃO' })).map(({ card }) => card.id)).toEqual([
      'fixture.healing-potion',
    ])
    expect((await list({ q: 'sussurros' })).map(({ card }) => card.id)).toEqual(
      ['fixture.whispering-grove']
    )
  })

  it('REQ-46: q vazio = sem filtro', async () => {
    expect(await list({ q: '' })).toHaveLength(4)
  })

  it('REQ-46: os filtros se combinam com "e"', async () => {
    const cards = await list({ type: 'attribute', status: 'draft', q: 'for' })

    expect(cards.map(({ card }) => card.id)).toEqual(['fixture.strength-basic'])
  })

  it.each([
    ['type', 'monster'],
    ['type', ''],
    ['type', ['item', 'zone']],
    ['status', 'archived'],
    ['status', ''],
    ['status', ['draft', 'published']],
    ['q', ['a', 'b']],
  ])(
    'REQ-46: filtro %s=%j inválido → CONTENT_INVALID no parâmetro',
    async (name, value) => {
      const result = await sut.execute({
        collectionId: 'fixture',
        [name as string]: value,
      })

      expect(result.isLeft()).toBe(true)
      if (result.isRight()) return
      expect(result.value).toBeInstanceOf(ContentInvalidError)
      expect(result.value).toMatchObject({
        details: { fields: [{ path: name }] },
      })
    }
  )

  it('REQ-46: razões dos filtros inválidos', async () => {
    const reasons = async (request: Record<string, unknown>) => {
      const result = await sut.execute({ collectionId: 'fixture', ...request })
      return result.isLeft() ? result.value.details : null
    }

    expect(await reasons({ type: 'monster' })).toEqual({
      fields: [{ path: 'type', reason: 'unknownCardType' }],
    })
    expect(await reasons({ status: 'x' })).toEqual({
      fields: [{ path: 'status', reason: 'unknownStatus' }],
    })
    expect(await reasons({ q: ['a', 'b'] })).toEqual({
      fields: [{ path: 'q', reason: 'repeatedParam' }],
    })
  })

  it('REQ-46: o filtro é conferido antes da existência da coleção', async () => {
    const result = await sut.execute({ collectionId: 'nope', type: 'monster' })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(ContentInvalidError)
  })

  it('REQ-46: coleção inexistente → COLLECTION_NOT_FOUND', async () => {
    const result = await sut.execute({ collectionId: 'nope' })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(CollectionNotFoundError)
  })
  describe('REQ-213: filtros da mesa', () => {
    beforeEach(() => {
      store.collections = [{ id: 'mesa', name: 'Mesa', description: '' }]
      store.cards = [
        {
          status: 'draft',
          card: makeAttributeCard({
            id: 'mesa.forca',
            collectionId: 'mesa',
            rarity: 'common',
          }),
        },
        {
          status: 'published',
          card: {
            ...makeEquipmentCard({
              id: 'mesa.espada',
              collectionId: 'mesa',
              name: 'Espada',
              rarity: 'rare',
              slot: 'weapon',
              classRestriction: ['warrior'],
            }),
            artAssetId: 'red',
          },
        },
        {
          status: 'draft',
          card: makeEquipmentCard({
            id: 'mesa.manto',
            collectionId: 'mesa',
            name: 'Manto',
            rarity: 'common',
            slot: 'cape',
            classRestriction: [],
          }),
        },
        {
          status: 'draft',
          card: makeCombatEventCard({
            id: 'mesa.lobos',
            collectionId: 'mesa',
            enemies: [
              makeEnemy({ enemyTypes: ['beast'], enemyCategory: 'elite' }),
            ],
          }),
        },
        {
          status: 'draft',
          card: makeItemCard({
            id: 'mesa.picareta',
            collectionId: 'mesa',
            rarity: 'uncommon',
            itemCategory: 'tool',
          }),
        },
        {
          status: 'draft',
          card: makeZoneCard({
            id: 'mesa.bosque',
            collectionId: 'mesa',
            zoneType: 'forest',
          }),
        },
      ]
    })

    async function ids(request: Record<string, unknown>) {
      const result = await sut.execute({ collectionId: 'mesa', ...request })
      expect(result.isRight()).toBe(true)
      return result.isRight()
        ? result.value.cards.map(({ card }) => card.id)
        : []
    }

    it.each<[Record<string, unknown>, string[]]>([
      [{ rarity: 'common' }, ['mesa.forca', 'mesa.manto']],
      [{ rarity: 'common', type: 'equipment' }, ['mesa.manto']],
      [{ hasArt: 'true' }, ['mesa.espada']],
      [
        { hasArt: 'false' },
        [
          'mesa.bosque',
          'mesa.forca',
          'mesa.lobos',
          'mesa.manto',
          'mesa.picareta',
        ],
      ],
      [{ slot: 'weapon' }, ['mesa.espada']],
      [{ zoneType: 'forest' }, ['mesa.bosque']],
      [{ zoneType: 'desert' }, []],
      [{ itemCategory: 'tool' }, ['mesa.picareta']],
      [{ enemyType: 'beast' }, ['mesa.lobos']],
      [{ enemyCategory: 'boss' }, []],
      [{ enemyCategory: 'elite', status: 'draft' }, ['mesa.lobos']],
      [{ classRestriction: 'warrior' }, ['mesa.espada']],
      [{ classRestriction: 'mage' }, []],
      [{ status: 'published', q: 'espa' }, ['mesa.espada']],
    ])('REQ-213: %j → %j', async (request, expected) => {
      expect(await ids(request)).toEqual(expected)
    })

    it.each([
      'rarity',
      'hasArt',
      'zoneType',
      'slot',
      'itemCategory',
      'enemyType',
      'enemyCategory',
      'classRestriction',
    ])(
      'REQ-213: %s desconhecido, vazio ou repetido → unknownFilterValue',
      async (name) => {
        for (const value of ['nada', '', ['a', 'b']]) {
          const result = await sut.execute({
            collectionId: 'mesa',
            [name]: value,
          })
          expect(result.isLeft()).toBe(true)
          if (result.isRight()) return
          expect(result.value.details).toEqual({
            fields: [{ path: name, reason: 'unknownFilterValue' }],
          })
        }
      }
    )

    it('REQ-213: um problema por filtro, na ordem fixa, antes da coleção', async () => {
      const result = await sut.execute({
        collectionId: 'nope',
        classRestriction: 'x',
        hasArt: 'talvez',
        q: ['a', 'b'],
        rarity: 'mythic',
        type: 'monster',
        enemyType: 'x',
      })

      expect(result.isLeft()).toBe(true)
      if (result.isRight()) return
      expect(result.value.details).toEqual({
        fields: [
          { path: 'type', reason: 'unknownCardType' },
          { path: 'q', reason: 'repeatedParam' },
          { path: 'rarity', reason: 'unknownFilterValue' },
          { path: 'hasArt', reason: 'unknownFilterValue' },
          { path: 'enemyType', reason: 'unknownFilterValue' },
          { path: 'classRestriction', reason: 'unknownFilterValue' },
        ],
      })
    })
  })
})
