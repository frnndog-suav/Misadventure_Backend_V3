import { describe, expect, it } from 'vitest'

import { makeDimensionCard } from '../../../../../../test/factories/make-card'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryPlayerPreferencesRepository } from '../../../../../../test/repositories/in-memory-player-preferences-repository'
import { InMemoryPlayerUploadsRepository } from '../../../../../../test/repositories/in-memory-player-uploads-repository'
import { ListMapBackgroundsUseCase } from '@/domain/catalog/application/use-cases/list-map-backgrounds'

import { GetPlayerPreferencesUseCase } from '.'

const build = (withCovers = true) => {
  const catalog = new InMemoryCardCatalog()
  if (withCovers) {
    catalog.collections = [
      { id: 'old', name: 'Antiga', coverAssetId: 'old.png' },
      { id: 'new', name: 'Nova', coverAssetId: 'new.png' },
    ]
    catalog.cards = [
      makeDimensionCard({
        id: 'old.dim',
        collectionId: 'old',
        releaseOrder: 1,
      }),
      makeDimensionCard({
        id: 'new.dim',
        collectionId: 'new',
        releaseOrder: 5,
      }),
    ]
  }
  const uploads = new InMemoryPlayerUploadsRepository()
  const preferences = new InMemoryPlayerPreferencesRepository()
  return {
    uploads,
    preferences,
    sut: new GetPlayerPreferencesUseCase(
      new ListMapBackgroundsUseCase(catalog, uploads),
      preferences
    ),
  }
}

const upload = (id: string, assetId: string) => ({
  id,
  kind: 'mapBackground' as const,
  assetId,
  ownerId: null,
  createdAt: fixedClock('2026-12-08T12:00:00.000Z').now(),
})

describe('GetPlayerPreferencesUseCase', () => {
  it('REQ-235: sem escolha, o padrão é a capa da coleção mais recente', async () => {
    const { sut } = build()

    const result = await sut.execute()

    expect(result.value).toEqual({
      mapBackgroundId: null,
      mapBackgroundAssetId: 'new.png',
    })
  })

  it('REQ-235: sem escolha e sem capas, não há imagem', async () => {
    const { sut } = build(false)

    const result = await sut.execute()

    expect(result.value).toEqual({
      mapBackgroundId: null,
      mapBackgroundAssetId: null,
    })
  })

  it('REQ-235: a escolha de um fundo enviado vale na leitura', async () => {
    const { sut, uploads, preferences } = build()
    uploads.items = [upload('upload-a', 'a.png')]
    preferences.current = { mapBackgroundId: 'upload-a' }

    const result = await sut.execute()

    expect(result.value).toEqual({
      mapBackgroundId: 'upload-a',
      mapBackgroundAssetId: 'a.png',
    })
  })

  it('REQ-235: a escolha de uma capa vale na leitura', async () => {
    const { sut, preferences } = build()
    preferences.current = { mapBackgroundId: 'cover-old' }

    const result = await sut.execute()

    expect(result.value).toEqual({
      mapBackgroundId: 'cover-old',
      mapBackgroundAssetId: 'old.png',
    })
  })

  it('REQ-235: se a imagem escolhida deixou de existir, volta ao padrão', async () => {
    const { sut, preferences } = build()
    preferences.current = { mapBackgroundId: 'upload-sumiu' }

    const result = await sut.execute()

    expect(result.value).toEqual({
      mapBackgroundId: null,
      mapBackgroundAssetId: 'new.png',
    })
  })
})
