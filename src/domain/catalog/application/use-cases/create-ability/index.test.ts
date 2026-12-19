import { beforeEach, describe, expect, it } from 'vitest'

import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { makeClassDefinition } from '../../../../../../test/factories/make-card'
import {
  makeLibraryAbility,
  makeStoredAbility,
} from '../../../../../../test/factories/make-library-ability'
import { FakeAbilityInputParser } from '../../../../../../test/fakes/fake-ability-input-parser'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { CreateAbilityUseCase } from '.'

let store: InMemoryContentStore
let parser: FakeAbilityInputParser
let sut: CreateAbilityUseCase

describe('CreateAbilityUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    parser = new FakeAbilityInputParser()
    sut = new CreateAbilityUseCase(
      store,
      parser,
      fixedClock('2026-12-19T10:00:00.000Z')
    )
  })

  it('REQ-259: cria como rascunho, grava na lista e devolve usedBy vazio', async () => {
    const result = await sut.execute({ body: makeLibraryAbility() })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.editorAbility).toEqual({
      ability: makeLibraryAbility(),
      status: 'draft',
      updatedAt: '2026-12-19T10:00:00.000Z',
      usedBy: [],
    })
    expect(store.abilities).toEqual([
      {
        ability: makeLibraryAbility(),
        status: 'draft',
        updatedAt: '2026-12-19T10:00:00.000Z',
      },
    ])
  })

  it('REQ-259: problema de formato → CONTENT_INVALID, nada gravado', async () => {
    parser.issues = [{ path: 'holder', reason: 'invalidFormat' }]

    const result = await sut.execute({ body: {} })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(ContentInvalidError)
    expect(store.abilities).toEqual([])
  })

  it('REQ-259: regra de conteúdo (holder enemy com classRestriction) → CONTENT_INVALID no campo', async () => {
    const result = await sut.execute({
      body: makeLibraryAbility({ holder: 'enemy', classRestriction: ['mage'] }),
    })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(ContentInvalidError)
    expect((result.value as ContentInvalidError).details.fields).toEqual([
      { path: 'classRestriction', reason: 'enemyAbilityRestricted' },
    ])
    expect(store.abilities).toEqual([])
  })

  it('REQ-259: especialização que não existe na classe → CONTENT_INVALID; existente passa', async () => {
    store.classes = [
      {
        status: 'published',
        classDefinition: makeClassDefinition({
          specializations: [
            {
              id: 'knight',
              name: 'Cavaleiro',
              additionalAttributes: [],
              reinforcedAttributes: [],
              effects: [],
            },
          ],
        }),
      },
    ]

    const bad = await sut.execute({
      body: makeLibraryAbility({
        specializationRestriction: [
          { classId: 'warrior', specializationId: 'ghost' },
        ],
      }),
    })
    const good = await sut.execute({
      body: makeLibraryAbility({
        specializationRestriction: [
          { classId: 'warrior', specializationId: 'knight' },
        ],
      }),
    })

    expect(bad.isLeft()).toBe(true)
    expect(good.isRight()).toBe(true)
  })

  it('REQ-259: id já usado → CONTENT_ID_TAKEN em id, nada muda', async () => {
    store.abilities = [makeStoredAbility({}, 'published')]

    const result = await sut.execute({ body: makeLibraryAbility() })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(ContentIdTakenError)
    expect((result.value as ContentIdTakenError).details.fields).toEqual([
      { path: 'id', reason: 'idTaken' },
    ])
    expect(store.abilities).toHaveLength(1)
    expect(store.abilities[0].status).toBe('published')
  })
})
