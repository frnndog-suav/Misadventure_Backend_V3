import { expect, it } from 'vitest'
import { compareCandidates, rankSequences } from './sequence'
import type { Candidate } from '.'

const move = (peak: number): Candidate => ({
  action: { type: 'move', zoneId: 'mine' },
  scores: { peak },
})

it.each([
  [5, 0.98, true],
  [5, 0.95, true],
  [5, 0.949, false],
  [0, 0.98, false],
  [0, 1 - Number.EPSILON, false],
  [0, 1, true],
])('REQ-285 tolerance %i with safety %f', (percent, safety, wins) => {
  const order = ['avoidKnockout', 'dimensionCompletion'] as const
  const safe = { ...move(0), scores: { avoidKnockout: 1 } }
  const advance = {
    ...move(0),
    scores: { avoidKnockout: safety, dimensionCompletion: 1 },
  }
  const compare = compareCandidates(order, percent)
  expect(compare(advance, safe) < 0).toBe(wins)
  expect(compare(safe, advance) > 0).toBe(wins)
  const result = rankSequences([safe, advance], order, () => [], percent)
  expect(result.ranked[0]).toBe(wins ? advance : safe)
})

it('REQ-283 prefers two actions over the best single action and keeps fallback', () => {
  const direct = move(0.8)
  const setup = move(0.3)
  const result = rankSequences([direct, setup], ['peak'], (c) =>
    c === setup ? [move(1)] : []
  )
  expect(result.ranked).toEqual([setup, direct])
})

it('REQ-283 expands four paths twice and evaluates at most 200 choices', () => {
  let calls = 0
  const choices = (n: number) => Array.from({ length: n }, () => move(0.1))
  const result = rankSequences(choices(6), ['peak'], () => {
    calls++
    return choices(6)
  })
  expect(calls).toBe(8)
  expect(result.evaluations).toBe(54)
  expect(
    rankSequences(choices(50), ['peak'], () => choices(60)).evaluations
  ).toBe(200)
})
