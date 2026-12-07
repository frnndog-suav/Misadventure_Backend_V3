import { describe, expect, it } from 'vitest'

import {
  checkCatalogIntegrity,
  combatExecutionFields,
} from '@/domain/catalog/enterprise/catalog-integrity'
import type {
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TDuration,
  TEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'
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

const whileSource: TDuration = { kind: 'whileSourceActive' }

const effect = (duration: TDuration): TEffect =>
  makeEffect({
    text: '+2 de Ataque.',
    cost: [],
    activation: [
      { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
    ],
    duration,
    mark: 'buff',
  })

const ability = (
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility => ({
  id: 'stance',
  name: 'Postura',
  text: '+2 de Ataque.',
  form: 'targeted',
  element: null,
  cost: [],
  power: null,
  effects: [effect({ kind: 'infinite' })],
  cooldown: 0,
  timing: 'both',
  classRestriction: [],
  usesPerTurn: 0,
  target: 'self',
  duration: null,
  channel: null,
  ...override,
})

describe('REQ-226: whileSourceActive fora das habilidades (D-182)', () => {
  it('REQ-226: habilidade válida de arma, sem whileSourceActive, não gera problema', () => {
    expect(problems(makeEquipmentCard({ abilities: [ability()] }))).toEqual([])
  })

  it('REQ-226: efeito de habilidade de arma com whileSourceActive é recusado com o caminho da duração', () => {
    const card = makeEquipmentCard({
      abilities: [ability({ effects: [effect(whileSource)] })],
    })
    expect(problems(card)).toEqual([
      ['abilities[0].effects[0].duration', 'unknownEffectKind'],
    ])
  })

  it('REQ-226: duração de habilidade Contínua com whileSourceActive é recusada com o caminho da habilidade', () => {
    const card = makeEquipmentCard({
      abilities: [ability({ form: 'continuous', duration: whileSource })],
    })
    expect(problems(card)).toEqual([
      ['abilities[0].duration', 'unknownEffectKind'],
    ])
  })

  it('REQ-226: duração de habilidade Contínua de inimigo também é recusada', () => {
    const card = makeCombatEventCard({
      enemies: [
        makeEnemy({
          abilities: [ability({ form: 'continuous', duration: whileSource })],
        }),
      ],
    })
    expect(problems(card)).toContainEqual([
      'enemies[0].abilities[0].duration',
      'unknownEffectKind',
    ])
    expect(combatExecutionFields(card)).toContain(
      'enemies.0.abilities.0.duration'
    )
  })

  it('REQ-226: habilidade de montaria também é recusada', () => {
    const card = makeMountCard({
      abilities: [ability({ effects: [effect(whileSource)] })],
    })
    expect(problems(card)).toContainEqual([
      'abilities[0].effects[0].duration',
      'unknownEffectKind',
    ])
  })

  it('REQ-226: habilidade de inimigo é recusada com o caminho enemies.N.abilities.N', () => {
    const card = makeCombatEventCard({
      enemies: [
        makeEnemy({ abilities: [ability({ effects: [effect(whileSource)] })] }),
      ],
    })
    expect(problems(card)).toContainEqual([
      'enemies[0].abilities[0].effects[0].duration',
      'unknownEffectKind',
    ])
    expect(combatExecutionFields(card)).toContain(
      'enemies.0.abilities.0.effects.0.duration'
    )
  })

  it('REQ-226: passivo da carta (effects[] fora de abilities) com whileSourceActive continua aceito', () => {
    const card = makeEquipmentCard({
      effects: [
        makeEffect({
          text: '+20% de Defesa.',
          cost: [],
          activation: [
            {
              kind: 'modifierPercent',
              changes: [{ modifier: 'defense', percent: 20 }],
            },
          ],
          duration: whileSource,
          mark: 'buff',
        }),
      ],
    })
    expect(problems(card)).toEqual([])
  })

  it('REQ-226: whileAbilityActive não muda', () => {
    const card = makeEquipmentCard({
      abilities: [
        ability({
          effects: [
            effect({
              kind: 'whileAbilityActive',
              cardId: 'fixture.blade-of-dusk',
            }),
          ],
        }),
      ],
    })
    expect(problems(card).filter(([, r]) => r === 'unknownEffectKind')).toEqual(
      []
    )
  })
})
