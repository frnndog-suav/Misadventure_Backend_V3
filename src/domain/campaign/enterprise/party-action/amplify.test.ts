import { describe, expect, it } from 'vitest'

import { parsePartyAction } from '.'

// T-200: forma do `amplify` em `useAbility` de combate (REQ-252; CONTRATO FEAT-42 `AbilityAmplifyRequest`).

const base = {
  type: 'useAbility',
  combatId: 'c1',
  turnId: 't1',
  abilityId: 'cleave',
  equipmentSlot: 'weapon',
  targetId: 'e1',
}

describe('parsePartyAction — amplify em useAbility de combate (REQ-252)', () => {
  it('REQ-252: amplify com units e payment → a ação carrega os dois', () => {
    const result = parsePartyAction({
      ...base,
      amplify: { units: 2, payment: { handCards: ['hand-1', 'hand-2'] } },
    })

    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({
      ...base,
      amplify: { units: 2, payment: { handCards: ['hand-1', 'hand-2'] } },
    })
  })

  it('REQ-252: amplify só com units: 0 → aceito (sem payment)', () => {
    const result = parsePartyAction({ ...base, amplify: { units: 0 } })

    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({ ...base, amplify: { units: 0 } })
  })

  it('REQ-252: sem amplify → a ação não ganha o campo', () => {
    const result = parsePartyAction(base)

    expect(result.isRight()).toBe(true)
    expect(result.value).not.toHaveProperty('amplify')
  })

  it.each([-1, 1.5, '2', null, true])(
    'REQ-252: units %j → amplify.units notNonNegativeInteger',
    (units) => {
      const result = parsePartyAction({ ...base, amplify: { units } })

      expect(result.isLeft()).toBe(true)
      expect(result.value).toEqual([
        { field: 'amplify.units', reason: 'notNonNegativeInteger' },
      ])
    }
  )

  it('REQ-252: amplify sem units → amplify.units required', () => {
    const result = parsePartyAction({ ...base, amplify: {} })

    expect(result.value).toEqual([
      { field: 'amplify.units', reason: 'required' },
    ])
  })

  it.each([[[]], ['2'], [3], [null]])(
    'REQ-252: amplify %j que não é objeto → amplify notObject',
    (amplify) => {
      const result = parsePartyAction({ ...base, amplify })

      expect(result.value).toEqual([{ field: 'amplify', reason: 'notObject' }])
    }
  )

  it('REQ-252: amplify.payment com o formato de payment e o caminho amplify.payment.*', () => {
    const result = parsePartyAction({
      ...base,
      amplify: {
        units: 1,
        payment: { handCards: 'hand-1', equipmentSlots: ['nope'] },
      },
    })

    expect(result.value).toEqual([
      { field: 'amplify.payment.handCards', reason: 'notArray' },
      { field: 'amplify.payment.equipmentSlots.0', reason: 'invalidItem' },
    ])
  })

  it('REQ-252: amplify.payment que não é objeto → amplify.payment notObject', () => {
    const result = parsePartyAction({
      ...base,
      amplify: { units: 1, payment: 'hand-1' },
    })

    expect(result.value).toEqual([
      { field: 'amplify.payment', reason: 'notObject' },
    ])
  })

  it('REQ-252: campo a mais dentro de amplify → amplify.<campo> unknownKey', () => {
    const result = parsePartyAction({
      ...base,
      amplify: { units: 1, extra: true },
    })

    expect(result.value).toEqual([
      { field: 'amplify.extra', reason: 'unknownKey' },
    ])
  })

  it('REQ-252: o payment do custo normal continua em payment, independente de amplify.payment', () => {
    const result = parsePartyAction({
      ...base,
      payment: { handCards: ['hand-3'] },
      amplify: { units: 1, payment: { handCards: ['hand-1'] } },
    })

    expect(result.value).toEqual({
      ...base,
      payment: { handCards: ['hand-3'] },
      amplify: { units: 1, payment: { handCards: ['hand-1'] } },
    })
  })
})
