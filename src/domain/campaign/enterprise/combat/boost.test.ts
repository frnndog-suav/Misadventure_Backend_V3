import { expect, it } from 'vitest'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import type { TAttribute } from '@/domain/catalog/enterprise/value-objects/card'
import { boostBonus } from './boost'

it('REQ-318 — sinérgica pode valer mais como secundária e só conta uma vez', () => {
  const options = {
    main: new Set<TAttribute>(['strength']),
    pairs: [],
    attributes: (id: string): TAttribute[] =>
      id === 'both' ? ['strength', 'wisdom'] : ['wisdom'],
  }
  const cards = ['both', 'w', 'w'].map((cardId) => ({ cardId }))
  for (const order of [cards, [...cards].reverse()]) {
    const result = boostBonus(options, order, GAME_CONFIG_DEFAULTS)
    expect(result.bonusPercent).toBe(80)
    expect(result.parts).toContainEqual({
      text: 'Trinca de Sabedoria',
      percent: 40,
    })
  }
})
it('REQ-318 — principais ocupam as primeiras cinco posições', () => {
  const options = {
    main: new Set<TAttribute>(['strength']),
    pairs: [],
    attributes: (id: string): TAttribute[] =>
      id === 's' ? ['strength'] : ['wisdom'],
  }
  expect(
    boostBonus(
      options,
      ['w', 's', 's', 's', 's', 's'].map((cardId) => ({ cardId })),
      GAME_CONFIG_DEFAULTS
    ).bonusPercent
  ).toBe(200)
})
