import { describe, expect, it } from 'vitest'

import { parseAiSimulationRequest } from './parse-request'

const LIMITS = { maxPlayers: 6, maxRuns: 20 }
const VALID = {
  dimensionCardId: 'fixture.test-dimension',
  aiCount: 2,
  runs: 3,
  seed: 42,
}

function issuesOf(body: unknown, limits = LIMITS) {
  const result = parseAiSimulationRequest(body, limits)
  expect(result.isLeft()).toBe(true)
  return result.isLeft() ? result.value : []
}

describe('parseAiSimulationRequest', () => {
  it('REQ-197: aceita o pedido válido e as bordas das faixas', () => {
    expect(parseAiSimulationRequest(VALID, LIMITS).value).toEqual(VALID)
    const edge = { ...VALID, aiCount: 6, runs: 20, seed: 2147483647 }
    expect(parseAiSimulationRequest(edge, LIMITS).value).toEqual(edge)
    const low = { ...VALID, aiCount: 1, runs: 1, seed: 0 }
    expect(parseAiSimulationRequest(low, LIMITS).value).toEqual(low)
  })

  it.each([null, undefined, [], 'texto', 3])(
    'REQ-200: corpo %j que não é objeto → invalidBody',
    (body) => {
      expect(issuesOf(body)).toEqual([{ field: null, reason: 'invalidBody' }])
    }
  )

  it('REQ-200: campos ausentes → required, na ordem do contrato', () => {
    expect(issuesOf({})).toEqual([
      { field: 'dimensionCardId', reason: 'required' },
      { field: 'aiCount', reason: 'required' },
      { field: 'runs', reason: 'required' },
      { field: 'seed', reason: 'required' },
    ])
  })

  it('REQ-200: cenário do contrato (fora da faixa, não inteiro e chave a mais)', () => {
    expect(
      issuesOf({ ...VALID, aiCount: 0, runs: 21, seed: 1.5, foo: 1 })
    ).toEqual([
      { field: 'aiCount', reason: 'outOfRange' },
      { field: 'runs', reason: 'outOfRange' },
      { field: 'seed', reason: 'notInteger' },
      { field: 'foo', reason: 'unknownKey' },
    ])
  })

  it('REQ-200: dimensionCardId que não é texto → notString', () => {
    expect(issuesOf({ ...VALID, dimensionCardId: 7 })).toEqual([
      { field: 'dimensionCardId', reason: 'notString' },
    ])
  })

  it.each([['2'], [null], [1.5], [Number.NaN]])(
    'REQ-200: aiCount %j → notInteger',
    (aiCount) => {
      expect(issuesOf({ ...VALID, aiCount })).toEqual([
        { field: 'aiCount', reason: 'notInteger' },
      ])
    }
  )

  it('REQ-200: seed fora de 0 a 2147483647 → outOfRange', () => {
    for (const seed of [-1, 2147483648]) {
      expect(issuesOf({ ...VALID, seed })).toEqual([
        { field: 'seed', reason: 'outOfRange' },
      ])
    }
  })

  it('REQ-197: os limites vêm da configuração vigente', () => {
    const limits = { maxPlayers: 3, maxRuns: 5 }
    expect(issuesOf({ ...VALID, aiCount: 4, runs: 6 }, limits)).toEqual([
      { field: 'aiCount', reason: 'outOfRange' },
      { field: 'runs', reason: 'outOfRange' },
    ])
  })
})
