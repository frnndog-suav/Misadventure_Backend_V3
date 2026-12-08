import { describe, expect, it } from 'vitest'

import { makeDimensionCard } from '../../../../../../test/factories/make-card'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryPlayerUploadsRepository } from '../../../../../../test/repositories/in-memory-player-uploads-repository'

import { ListMapBackgroundsUseCase } from '.'

const build = () => {
  const catalog = new InMemoryCardCatalog()
  catalog.collections = [
    { id: 'old', name: 'Antiga', coverAssetId: 'old.png' },
    { id: 'new', name: 'Nova', coverAssetId: 'new.png' },
    { id: 'nocover', name: 'Sem capa', coverAssetId: null },
    { id: 'nodimension', name: 'Sem dimensão', coverAssetId: 'nd.png' },
  ]
  catalog.cards = [
    makeDimensionCard({ id: 'old.dim', collectionId: 'old', releaseOrder: 1 }),
    makeDimensionCard({ id: 'new.dim', collectionId: 'new', releaseOrder: 5 }),
    makeDimensionCard({
      id: 'nocover.dim',
      collectionId: 'nocover',
      releaseOrder: 9,
    }),
  ]
  const uploads = new InMemoryPlayerUploadsRepository()
  return {
    catalog,
    uploads,
    sut: new ListMapBackgroundsUseCase(catalog, uploads),
  }
}

describe('ListMapBackgroundsUseCase', () => {
  it('REQ-234: capas das coleções com Dimensão e capa, da maior para a menor releaseOrder', async () => {
    const { sut } = build()

    const result = await sut.execute()

    expect(result.value.backgrounds).toEqual([
      {
        id: 'cover-new',
        origin: 'collectionCover',
        name: 'Nova',
        assetId: 'new.png',
        ownerId: null,
      },
      {
        id: 'cover-old',
        origin: 'collectionCover',
        name: 'Antiga',
        assetId: 'old.png',
        ownerId: null,
      },
    ])
  })

  it('REQ-234: depois das capas, só os fundos enviados, em ordem de envio', async () => {
    const { sut, uploads } = build()
    uploads.items = [
      {
        id: 'upload-a',
        kind: 'mapBackground',
        assetId: 'a.png',
        ownerId: null,
        createdAt: fixedClock('2026-12-01T00:00:00.000Z').now(),
      },
      {
        id: 'upload-av',
        kind: 'avatar',
        assetId: 'av.png',
        ownerId: null,
        createdAt: fixedClock('2026-12-02T00:00:00.000Z').now(),
      },
      {
        id: 'upload-b',
        kind: 'mapBackground',
        assetId: 'b.png',
        ownerId: null,
        createdAt: fixedClock('2026-12-03T00:00:00.000Z').now(),
      },
    ]

    const result = await sut.execute()

    expect(result.value.backgrounds.map(({ id }) => id)).toEqual([
      'cover-new',
      'cover-old',
      'upload-a',
      'upload-b',
    ])
    expect(result.value.backgrounds[2]).toEqual({
      id: 'upload-a',
      origin: 'uploaded',
      name: 'Imagem enviada',
      assetId: 'a.png',
      ownerId: null,
    })
  })

  it('REQ-234: sem capa e sem envios → lista vazia', async () => {
    const result = await new ListMapBackgroundsUseCase(
      new InMemoryCardCatalog(),
      new InMemoryPlayerUploadsRepository()
    ).execute()
    expect(result.value.backgrounds).toEqual([])
  })
})
