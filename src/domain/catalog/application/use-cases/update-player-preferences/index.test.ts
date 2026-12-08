import { describe, expect, it } from 'vitest'

import { makeDimensionCard } from '../../../../../../test/factories/make-card'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryPlayerPreferencesRepository } from '../../../../../../test/repositories/in-memory-player-preferences-repository'
import { InMemoryPlayerUploadsRepository } from '../../../../../../test/repositories/in-memory-player-uploads-repository'
import { ListMapBackgroundsUseCase } from '@/domain/catalog/application/use-cases/list-map-backgrounds'

import { UpdatePlayerPreferencesUseCase } from '.'

const build = () => {
  const catalog = new InMemoryCardCatalog()
  catalog.collections = [{ id: 'new', name: 'Nova', coverAssetId: 'new.png' }]
  catalog.cards = [
    makeDimensionCard({ id: 'new.dim', collectionId: 'new', releaseOrder: 5 }),
  ]
  const uploads = new InMemoryPlayerUploadsRepository()
  uploads.items = [
    {
      id: 'upload-a',
      kind: 'mapBackground',
      assetId: 'a.png',
      ownerId: null,
      createdAt: fixedClock('2026-12-08T12:00:00.000Z').now(),
    },
    {
      id: 'upload-avatar',
      kind: 'avatar',
      assetId: 'av.png',
      ownerId: null,
      createdAt: fixedClock('2026-12-08T12:00:00.000Z').now(),
    },
  ]
  const preferences = new InMemoryPlayerPreferencesRepository()
  return {
    preferences,
    sut: new UpdatePlayerPreferencesUseCase(
      new ListMapBackgroundsUseCase(catalog, uploads),
      preferences
    ),
  }
}

describe('UpdatePlayerPreferencesUseCase', () => {
  it('REQ-235: id de fundo enviado → grava e devolve a imagem dele', async () => {
    const { sut, preferences } = build()

    const result = await sut.execute({ body: { mapBackgroundId: 'upload-a' } })

    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({
      mapBackgroundId: 'upload-a',
      mapBackgroundAssetId: 'a.png',
    })
    expect(preferences.current).toEqual({ mapBackgroundId: 'upload-a' })
  })

  it('REQ-235: id de capa → grava e devolve a capa', async () => {
    const { sut, preferences } = build()

    const result = await sut.execute({
      body: { mapBackgroundId: 'cover-new' },
    })

    expect(result.value).toEqual({
      mapBackgroundId: 'cover-new',
      mapBackgroundAssetId: 'new.png',
    })
    expect(preferences.current).toEqual({ mapBackgroundId: 'cover-new' })
  })

  it('REQ-235: null volta ao padrão (capa mais recente)', async () => {
    const { sut, preferences } = build()
    preferences.current = { mapBackgroundId: 'upload-a' }

    const result = await sut.execute({ body: { mapBackgroundId: null } })

    expect(result.value).toEqual({
      mapBackgroundId: null,
      mapBackgroundAssetId: 'new.png',
    })
    expect(preferences.current).toEqual({ mapBackgroundId: null })
  })

  it.each([
    ['id desconhecido', 'nope'],
    ['id de avatar enviado', 'upload-avatar'],
    ['texto vazio', ''],
  ])('REQ-235: %s → unknownMapBackground e nada muda', async (_name, id) => {
    const { sut, preferences } = build()
    preferences.current = { mapBackgroundId: 'upload-a' }

    const result = await sut.execute({ body: { mapBackgroundId: id } })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toMatchObject({
      code: 'PREFERENCES_INVALID',
      message: 'Preferências inválidas.',
      details: { field: 'mapBackgroundId', reason: 'unknownMapBackground' },
    })
    expect(preferences.current).toEqual({ mapBackgroundId: 'upload-a' })
  })

  it.each([
    ['número', { mapBackgroundId: 3 }],
    ['campo ausente', {}],
    ['objeto', { mapBackgroundId: {} }],
    ['corpo nulo', null],
    ['corpo texto', 'upload-a'],
    ['corpo lista', []],
  ])('REQ-235: %s → notString e nada muda', async (_name, body) => {
    const { sut, preferences } = build()
    preferences.current = { mapBackgroundId: 'upload-a' }

    const result = await sut.execute({ body })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toMatchObject({
      code: 'PREFERENCES_INVALID',
      details: { field: 'mapBackgroundId', reason: 'notString' },
    })
    expect(preferences.current).toEqual({ mapBackgroundId: 'upload-a' })
  })
})
