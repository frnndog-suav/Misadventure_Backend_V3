import { beforeEach, describe, expect, it } from 'vitest'

import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { makeStoredAbility } from '../../../../../../test/factories/make-library-ability'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { DeleteAbilityUseCase } from '.'

let store: InMemoryContentStore
let sut: DeleteAbilityUseCase

describe('DeleteAbilityUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    store.abilities = [
      makeStoredAbility({}, 'published'),
      makeStoredAbility({ id: 'fixture.shatter' }, 'draft'),
    ]
    sut = new DeleteAbilityUseCase(store)
  })

  it('REQ-259: remove a habilidade (rascunho ou publicada) sem uso', async () => {
    const published = await sut.execute({ abilityId: 'fixture.flame-cut' })
    const draft = await sut.execute({ abilityId: 'fixture.shatter' })

    expect(published.isRight()).toBe(true)
    expect(draft.isRight()).toBe(true)
    expect(store.abilities).toEqual([])
  })

  it('REQ-259: inexistente → ABILITY_NOT_FOUND, nada muda', async () => {
    const result = await sut.execute({ abilityId: 'fixture.nope' })

    expect(result.isLeft() && result.value).toBeInstanceOf(AbilityNotFoundError)
    expect(store.abilities).toHaveLength(2)
  })
})
