import { beforeEach, describe, expect, it } from 'vitest'

import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { CreateCardUseCase } from '@/domain/catalog/application/use-cases/create-card'
import { ContentIssuesPresenter } from '@/infra/http/presenters/content-issues-presenter'

import {
  makeDimensionCard,
  makeItemCard,
  makeUrbanZoneCard,
  toCardInput,
} from '../../../test/factories/make-card'
import { InMemoryContentStore } from '../../../test/fakes/in-memory-content-store'
import { catalogIssueMessage } from './content-messages'
import { ZodCardInputParser } from './zod-card-input-parser'

const HINT = 'Dizem que as raízes mais velhas guardam promessas.'

const shard = { ...makeItemCard({ id: 'fixture.shard' }), completionItem: true }
const zone = makeUrbanZoneCard()
const dimension = makeDimensionCard({ arrivalZoneTitle: null })

function body(entry: Record<string, unknown>): Record<string, unknown> {
  return {
    ...toCardInput(dimension),
    completion: {
      zoneTitle: zone.title,
      requirement: [{ cardId: shard.id, count: 1, ...entry }],
      grandPrize: { cards: [], gold: 0 },
      finalBoss: null,
    },
  }
}

describe('REQ-312 — dicas dos itens de conclusão', () => {
  const parser = new ZodCardInputParser()
  let store: InMemoryContentStore

  beforeEach(() => {
    store = new InMemoryContentStore()
    store.collections = [{ id: 'fixture', name: 'Coleção', description: '' }]
    store.cards = [shard, zone].map((card) => ({ status: 'published', card }))
  })

  function hintOf(entry: Record<string, unknown>) {
    const { value } = parser.parse(body(entry))
    if (!('type' in value) || value.type !== 'dimension')
      throw new Error('Dimensão recusada')
    return value.completion?.requirement[0]
  }

  it.each([
    ['ausente', {}, null],
    ['null', { hint: null }, null],
    ['vazia', { hint: '' }, null],
    ['só com espaços', { hint: '   ' }, null],
    ['só com espaços acima de 200', { hint: ' '.repeat(201) }, null],
    ['com texto', { hint: HINT }, HINT],
  ])('REQ-312: dica %s', (_case, entry, expected) => {
    expect(hintOf(entry)).toStrictEqual({
      cardId: shard.id,
      count: 1,
      hint: expected,
    })
  })

  function create(hint: string) {
    return new CreateCardUseCase(store, parser).execute({
      collectionId: 'fixture',
      body: body({ hint }),
    })
  }

  it('REQ-312: aceita 200 caracteres', async () => {
    const result = await create('a'.repeat(200))

    expect(result.isRight()).toBe(true)
  })

  it('REQ-312: recusa 201 caracteres no caminho da dica, sem gravar', async () => {
    const result = await create('a'.repeat(201))

    expect(result.value).toBeInstanceOf(ContentInvalidError)
    if (!(result.value instanceof ContentInvalidError)) return
    expect(
      ContentIssuesPresenter.toHTTP(result.value.details.fields).fields
    ).toEqual([
      {
        path: 'completion.requirement.0.hint',
        message: 'Use no máximo 200 caracteres.',
      },
    ])
    expect(await store.findEditorCard(dimension.id)).toBeNull()
  })

  it('REQ-312: o relatório do boot usa a mesma mensagem', () => {
    expect(catalogIssueMessage('hintTooLong')).toBe(
      'Use no máximo 200 caracteres.'
    )
  })
})
