import { describe, expect, it } from 'vitest'

import { makeEnemy } from '../../../../../test/factories/make-card'

import { toOneEnemyPerBlock } from './one-enemy-per-block'

const wolf = makeEnemy()
const boar = makeEnemy({ name: 'Javali', health: 9 })
const card = {
  type: 'combatEvent',
  id: 'fixture.howling-wolves',
  enemies: [
    { ...boar, count: 1 },
    { ...wolf, count: 2 },
    { ...boar, count: 1 },
  ],
}
const expanded = { ...card, enemies: [boar, wolf, wolf, boar] }
const combatant = (blockIndex: number, copyIndex: number, health: number) => ({
  id: `fight:enemy:${blockIndex}:${copyIndex}`,
  blockIndex,
  copyIndex,
  health,
  vigor: 4,
  statuses: [{ statusId: 's' }],
})

describe('Save anterior com count e copyIndex (REQ-297)', () => {
  it('REQ-297: cada combatente mantém tudo e aponta o próprio bloco', () => {
    const enemies = [
      combatant(0, 0, 9),
      combatant(1, 0, 3),
      combatant(1, 1, 6),
      combatant(2, 0, 0),
    ]
    const order = ['ana', ...enemies.map(({ id }) => id)]
    expect(toOneEnemyPerBlock({ combat: { card, order, enemies } })).toEqual({
      combat: {
        card: expanded,
        order,
        enemies: enemies.map(({ copyIndex: _copy, ...rest }, blockIndex) => {
          void _copy
          return { ...rest, blockIndex }
        }),
      },
    })
  })

  it('REQ-297: converte as cartas do recrutamento, do desfecho e da entrada pendente', () => {
    expect(
      toOneEnemyPerBlock({
        combatRecruitment: { card },
        combatOutcome: { card },
        pendingTriggeredEffects: { continuation: { card } },
      })
    ).toEqual({
      combatRecruitment: { card: expanded },
      combatOutcome: { card: expanded },
      pendingTriggeredEffects: { continuation: { card: expanded } },
    })
  })

  it('REQ-297: save sem count nem copyIndex fica igual; quantidade acima de 99 ainda abre', () => {
    const current = {
      combat: { card: expanded, enemies: [{ id: 'x', blockIndex: 2 }] },
    }
    expect(toOneEnemyPerBlock(current)).toEqual(current)
    const crowd = toOneEnemyPerBlock({
      ...card,
      enemies: [{ ...wolf, count: 120 }],
    }) as typeof card
    expect(crowd.enemies).toHaveLength(120)
  })
})
