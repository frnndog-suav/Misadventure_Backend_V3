import { describe, expect, it } from 'vitest'

import { expandEnemyBlocks, inputEnemyPaths } from '.'

const a = { name: 'A', health: 6 }
const b = { name: 'B', health: 0 }

describe('Um inimigo por bloco (REQ-296)', () => {
  it('REQ-296: count N vira N blocos iguais, na posição do original; ausente = 1', () => {
    const card = {
      type: 'combatEvent',
      enemies: [b, { ...a, count: 3 }, b, { ...a, count: 1 }],
    }
    expect(expandEnemyBlocks(card)).toEqual({
      type: 'combatEvent',
      enemies: [b, a, a, a, b, a],
    })
    expect(card.enemies).toHaveLength(4)
  })

  it('REQ-296: vale para etapa de missão e chefe final, sem tocar outros count', () => {
    const requirement = [{ cardId: 'x', count: 3 }]
    expect(
      expandEnemyBlocks({
        stages: [
          { type: 'interaction' },
          { type: 'combatEvent', combat: { enemies: [{ ...a, count: 2 }] } },
        ],
        completion: {
          requirement,
          finalBoss: { title: 'Chefe', enemies: [{ ...b, count: 2 }] },
        },
      })
    ).toEqual({
      stages: [
        { type: 'interaction' },
        { type: 'combatEvent', combat: { enemies: [a, a] } },
      ],
      completion: {
        requirement,
        finalBoss: { title: 'Chefe', enemies: [b, b] },
      },
    })
    expect(expandEnemyBlocks({ completion: { finalBoss: null } })).toEqual({
      completion: { finalBoss: null },
    })
  })

  it.each([
    ['enemies.3.health', 'enemies.1.health', (list: object) => list],
    ['enemies[3].health', 'enemies[1].health', (list: object) => list],
    [
      'stages.1.combat.enemies.3.health',
      'stages.1.combat.enemies.1.health',
      (list: object) => ({ stages: [{}, { combat: list }] }),
    ],
    [
      'completion.finalBoss.enemies[3].health',
      'completion.finalBoss.enemies[1].health',
      (list: object) => ({ completion: { finalBoss: list } }),
    ],
  ])('REQ-296: %s volta a %s', (path, expected, wrap) => {
    const input = wrap({ enemies: [{ ...a, count: 3 }, b] })
    expect(inputEnemyPaths(() => input, [{ path }], 'path')).toEqual([
      { path: expected },
    ])
  })

  it('REQ-296: as cópias não repetem o problema; os outros caminhos ficam', () => {
    const issues = [
      { path: 'title' },
      { path: 'enemies' },
      ...[0, 1, 2].map((index) => ({ path: `enemies.${index}.health` })),
      { path: 'enemies.0.vigor' },
    ]
    expect(
      inputEnemyPaths(
        () => ({ enemies: [{ ...b, count: 3 }] }),
        issues,
        'path'
      ).map(({ path }) => path)
    ).toEqual(['title', 'enemies', 'enemies.0.health', 'enemies.0.vigor'])
  })
})
