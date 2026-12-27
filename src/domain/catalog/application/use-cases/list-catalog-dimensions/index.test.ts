import { describe, expect, it } from 'vitest'

import { makeDimensionCard } from '../../../../../../test/factories/make-card'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'

import { ListCatalogDimensionsUseCase } from '.'

describe('ListCatalogDimensionsUseCase', () => {
  it('REQ-299: devolve as dimensões de todas as coleções em releaseOrder, com a coleção', async () => {
    const catalog = new InMemoryCardCatalog()
    const fixture = { id: 'fixture', name: 'Coleção de Teste' }
    const next = { id: 'fixture-next', name: 'Coleção Sucessora' }
    const first = makeDimensionCard({ id: 'fixture.a', releaseOrder: 1 })
    const second = makeDimensionCard({
      id: 'fixture-next.b',
      collectionId: next.id,
      releaseOrder: 2,
    })
    catalog.collections = [next, fixture]
    catalog.cards = [second, first]

    const result = await new ListCatalogDimensionsUseCase(catalog).execute()

    expect(result.isRight() && result.value.dimensions).toEqual([
      { dimension: first, collectionName: fixture.name },
      { dimension: second, collectionName: next.name },
    ])
  })

  it('REQ-299: sem dimensão publicada devolve lista vazia', async () => {
    const catalog = new InMemoryCardCatalog()
    catalog.collections = [{ id: 'fixture', name: 'Coleção de Teste' }]

    const result = await new ListCatalogDimensionsUseCase(catalog).execute()

    expect(result.isRight() && result.value.dimensions).toEqual([])
  })
})
