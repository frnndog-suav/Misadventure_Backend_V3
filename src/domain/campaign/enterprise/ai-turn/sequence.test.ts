import { expect, it } from 'vitest'
import { rankSequences } from './sequence'
import type { Candidate } from '.'

const move = (peak: number): Candidate => ({
  action: { type: 'move', zoneId: 'mine' },
  scores: { peak },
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
