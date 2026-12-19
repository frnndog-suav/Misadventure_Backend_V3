import { describe, expect, it } from 'vitest'

import { makeLibraryAbility } from '../../../test/factories/make-library-ability'

import { ZodAbilityInputParser } from './zod-ability-input-parser'

const sut = new ZodAbilityInputParser()

describe('ZodAbilityInputParser', () => {
  it('REQ-259: aceita o AbilityInput e descarta o name das especializações', () => {
    const ref = { classId: 'warrior', specializationId: 'knight' }
    const result = sut.parse(
      makeLibraryAbility({
        specializationRestriction: [{ ...ref, name: 'Cavaleiro' }] as never,
        equipmentRestriction: {
          slots: ['weapon'],
          tags: ['Espada'],
          classes: ['warrior'],
          specializations: [{ ...ref, name: 'Cavaleiro' }] as never,
          rarities: ['rare'],
        },
      })
    )

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.specializationRestriction).toEqual([ref])
    expect(result.value.equipmentRestriction.specializations).toEqual([ref])
  })

  it('REQ-263: specializationRestriction ausente = []', () => {
    const { specializationRestriction, ...rest } = makeLibraryAbility()
    void specializationRestriction

    const result = sut.parse(rest)

    expect(result.isRight() && result.value.specializationRestriction).toEqual(
      []
    )
  })

  it('REQ-259: holder fora de player/enemy/both → problema em holder, com mensagem pt-BR', () => {
    const result = sut.parse({ ...makeLibraryAbility(), holder: 'monster' })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toHaveLength(1)
    expect(result.value[0]).toMatchObject({
      path: 'holder',
      reason: 'invalidFormat',
    })
    expect(result.value[0].message).toMatch(/inválid/i)
  })

  it('REQ-259: slots.N e rarities.N fora dos valores → caminho com índice', () => {
    const result = sut.parse({
      ...makeLibraryAbility(),
      equipmentRestriction: {
        slots: ['weapon', 'armor'],
        tags: [],
        classes: [],
        specializations: [],
        rarities: ['common', 'mythic'],
      },
    })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value.map(({ path }) => path)).toEqual([
      'equipmentRestriction.slots.1',
      'equipmentRestriction.rarities.1',
    ])
  })

  it('REQ-259: campo desconhecido, holder ausente e corpo que não é objeto', () => {
    const unknown = sut.parse({ ...makeLibraryAbility(), extra: 1 })
    const { holder, ...withoutHolder } = makeLibraryAbility()
    void holder
    const missing = sut.parse(withoutHolder)
    const notObject = sut.parse([])

    expect(unknown.isLeft() && unknown.value).toEqual([
      { path: 'extra', reason: 'unknownField' },
    ])
    expect(missing.isLeft() && missing.value[0].path).toBe('holder')
    expect(notObject.isLeft() && notObject.value).toEqual([
      { path: '', reason: 'notAnObject' },
    ])
  })
})
