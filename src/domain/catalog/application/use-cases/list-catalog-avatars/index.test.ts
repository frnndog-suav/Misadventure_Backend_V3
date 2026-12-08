import { describe, expect, it } from 'vitest'

import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryAvatarCatalog } from '../../../../../../test/repositories/in-memory-avatar-catalog'
import { InMemoryPlayerUploadsRepository } from '../../../../../../test/repositories/in-memory-player-uploads-repository'

import { ListCatalogAvatarsUseCase } from '.'

const upload = (id: string, kind: 'avatar' | 'mapBackground', n: number) => ({
  id,
  kind,
  assetId: `${n}.png`,
  ownerId: null,
  createdAt: fixedClock(`2026-12-0${n}T00:00:00.000Z`).now(),
})

describe('ListCatalogAvatarsUseCase', () => {
  it('REQ-233: galeria (gallery) e depois os enviados (uploaded), em ordem de envio', async () => {
    const gallery = new InMemoryAvatarCatalog()
    gallery.items = [
      { id: 'b', name: 'Beta', assetId: null },
      { id: 'a', name: 'Alfa', assetId: 'red.png' },
    ]
    const uploads = new InMemoryPlayerUploadsRepository()
    uploads.items = [
      upload('upload-1', 'avatar', 1),
      upload('upload-map', 'mapBackground', 2),
      upload('upload-2', 'avatar', 3),
    ]

    const result = await new ListCatalogAvatarsUseCase(
      gallery,
      uploads
    ).execute()

    expect(result.value.avatars).toEqual([
      {
        id: 'b',
        name: 'Beta',
        assetId: null,
        origin: 'gallery',
        ownerId: null,
      },
      {
        id: 'a',
        name: 'Alfa',
        assetId: 'red.png',
        origin: 'gallery',
        ownerId: null,
      },
      {
        id: 'upload-1',
        name: 'Imagem enviada',
        assetId: '1.png',
        origin: 'uploaded',
        ownerId: null,
      },
      {
        id: 'upload-2',
        name: 'Imagem enviada',
        assetId: '3.png',
        origin: 'uploaded',
        ownerId: null,
      },
    ])
  })

  it('REQ-233: sem enviados, só a galeria', async () => {
    const gallery = new InMemoryAvatarCatalog()
    const result = await new ListCatalogAvatarsUseCase(
      gallery,
      new InMemoryPlayerUploadsRepository()
    ).execute()
    expect(result.value.avatars.map(({ origin }) => origin)).toEqual([
      'gallery',
      'gallery',
    ])
  })
})
