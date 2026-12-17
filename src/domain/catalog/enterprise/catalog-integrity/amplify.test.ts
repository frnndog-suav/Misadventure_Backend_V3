import { describe, expect, it } from 'vitest'

import { checkCatalogIntegrity } from '@/domain/catalog/enterprise/catalog-integrity'
import type {
  TAbilityAmplify,
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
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

const amplify = (override: Partial<TAbilityAmplify> = {}): TAbilityAmplify => ({
  unitCost: [
    {
      kind: 'discardFromHand',
      requirements: [{ attribute: 'strength', count: 1 }],
      excludeAttributes: [],
      constraint: 'none',
      random: false,
    },
  ],
  maxUnits: 3,
  powerPerUnit: 4,
  effectsPerUnit: [],
  text: 'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
  ...override,
})

const ability = (
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility => ({
  id: 'cleave',
  name: 'Golpe',
  text: 'Golpeia.',
  form: 'targeted',
  element: null,
  cost: [{ kind: 'spendVigor', amount: 2 }],
  power: 5,
  effects: [],
  cooldown: 0,
  timing: 'combat',
  classRestriction: [],
  usesPerTurn: 1,
  target: 'opponent',
  duration: null,
  channel: null,
  amplify: amplify(),
  ...override,
})

const weapon = (override: Partial<TExecutableAbility> = {}) =>
  makeEquipmentCard({ abilities: [ability(override)] })
const withAmplify = (override: Partial<TAbilityAmplify>) =>
  weapon({ amplify: amplify(override) })

describe('REQ-250: Amplificar no conteúdo (D-203)', () => {
  it('REQ-250: equipamento com Amplificar válido é aceito', () => {
    expect(problems(weapon())).toEqual([])
  })

  it('REQ-250: sem o campo (null ou ausente) a habilidade continua válida', () => {
    expect(problems(weapon({ amplify: null }))).toEqual([])
    const { amplify: _omitted, ...legacy } = ability()
    void _omitted
    expect(problems(makeEquipmentCard({ abilities: [legacy] }))).toEqual([])
  })

  it('REQ-250: montaria com Amplificar é aceita', () => {
    const card = makeMountCard({ abilities: [ability()] })
    expect(problems(card)).toEqual([])
  })

  it('REQ-250: discardFromHand aleatório, donateLife e payGold fixos são aceitos', () => {
    const random = amplify().unitCost[0]
    if (random.kind !== 'discardFromHand') throw new Error('fixture')
    expect(
      problems(
        withAmplify({
          unitCost: [
            { ...random, random: true },
            { kind: 'donateLife', amount: 2 },
            { kind: 'payGold', amount: 10 },
          ],
        })
      )
    ).toEqual([])
  })

  it('REQ-250: só efeitos por unidade (powerPerUnit 0, power null) é aceito', () => {
    const card = weapon({
      power: null,
      amplify: amplify({
        powerPerUnit: 0,
        effectsPerUnit: [makeEffect({ trigger: null, cost: [] })],
      }),
    })
    expect(problems(card)).toEqual([])
  })

  it('REQ-250: Amplificar em inimigo é recusado em enemies[0].abilities[0].amplify', () => {
    const card = makeCombatEventCard({
      enemies: [makeEnemy({ abilities: [ability()] })],
    })
    expect(problems(card)).toEqual([
      ['enemies[0].abilities[0].amplify', 'amplifyNotAllowed'],
    ])
  })

  it('REQ-250: Amplificar em Passiva é recusado', () => {
    expect(problems(weapon({ form: 'passive', cost: [] }))).toEqual([
      ['abilities[0].amplify', 'amplifyNotAllowed'],
    ])
  })

  it('REQ-250: unitCost vazio é recusado', () => {
    expect(problems(withAmplify({ unitCost: [] }))).toEqual([
      ['abilities[0].amplify.unitCost', 'empty'],
    ])
  })

  it('REQ-250: unitCost com mais de 3 itens é recusado', () => {
    const item = { kind: 'payGold', amount: 1 } as const
    expect(
      problems(withAmplify({ unitCost: [item, item, item, item] }))
    ).toEqual([['abilities[0].amplify.unitCost', 'outOfRange']])
  })

  it('REQ-250: custo de unidade com kind fora da lista é recusado no item', () => {
    expect(
      problems(withAmplify({ unitCost: [{ kind: 'spendVigor', amount: 1 }] }))
    ).toEqual([
      ['abilities[0].amplify.unitCost[0].kind', 'amplifyCostKindInvalid'],
    ])
  })

  it.each([
    ['0', 0],
    ['negativo', -1],
    ['fracionário', 1.5],
    ['fórmula', { base: 'maxHealth', multiplier: 1, minimum: 1 }],
  ])(
    'REQ-250: amount %s em donateLife é recusado',
    (_name: string, amount: unknown) => {
      const card = withAmplify({
        unitCost: [
          {
            kind: 'donateLife',
            amount,
          } as unknown as TAbilityAmplify['unitCost'][number],
        ],
      })
      expect(problems(card)).toEqual([
        ['abilities[0].amplify.unitCost[0].amount', 'outOfRange'],
      ])
    }
  )

  it('REQ-250: amount 0 em payGold é recusado', () => {
    expect(
      problems(withAmplify({ unitCost: [{ kind: 'payGold', amount: 0 }] }))
    ).toEqual([['abilities[0].amplify.unitCost[0].amount', 'outOfRange']])
  })

  it.each([0, 6, 2.5])('REQ-250: maxUnits %s é recusado', (maxUnits) => {
    expect(problems(withAmplify({ maxUnits }))).toEqual([
      ['abilities[0].amplify.maxUnits', 'outOfRange'],
    ])
  })

  it.each([1, 5])('REQ-250: maxUnits %s é aceito', (maxUnits) => {
    expect(problems(withAmplify({ maxUnits }))).toEqual([])
  })

  it('REQ-250: powerPerUnit 0 sem efeitos por unidade é recusado', () => {
    expect(problems(withAmplify({ powerPerUnit: 0 }))).toEqual([
      ['abilities[0].amplify.powerPerUnit', 'amplifyGainRequired'],
    ])
  })

  it('REQ-250: powerPerUnit negativo é recusado', () => {
    expect(problems(withAmplify({ powerPerUnit: -1 }))).toEqual([
      ['abilities[0].amplify.powerPerUnit', 'outOfRange'],
    ])
  })

  it('REQ-250: powerPerUnit > 0 com power null é recusado', () => {
    expect(problems(weapon({ power: null }))).toEqual([
      ['abilities[0].amplify.powerPerUnit', 'amplifyPowerRequired'],
    ])
  })

  it('REQ-250: text vazio é recusado', () => {
    expect(problems(withAmplify({ text: '  ' }))).toEqual([
      ['abilities[0].amplify.text', 'empty'],
    ])
  })

  it('REQ-250: efeito por unidade com trigger é recusado em effectsPerUnit[0].trigger', () => {
    const effect = makeEffect({
      trigger: { kind: 'onEnemyDefeated', count: 1, distinct: false },
      cost: [],
    })
    expect(problems(withAmplify({ effectsPerUnit: [effect] }))).toEqual([
      [
        'abilities[0].amplify.effectsPerUnit[0].trigger',
        'amplifyEffectInvalid',
      ],
    ])
  })

  it('REQ-250: efeito por unidade com custo é recusado em effectsPerUnit[0].cost', () => {
    const effect = makeEffect({
      trigger: null,
      cost: [{ kind: 'payGold', amount: 1 }],
    })
    expect(problems(withAmplify({ effectsPerUnit: [effect] }))).toEqual([
      ['abilities[0].amplify.effectsPerUnit[0].cost', 'amplifyEffectInvalid'],
    ])
  })
})
