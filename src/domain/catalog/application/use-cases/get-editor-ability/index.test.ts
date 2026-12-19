import { beforeEach, describe, expect, it } from 'vitest'

import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { makeClassDefinition } from '../../../../../../test/factories/make-card'
import { makeStoredAbility } from '../../../../../../test/factories/make-library-ability'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { GetEditorAbilityUseCase } from '.'

let store: InMemoryContentStore
let sut: GetEditorAbilityUseCase

describe('GetEditorAbilityUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    sut = new GetEditorAbilityUseCase(store)
  })

  it('REQ-259: devolve a habilidade com status, updatedAt e usedBy', async () => {
    store.abilities = [makeStoredAbility({}, 'published')]

    const result = await sut.execute({ abilityId: 'fixture.flame-cut' })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.editorAbility).toEqual({
      ...store.abilities[0],
      usedBy: [],
    })
  })

  it('REQ-259: o name das especializações vem da definição da classe', async () => {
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
    const ref = { classId: 'warrior' as const, specializationId: 'knight' }
    store.abilities = [
      makeStoredAbility({
        specializationRestriction: [ref],
        equipmentRestriction: {
          slots: [],
          tags: [],
          classes: [],
          specializations: [ref],
          rarities: [],
        },
      }),
    ]

    const result = await sut.execute({ abilityId: 'fixture.flame-cut' })

    if (result.isLeft()) throw new Error('esperava sucesso')
    const { ability } = result.value.editorAbility
    expect(ability.specializationRestriction).toEqual([
      { ...ref, name: 'Cavaleiro' },
    ])
    expect(ability.equipmentRestriction.specializations).toEqual([
      { ...ref, name: 'Cavaleiro' },
    ])
  })

  it('REQ-259: inexistente → ABILITY_NOT_FOUND', async () => {
    const result = await sut.execute({ abilityId: 'fixture.nope' })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(AbilityNotFoundError)
  })
})
