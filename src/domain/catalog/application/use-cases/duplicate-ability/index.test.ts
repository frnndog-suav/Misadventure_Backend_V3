import { beforeEach, describe, expect, it } from 'vitest'

import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { makeStoredAbility } from '../../../../../../test/factories/make-library-ability'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { DuplicateAbilityUseCase } from '.'

let store: InMemoryContentStore
let sut: DuplicateAbilityUseCase

describe('DuplicateAbilityUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    store.abilities = [makeStoredAbility({}, 'published')]
    sut = new DuplicateAbilityUseCase(
      store,
      fixedClock('2026-12-19T13:00:00.000Z')
    )
  })

  it('REQ-259: gera rascunho com id novo (-copia, -copia-2…) e o resto igual', async () => {
    const first = await sut.execute({ abilityId: 'fixture.flame-cut' })
    const second = await sut.execute({ abilityId: 'fixture.flame-cut' })

    if (first.isLeft() || second.isLeft()) throw new Error('esperava sucesso')
    expect(first.value.editorAbility.ability.id).toBe('fixture.flame-cut-copia')
    expect(second.value.editorAbility.ability.id).toBe(
      'fixture.flame-cut-copia-2'
    )
    expect(first.value.editorAbility).toMatchObject({
      status: 'draft',
      updatedAt: '2026-12-19T13:00:00.000Z',
      usedBy: [],
    })
    expect(first.value.editorAbility.ability.name).toBe('Corte Flamejante')
    expect(store.abilities).toHaveLength(3)
  })

  it('REQ-259: inexistente → ABILITY_NOT_FOUND', async () => {
    const result = await sut.execute({ abilityId: 'fixture.nope' })

    expect(result.isLeft() && result.value).toBeInstanceOf(AbilityNotFoundError)
  })
})
