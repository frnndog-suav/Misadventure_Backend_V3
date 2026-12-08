import { beforeEach, describe, expect, it } from 'vitest'

import type { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import {
  makeAttributeCard,
  makeClassDefinition,
} from '../../../test/factories/make-card'
import { InMemoryContentStore } from '../../../test/fakes/in-memory-content-store'
import { InMemoryPlayerUploadsRepository } from '../../../test/repositories/in-memory-player-uploads-repository'
import { InMemoryAvatarCatalog } from '../../../test/repositories/in-memory-avatar-catalog'
import { ContentAssetUsage } from './content-asset-usage'

const ART = `${'a'.repeat(64)}.png`

describe('ContentAssetUsage (REQ-207, REQ-208, REQ-209)', () => {
  let store: InMemoryContentStore
  let avatars: InMemoryAvatarCatalog
  let uploads: InMemoryPlayerUploadsRepository
  let cardIdsInUse: Set<string>
  let avatarIdsInUse: Set<string>
  let playerClassesInUse: Set<string>
  let sut: ContentAssetUsage

  beforeEach(() => {
    store = new InMemoryContentStore()
    store.collections = [{ id: 'fixture', name: 'C', description: '' }]
    avatars = new InMemoryAvatarCatalog()
    cardIdsInUse = new Set()
    avatarIdsInUse = new Set()
    playerClassesInUse = new Set()
    const parties = {
      findContentInUse: async () => ({
        collectionIds: new Set<string>(),
        cardIds: cardIdsInUse,
        playerClasses: playerClassesInUse,
        avatarIds: avatarIdsInUse,
      }),
    } as unknown as PartiesRepository
    uploads = new InMemoryPlayerUploadsRepository()
    sut = new ContentAssetUsage(store, parties, avatars, uploads)
  })

  it('REQ-215: agrupa cartas publicadas e rascunhos em ordem de ID e rele o estado', async () => {
    const draft = makeAttributeCard({
      id: 'fixture.z',
      name: 'Draft',
      artAssetId: ART,
    })
    const published = makeAttributeCard({
      id: 'fixture.a',
      name: 'Published',
      artAssetId: ART,
    })
    store.cards = [
      { status: 'draft', card: draft },
      { status: 'published', card: published },
    ]
    expect((await sut.listLinkedCards()).get(ART)).toEqual([
      { cardId: published.id, name: published.name },
      { cardId: draft.id, name: draft.name },
    ])
    store.cards = []
    expect((await sut.listLinkedCards()).has(ART)).toBe(false)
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

  it('REQ-209: avatar da galeria cita a imagem → inContent, não inSave', async () => {
    avatars.items = [{ id: 'lia', name: 'Lia', assetId: ART }]
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: true,
    })
  })

  it('REQ-209: avatar que cita a imagem foi escolhido por um save → inSave e inContent', async () => {
    avatars.items = [{ id: 'lia', name: 'Lia', assetId: ART }]
    avatarIdsInUse.add('lia')
    expect(await sut.findReferences(ART)).toEqual({
      inSave: true,
      inContent: true,
    })
  })

  it('REQ-209: save que usa outro avatar não segura esta imagem', async () => {
    avatars.items = [
      { id: 'lia', name: 'Lia', assetId: ART },
      { id: 'bia', name: 'Bia', assetId: null },
    ]
    avatarIdsInUse.add('bia')
    expect((await sut.findReferences(ART)).inSave).toBe(false)
  })

  const upload = (id: string, kind: 'avatar' | 'mapBackground') => ({
    id,
    kind,
    assetId: ART,
    ownerId: null,
    createdAt: new Date('2026-12-08T00:00:00.000Z'),
  })

  it('REQ-233: avatar enviado cita a imagem → inContent, não inSave', async () => {
    uploads.items = [upload('upload-1', 'avatar')]
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: true,
    })
  })

  it('REQ-233: avatar enviado escolhido por um save → inSave e inContent', async () => {
    uploads.items = [upload('upload-1', 'avatar')]
    avatarIdsInUse.add('upload-1')
    expect(await sut.findReferences(ART)).toEqual({
      inSave: true,
      inContent: true,
    })
  })

  it('REQ-234: fundo do mapa enviado cita a imagem → inContent, nunca inSave', async () => {
    uploads.items = [upload('upload-2', 'mapBackground')]
    avatarIdsInUse.add('upload-2')
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: true,
    })
  })

  const classCiting = (status: 'draft' | 'published') => [
    {
      status,
      classDefinition: makeClassDefinition({ artAssetId: ART }),
    },
  ]

  it('REQ-230: capa de coleção cita a imagem → inContent, não inSave', async () => {
    store.collections = [
      { id: 'fixture', name: 'C', description: '', coverAssetId: ART },
    ]
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: true,
    })
  })

  it('REQ-230: coleção sem capa ou com outra capa não segura a imagem', async () => {
    store.collections = [
      { id: 'fixture', name: 'C', description: '', coverAssetId: null },
      { id: 'other', name: 'O', description: '' },
    ]
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: false,
    })
  })

  it('REQ-229: classe (rascunho) cita a arte → inContent, não inSave', async () => {
    store.classes = classCiting('draft')
    expect(await sut.findReferences(ART)).toEqual({
      inSave: false,
      inContent: true,
    })
  })

  it('REQ-229: classe que cita a arte está num save → inSave e inContent', async () => {
    store.classes = classCiting('published')
    playerClassesInUse.add('warrior')
    expect(await sut.findReferences(ART)).toEqual({
      inSave: true,
      inContent: true,
    })
  })

  it('REQ-229: save que usa outra classe não segura esta imagem', async () => {
    store.classes = classCiting('published')
    playerClassesInUse.add('rogue')
    expect((await sut.findReferences(ART)).inSave).toBe(false)
  })
})
