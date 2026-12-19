import { beforeEach, describe, expect, it } from 'vitest'

import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { CreateCardUseCase } from '@/domain/catalog/application/use-cases/create-card'
import { ImportCollectionUseCase } from '@/domain/catalog/application/use-cases/import-collection'
import { PublishCardUseCase } from '@/domain/catalog/application/use-cases/publish-card'
import { ReplaceCardUseCase } from '@/domain/catalog/application/use-cases/replace-card'
import {
  makeCombatEventCard,
  makeEnemy,
  makeEquipmentCard,
  toCardInput,
} from '../../../../../../test/factories/make-card'
import { makeStoredAbility } from '../../../../../../test/factories/make-library-ability'
import { FakeCardInputParser } from '../../../../../../test/fakes/fake-card-input-parser'
import { FakeClassInputParser } from '../../../../../../test/fakes/fake-class-input-parser'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

/**
 * REQ-261 no editor: a carta guarda só `abilityIds`; a leitura traz as
 * habilidades resolvidas da lista global; id inexistente, repetido, de
 * `holder` errado ou fora da restrição é 400; publicada só cita publicada.
 */

let store: InMemoryContentStore

function fieldsOf(result: { value: unknown }) {
  expect(result.value).toBeInstanceOf(ContentInvalidError)
  return (result.value as ContentInvalidError).details.fields
}

describe('REQ-261: cartas referenciam a lista de habilidades', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    store.collections = [{ id: 'fixture', name: 'Coleção', description: '' }]
    store.abilities = [
      makeStoredAbility({ id: 'fixture.flame-cut' }, 'published'),
      makeStoredAbility({ id: 'fixture.draft-cut' }, 'draft'),
      makeStoredAbility(
        { id: 'fixture.shatter', holder: 'enemy' },
        'published'
      ),
    ]
  })

  it('REQ-261: criar equipamento com abilityIds devolve as habilidades resolvidas e os ids', async () => {
    const result = await new CreateCardUseCase(
      store,
      new FakeCardInputParser()
    ).execute({
      collectionId: 'fixture',
      body: toCardInput(
        makeEquipmentCard({
          id: 'fixture.sword',
          abilityIds: ['fixture.flame-cut'],
        })
      ),
    })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    const { card } = result.value.editorCard
    expect(card.type === 'equipment' && card.abilityIds).toEqual([
      'fixture.flame-cut',
    ])
    expect(
      card.type === 'equipment' && card.abilities.map(({ id }) => id)
    ).toEqual(['fixture.flame-cut'])
  })

  it('REQ-261: Pool de inimigo — equipamento com habilidade holder enemy → abilityIds.0', async () => {
    const result = await new CreateCardUseCase(
      store,
      new FakeCardInputParser()
    ).execute({
      collectionId: 'fixture',
      body: toCardInput(
        makeEquipmentCard({
          id: 'fixture.sword',
          abilityIds: ['fixture.shatter'],
        })
      ),
    })

    expect(fieldsOf(result)).toEqual([
      { path: 'abilityIds.0', reason: 'abilityHolderMismatch' },
    ])
  })

  it('REQ-261: id inexistente e repetido são recusados com o índice', async () => {
    const result = await new CreateCardUseCase(
      store,
      new FakeCardInputParser()
    ).execute({
      collectionId: 'fixture',
      body: toCardInput(
        makeEquipmentCard({
          id: 'fixture.sword',
          abilityIds: [
            'fixture.flame-cut',
            'fixture.nope',
            'fixture.flame-cut',
          ],
        })
      ),
    })

    expect(fieldsOf(result)).toEqual([
      { path: 'abilityIds.1', reason: 'abilityNotFound' },
      { path: 'abilityIds.2', reason: 'duplicateValue' },
    ])
  })

  it('REQ-261: inimigo recusa habilidade holder player, com o caminho do bloco', async () => {
    const result = await new CreateCardUseCase(
      store,
      new FakeCardInputParser()
    ).execute({
      collectionId: 'fixture',
      body: toCardInput(
        makeCombatEventCard({
          enemies: [makeEnemy({ abilityIds: ['fixture.flame-cut'] })],
        })
      ),
    })

    expect(fieldsOf(result)).toEqual([
      { path: 'enemies.0.abilityIds.0', reason: 'abilityHolderMismatch' },
    ])
  })

  it('REQ-261: publicar carta que aponta para habilidade em rascunho → abilityIds.N; publicada → aceita', async () => {
    const card = makeEquipmentCard({
      id: 'fixture.sword',
      abilityIds: ['fixture.draft-cut'],
    })
    store.cards = [{ status: 'draft', card }]
    const sut = new PublishCardUseCase(store)

    const blocked = await sut.execute({ cardId: card.id })
    expect(fieldsOf(blocked)).toEqual([
      { path: 'abilityIds.0', reason: 'abilityNotPublished' },
    ])

    store.abilities = store.abilities.map((entry) =>
      entry.ability.id === 'fixture.draft-cut'
        ? { ...entry, status: 'published' as const }
        : entry
    )
    expect((await sut.execute({ cardId: card.id })).isRight()).toBe(true)
  })

  it('REQ-261: rascunho pode referenciar habilidade em rascunho', async () => {
    const result = await new CreateCardUseCase(
      store,
      new FakeCardInputParser()
    ).execute({
      collectionId: 'fixture',
      body: toCardInput(
        makeEquipmentCard({
          id: 'fixture.sword',
          abilityIds: ['fixture.draft-cut'],
        })
      ),
    })

    expect(result.isRight()).toBe(true)
  })

  it('REQ-261: editar carta publicada para citar habilidade em rascunho → 400', async () => {
    const card = makeEquipmentCard({ id: 'fixture.sword', abilityIds: [] })
    store.cards = [{ status: 'published', card }]

    const result = await new ReplaceCardUseCase(
      store,
      new FakeCardInputParser()
    ).execute({
      cardId: card.id,
      body: toCardInput({ ...card, abilityIds: ['fixture.draft-cut'] }),
    })

    expect(fieldsOf(result)).toEqual([
      { path: 'abilityIds.0', reason: 'abilityNotPublished' },
    ])
  })

  it('REQ-261: importar coleção confere os ids na lista, com o caminho cards.N.card.abilityIds.M, e ignora as habilidades resolvidas do export', async () => {
    const sut = new ImportCollectionUseCase(
      store,
      new FakeCardInputParser(),
      new FakeClassInputParser(),
      new InMemoryPartiesRepository()
    )
    const ok = makeEquipmentCard({
      id: 'fixture.ok',
      abilityIds: ['fixture.flame-cut'],
    })
    const bad = makeEquipmentCard({
      id: 'fixture.bad',
      abilityIds: ['fixture.shatter'],
    })

    const result = await sut.execute({
      body: {
        formatVersion: 1,
        collection: { id: 'fixture', name: 'Coleção', description: '' },
        cards: [
          { status: 'draft', card: ok },
          { status: 'draft', card: bad },
        ],
      },
      replace: 'true',
    })

    expect(fieldsOf(result)).toEqual([
      { path: 'cards.1.card.abilityIds.0', reason: 'abilityHolderMismatch' },
    ])
  })
})
