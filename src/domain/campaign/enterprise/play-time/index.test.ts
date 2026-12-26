import { describe, expect, it } from 'vitest'

import { fixedClock } from '../../../../../test/fakes/fixed-clock'
import {
  countPlayTime,
  parsePlayTimeRequest,
  playTimeSeconds,
  settlePlayTime,
  type TPlayTime,
  type TPlayTimeState,
} from '.'

/** Instante a `milliseconds` do início. */
function at(milliseconds: number) {
  const instant = fixedClock('2026-12-26T12:00:00.000Z').now()
  instant.setUTCMilliseconds(milliseconds)
  return instant
}

function count(...notices: [TPlayTimeState, number][]) {
  return notices.reduce<TPlayTime | undefined>(
    (time, [state, ms]) => countPlayTime(time, state, at(ms)),
    undefined
  )
}

describe('tempo da partida', () => {
  it('REQ-301: active em 0 s e 30 s e paused em 40 s somam 40 s', () => {
    expect(
      count(['active', 0], ['active', 30_000], ['paused', 40_000])
    ).toEqual({ elapsedMs: 40_000, markedAt: null })
  })

  it('REQ-301: o primeiro active só grava a marca', () => {
    expect(count(['active', 0])).toEqual({
      elapsedMs: 0,
      markedAt: at(0).toISOString(),
    })
  })

  it.each([
    { gap: 60_000, seconds: 60 },
    { gap: 60_001, seconds: 0 },
    { gap: 61_000, seconds: 0 },
    { gap: -5_000, seconds: 0 },
  ])(
    'REQ-301: intervalo de $gap ms soma $seconds s e a marca passa a ser agora',
    ({ gap, seconds }) => {
      const time = count(['active', 0], ['active', gap])

      expect(playTimeSeconds(time)).toBe(seconds)
      expect(time?.markedAt).toBe(at(gap).toISOString())
    }
  )

  it('REQ-301: sem marca nada é somado', () => {
    expect(count(['paused', 30_000])).toEqual({ elapsedMs: 0, markedAt: null })
    expect(
      count(['active', 0], ['paused', 10_000], ['active', 20_000])?.elapsedMs
    ).toBe(10_000)
  })

  it('REQ-301: guarda milissegundos e arredonda só a saída, para baixo', () => {
    const time = count(['active', 0], ['active', 1_600], ['paused', 3_900])

    expect(time?.elapsedMs).toBe(3_900)
    expect(playTimeSeconds(time)).toBe(3)
    expect(playTimeSeconds(undefined)).toBe(0)
  })

  it('REQ-303: fechar o tempo soma o intervalo pendente e apaga a marca', () => {
    expect(settlePlayTime(count(['active', 0]), at(20_000))).toEqual({
      elapsedMs: 20_000,
      markedAt: null,
    })
  })

  it.each(['active', 'paused'])(
    'REQ-302: aceita %s e ignora campo a mais',
    (state) => {
      const parsed = parsePlayTimeRequest({ state, extra: 1 })

      expect(parsed.isRight()).toBe(true)
      expect(parsed.value).toBe(state)
    }
  )

  it.each([
    { body: undefined, field: null, reason: 'invalidBody' },
    { body: null, field: null, reason: 'invalidBody' },
    { body: [], field: null, reason: 'invalidBody' },
    { body: 'active', field: null, reason: 'invalidBody' },
    { body: {}, field: 'state', reason: 'required' },
    { body: { state: 'x' }, field: 'state', reason: 'invalidValue' },
    { body: { state: null }, field: 'state', reason: 'invalidValue' },
    { body: { state: 1 }, field: 'state', reason: 'invalidValue' },
  ])('REQ-302: corpo $body → $reason', ({ body, field, reason }) => {
    const parsed = parsePlayTimeRequest(body)

    expect(parsed.isLeft()).toBe(true)
    expect(parsed.value).toEqual({ field, reason })
  })
})
