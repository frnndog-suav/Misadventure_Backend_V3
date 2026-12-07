import { describe, expect, it } from 'vitest'

import { checkCatalogIntegrity } from '@/domain/catalog/enterprise/catalog-integrity'
import type {
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TDuration } from '@/domain/catalog/enterprise/value-objects/effect'
import {
  makeCollection,
  makeCombatEventCard,
  makeEffect,
  makeEnemy,
  makeEquipmentCard,
  makeMountCard,
} from '../../../../../test/factories/make-card'

function problems(card: TCard): [string, string][] {
  return checkCatalogIntegrity({
    collections: [makeCollection()],
    cards: [card],
  }).map((issue) => [issue.field, issue.reason])
}

const ability = (
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility => ({
  id: 'stance',
  name: 'Postura',
  text: '+2 de Ataque.',
  form: 'continuous',
  element: null,
  cost: [],
  power: null,
  effects: [
    makeEffect({
      text: '+2 de Ataque.',
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
      ],
      duration: { kind: 'infinite' },
      mark: 'buff',
    }),
  ],
  cooldown: 0,
  timing: 'both',
  classRestriction: [],
  usesPerTurn: 0,
  target: 'self',
  duration: { kind: 'forOwnCombatTurns', turns: 2 },
  channel: null,
  ...override,
})

const weapon = (override: Partial<TExecutableAbility> = {}) =>
  makeEquipmentCard({ abilities: [ability(override)] })

describe('REQ-227: duração da habilidade Contínua (D-183)', () => {
  it.each<TDuration>([
    { kind: 'forOwnCombatTurns', turns: 2 },
    { kind: 'forCombatCycles', cycles: 2 },
  ])('REQ-227: Contínua de arma com $kind é aceita', (duration) => {
    expect(problems(weapon({ duration }))).toEqual([])
  })

  it.each<TDuration>([
    { kind: 'immediate' },
    { kind: 'untilEndOfRound' },
    { kind: 'infinite' },
    { kind: 'untilOwnCombatTurnEnd' },
    { kind: 'whileSourceActive' },
  ])(
    'REQ-227: Contínua de arma com $kind é recusada em abilities[0].duration',
    (duration) => {
      expect(problems(weapon({ duration }))).toEqual([
        ['abilities[0].duration', 'unknownEffectKind'],
      ])
    }
  )

  it('REQ-227: Contínua de montaria com immediate é recusada', () => {
    const card = makeMountCard({
      abilities: [ability({ duration: { kind: 'immediate' } })],
    })
    expect(problems(card)).toEqual([
      ['abilities[0].duration', 'unknownEffectKind'],
    ])
  })

  it('REQ-227: Contínua de inimigo com immediate é recusada em enemies[0].abilities[0].duration', () => {
    const card = makeCombatEventCard({
      enemies: [
        makeEnemy({
          abilities: [ability({ duration: { kind: 'immediate' } })],
        }),
      ],
    })
    expect(problems(card)).toContainEqual([
      'enemies[0].abilities[0].duration',
      'unknownEffectKind',
    ])
  })

  it('REQ-227: Contínua com duration null continua recusada como incompatível', () => {
    expect(problems(weapon({ duration: null }))).toEqual([
      ['abilities[0].duration', 'invalidAbility'],
    ])
  })

  it.each(['targeted', 'area', 'passive'] as const)(
    'REQ-227: habilidade %s com duration não nula é recusada como incompatível',
    (form) => {
      expect(
        problems(
          weapon({ form, duration: { kind: 'forCombatCycles', cycles: 2 } })
        )
      ).toEqual([['abilities[0].duration', 'invalidAbility']])
    }
  )

  it('REQ-227: Direcionada de inimigo com duration não nula é recusada', () => {
    const card = makeCombatEventCard({
      enemies: [
        makeEnemy({
          abilities: [
            ability({
              form: 'targeted',
              duration: { kind: 'forCombatCycles', cycles: 2 },
            }),
          ],
        }),
      ],
    })
    expect(problems(card)).toContainEqual([
      'enemies[0].abilities[0].duration',
      'invalidAbility',
    ])
  })

  it('REQ-227: Direcionada com duration null é aceita', () => {
    expect(problems(weapon({ form: 'targeted', duration: null }))).toEqual([])
  })
})
