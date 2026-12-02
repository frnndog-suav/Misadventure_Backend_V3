import { beforeEach, describe, expect, it } from 'vitest'

import type { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { makeAttributeCard } from '../../../test/factories/make-card'
import { InMemoryContentStore } from '../../../test/fakes/in-memory-content-store'
import { ContentAssetUsage } from './content-asset-usage'

const ART = `${'a'.repeat(64)}.png`

describe('ContentAssetUsage (REQ-207, REQ-208)', () => {
  let store: InMemoryContentStore
  let cardIdsInUse: Set<string>
  let sut: ContentAssetUsage

  beforeEach(() => {
    store = new InMemoryContentStore()
    store.collections = [{ id: 'fixture', name: 'C', description: '' }]
    cardIdsInUse = new Set()
    const parties = {
      findContentInUse: async () => ({
        collectionIds: new Set<string>(),
        cardIds: cardIdsInUse,
        playerClasses: new Set<string>(),
      }),
    } as unknown as PartiesRepository
    sut = new ContentAssetUsage(store, parties)
  })

  it('REQ-207: nenhuma carta cita a arte → sem uso', async () => {
    store.cards = [{ status: 'published', card: makeAttributeCard() }]
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: false,
    })
  })

  it('REQ-207: carta (rascunho) cita a arte → inContent', async () => {
    store.cards = [
      { status: 'draft', card: makeAttributeCard({ artAssetId: ART }) },
    ]
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: true,
    })
  })

  it('REQ-207: carta que cita a arte está num save → inSave e inContent', async () => {
    store.cards = [
      { status: 'published', card: makeAttributeCard({ artAssetId: ART }) },
    ]
    cardIdsInUse.add('fixture.strength-basic')
    expect(await sut.findReferences(ART)).toEqual({
      inSave: true,
      inContent: true,
    })
  })
})
