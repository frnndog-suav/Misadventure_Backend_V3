import { beforeEach, describe, expect, it } from 'vitest'
import { ZodCardInputParser } from './zod-card-input-parser'
import {
  makeCombatEventCard,
  makeCollection,
  makeEffect,
  makeItemCard,
  toCardInput,
} from '../../../test/factories/make-card'
import { FakeClassInputParser } from '../../../test/fakes/fake-class-input-parser'
import { InMemoryContentStore } from '../../../test/fakes/in-memory-content-store'
import { InMemoryPartiesRepository } from '../../../test/repositories/in-memory-parties-repository'
import { CreateCardUseCase } from '@/domain/catalog/application/use-cases/create-card'
import { ImportCollectionUseCase } from '@/domain/catalog/application/use-cases/import-collection'
import { ImportBatchUseCase } from '@/domain/catalog/application/use-cases/import-collection/batch'
import { PublishCardUseCase } from '@/domain/catalog/application/use-cases/publish-card'
import { ReplaceCardUseCase } from '@/domain/catalog/application/use-cases/replace-card'

const collection = { ...makeCollection(), description: '' }
const outcomes = ['goodOutcome', 'badOutcome'] as const
const durations = ['untilEventPhaseEnd', 'untilEventEnd'] as const
const cases = outcomes.flatMap((field) =>
  durations.map((kind) => ({ field, kind }))
)

describe.each(cases)('T-192: $field / $kind', ({ field, kind }) => {
  const outcome = { text: 'Desfecho.', steps: [] }
  const valid = makeCombatEventCard({
    goodOutcome: outcome,
    badOutcome: outcome,
  })
  const invalid = makeCombatEventCard({
    ...valid,
    [field]: {
      ...outcome,
      steps: [
        {
          type: 'effect',
          effect: {
            text: 'Ganhe ouro.',
            activation: [{ kind: 'gainGold', amount: 1 }],
            duration: { kind: 'immediate' },
            mark: null,
          },
        },
        {
          type: 'effect',
          effect: {
            text: 'Aumente o ataque.',
            activation: [
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'attack', amount: 1 }],
              },
            ],
            duration: { kind },
            mark: 'buff',
          },
        },
      ],
    },
  })
  const path = field + '.steps.1.effect.duration'
  const body = toCardInput(invalid)
  const file = {
    formatVersion: 1,
    collection,
    cards: [
      { status: 'draft', card: makeItemCard() },
      { status: 'published', card: invalid },
    ],
  }

  const parser = new ZodCardInputParser()
  let store: InMemoryContentStore
  let create: CreateCardUseCase
  let importer: ImportCollectionUseCase

  beforeEach(() => {
    store = new InMemoryContentStore()
    store.collections = [collection]
    create = new CreateCardUseCase(store, parser)
    importer = new ImportCollectionUseCase(
      store,
      parser,
      new FakeClassInputParser(),
      new InMemoryPartiesRepository()
    )
  })

  function expectInvalid(
    result: { isLeft(): boolean; value: unknown },
    path: string
  ) {
    expect(result.isLeft()).toBe(true)
    expect(result.value).toMatchObject({
      code: 'CONTENT_INVALID',
      details: { fields: [{ path }] },
    })
  }

  it('REQ-43: recusa criação sem gravar a carta', async () => {
    expectInvalid(
      await create.execute({ collectionId: collection.id, body }),
      path
    )
    expect(store.cards).toEqual([])
  })

  it('REQ-43: recusa edição e preserva a carta publicada', async () => {
    const existing = { status: 'published' as const, card: valid }
    store.cards = [existing]
    const replace = new ReplaceCardUseCase(store, parser)
    expectInvalid(await replace.execute({ cardId: valid.id, body }), path)
    expect(store.cards).toEqual([existing])
  })

  it('REQ-45: recusa publicação de rascunho preexistente', async () => {
    const existing = { status: 'draft' as const, card: invalid }
    store.cards = [existing]
    expectInvalid(
      await new PublishCardUseCase(store).execute({ cardId: invalid.id }),
      path
    )
    expect(store.cards).toEqual([existing])
  })

  it('REQ-48: recusa importação avulsa sem gravar a coleção', async () => {
    store.collections = []
    expectInvalid(
      await importer.execute({ body: file }),
      'cards.1.card.' + path
    )
    expect(store.collections).toEqual([])
    expect(store.cards).toEqual([])
  })

  it.each([true, false])(
    'REQ-217/REQ-218: lote cards (prévia = %s)',
    async (dryRun) => {
      const item = makeItemCard()
      const result = await new ImportBatchUseCase(
        store,
        create,
        importer
      ).execute(
        {
          formatVersion: 1,
          mode: 'cards',
          collectionId: collection.id,
          cards: [body, toCardInput(item)],
        },
        dryRun
      )
      expect(result.value).toMatchObject({
        items: [
          {
            status: 'rejected',
            error: {
              code: 'CONTENT_INVALID',
              fields: [{ path: 'cards.0.' + path }],
            },
          },
          { status: dryRun ? 'accepted' : 'imported' },
        ],
      })
      expect(store.cards.map(({ card }) => card.id)).toEqual(
        dryRun ? [] : [item.id]
      )
    }
  )

  it.each([true, false])(
    'REQ-217/REQ-218: lote collections (prévia = %s)',
    async (dryRun) => {
      store.collections = []
      const other = {
        id: 'other',
        name: 'Outra coleção',
        description: '',
      }
      const result = await new ImportBatchUseCase(
        store,
        create,
        importer
      ).execute(
        {
          formatVersion: 1,
          mode: 'collections',
          collections: [
            { formatVersion: 1, collection: other, cards: [] },
            file,
          ],
        },
        dryRun
      )
      expect(result.value).toMatchObject({
        items: [
          { status: dryRun ? 'accepted' : 'imported' },
          {
            status: 'rejected',
            error: {
              code: 'CONTENT_INVALID',
              fields: [{ path: 'collections.1.cards.1.card.' + path }],
            },
          },
        ],
      })
      expect(store.collections.map(({ id }) => id)).toEqual(
        dryRun ? [] : [other.id]
      )
      expect(store.cards).toEqual([])
    }
  )
})

it.each(durations)(
  'T-192 / REQ-43: aceita efeito de item com %s',
  async (kind) => {
    const store = new InMemoryContentStore()
    store.collections = [collection]
    const duration =
      kind === 'untilEventPhaseEnd'
        ? { kind, phase: 'encounter' as const }
        : { kind }
    const card = makeItemCard({
      effects: [
        makeEffect({
          activation: [
            {
              kind: 'modifierFlat',
              changes: [{ modifier: 'attack', amount: 1 }],
            },
          ],
          duration,
          mark: 'buff',
        }),
      ],
    })
    const result = await new CreateCardUseCase(
      store,
      new ZodCardInputParser()
    ).execute({ collectionId: collection.id, body: toCardInput(card) })
    expect(result.isRight()).toBe(true)
    expect(store.cards[0]?.card).toMatchObject({ effects: [{ duration }] })
  }
)
