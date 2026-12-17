import { describe, expect, it } from 'vitest'

import { parsePartyAction } from '.'

// T-201: forma do `amplify` em `prepare` `useAbility` (REQ-252; CONTRATO FEAT-42 `AbilityAmplifyRequest`).

const base = {
  type: 'prepare',
  operation: 'useAbility',
  abilityId: 'cleave',
  equipmentSlot: 'weapon',
}

describe('parsePartyAction — amplify em prepare useAbility (REQ-252)', () => {
  it('REQ-252: amplify com units e payment → a operação carrega os dois', () => {
    const amplify = { units: 2, payment: { handCards: ['hand-1', 'hand-2'] } }
    const result = parsePartyAction({ ...base, amplify })

    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({ ...base, amplify })
  })

  it('REQ-252: amplify só com units: 0 → aceito', () => {
    const result = parsePartyAction({ ...base, amplify: { units: 0 } })

    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({ ...base, amplify: { units: 0 } })
  })

  it('REQ-252: sem amplify → a operação não ganha o campo', () => {
    const result = parsePartyAction(base)

    expect(result.isRight()).toBe(true)
    expect(result.value).not.toHaveProperty('amplify')
  })

  it.each([-1, 1.5, '2', null])(
    'REQ-252: units %j → amplify.units notNonNegativeInteger',
    (units) => {
      const result = parsePartyAction({ ...base, amplify: { units } })

      expect(result.isLeft()).toBe(true)
      expect(result.value).toEqual([
        { field: 'amplify.units', reason: 'notNonNegativeInteger' },
      ])
    }
  )

  it('REQ-252: amplify que não é objeto → amplify notObject', () => {
    const result = parsePartyAction({ ...base, amplify: 'x' })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toEqual([{ field: 'amplify', reason: 'notObject' }])
  })

  it('REQ-252: amplify.payment inválido → caminho amplify.payment.*', () => {
    const result = parsePartyAction({
      ...base,
      amplify: { units: 1, payment: { handCards: 'x' } },
    })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toEqual([
      { field: 'amplify.payment.handCards', reason: 'notArray' },
    ])
  })
})
