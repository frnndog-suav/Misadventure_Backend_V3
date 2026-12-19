import { beforeEach, describe, expect, it } from 'vitest'

import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { ContentLockedError } from '@/domain/catalog/application/use-cases/_errors/content-locked-error'
import {
  makeLibraryAbility,
  makeStoredAbility,
} from '../../../../../../test/factories/make-library-ability'
import { FakeAbilityInputParser } from '../../../../../../test/fakes/fake-ability-input-parser'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { ReplaceAbilityUseCase } from '.'

let store: InMemoryContentStore
let parser: FakeAbilityInputParser
let sut: ReplaceAbilityUseCase

describe('ReplaceAbilityUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    parser = new FakeAbilityInputParser()
    store.abilities = [makeStoredAbility({}, 'published')]
    sut = new ReplaceAbilityUseCase(
      store,
      parser,
      fixedClock('2026-12-19T11:00:00.000Z')
    )
  })

  it('REQ-259: substitui inteira, mantém o status e atualiza updatedAt', async () => {
    const result = await sut.execute({
      abilityId: 'fixture.flame-cut',
      body: makeLibraryAbility({ power: 9 }),
    })

    expect(result.isRight()).toBe(true)
    expect(store.abilities).toEqual([
      {
        ability: makeLibraryAbility({ power: 9 }),
        status: 'published',
        updatedAt: '2026-12-19T11:00:00.000Z',
      },
    ])
  })

  it('REQ-259: inexistente → ABILITY_NOT_FOUND', async () => {
    const result = await sut.execute({
      abilityId: 'fixture.nope',
      body: makeLibraryAbility(),
    })

    expect(result.isLeft() && result.value).toBeInstanceOf(AbilityNotFoundError)
  })

  it('REQ-259: corpo inválido (formato ou regra) → CONTENT_INVALID, nada muda', async () => {
    const rule = await sut.execute({
      abilityId: 'fixture.flame-cut',
      body: makeLibraryAbility({ holder: 'enemy', classRestriction: ['mage'] }),
    })
    parser.issues = [{ path: 'power', reason: 'invalidFormat' }]
    const format = await sut.execute({
      abilityId: 'fixture.flame-cut',
      body: {},
    })

    expect(rule.isLeft() && rule.value).toBeInstanceOf(ContentInvalidError)
    expect(format.isLeft() && format.value).toBeInstanceOf(ContentInvalidError)
    expect(store.abilities[0].ability.power).toBe(6)
  })

  it('REQ-259: id novo em habilidade publicada → CONTENT_LOCKED', async () => {
    const result = await sut.execute({
      abilityId: 'fixture.flame-cut',
      body: makeLibraryAbility({ id: 'fixture.other' }),
    })

    expect(result.isLeft() && result.value).toBeInstanceOf(ContentLockedError)
  })

  it('REQ-259: rascunho é renomeado; id novo já usado → CONTENT_ID_TAKEN', async () => {
    store.abilities = [
      makeStoredAbility({}, 'draft'),
      makeStoredAbility({ id: 'fixture.taken' }, 'draft'),
    ]

    const taken = await sut.execute({
      abilityId: 'fixture.flame-cut',
      body: makeLibraryAbility({ id: 'fixture.taken' }),
    })
    const renamed = await sut.execute({
      abilityId: 'fixture.flame-cut',
      body: makeLibraryAbility({ id: 'fixture.fresh' }),
    })

    expect(taken.isLeft() && taken.value).toBeInstanceOf(ContentIdTakenError)
    expect(renamed.isRight()).toBe(true)
    expect(store.abilities.map(({ ability }) => ability.id).sort()).toEqual([
      'fixture.fresh',
      'fixture.taken',
    ])
  })
})
