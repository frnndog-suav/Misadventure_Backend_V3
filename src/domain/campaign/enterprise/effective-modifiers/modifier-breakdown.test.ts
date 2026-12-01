import { describe, expect, it } from 'vitest'

import {
  makeEquipmentCard,
  makeMountCard,
} from '../../../../../test/factories/make-card'
import {
  MODIFIERS,
  type TExecutableAbility,
  type TModifier,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TEffect } from '@/domain/catalog/enterprise/value-objects/effect'

import type { TPlayerStatus } from '../player-status'
import {
  effectiveModifiers,
  modifierBreakdown,
  type TEffectiveModifiersInput,
  type TModifierComponent,
} from '.'

const BASE: Record<TModifier, number> = {
  attack: 6,
  defense: 5,
  accuracy: 50,
  evasion: 20,
  celerity: 10,
  piercing: 0,
  reflection: 0,
}

const percentPassive = (modifier: TModifier, percent: number): TEffect => ({
  text: `+${percent}%`,
  trigger: null,
  cost: [],
  activation: [{ kind: 'modifierPercent', changes: [{ modifier, percent }] }],
  duration: { kind: 'whileSourceActive' },
  mark: 'buff',
})

const flatPassive = (modifier: TModifier, amount: number): TEffect => ({
  text: `+${amount}`,
  trigger: null,
  cost: [],
  activation: [{ kind: 'modifierFlat', changes: [{ modifier, amount }] }],
  duration: { kind: 'whileSourceActive' },
  mark: 'buff',
})

const status = (
  sourceCardId: string,
  modifier: TModifier,
  amount: number
): TPlayerStatus => ({
  statusId: `${sourceCardId}-status`,
  sourceCardId,
  effectIndex: 0,
  text: `+${amount}`,
  mark: 'buff',
  activation: [{ kind: 'modifierFlat', changes: [{ modifier, amount }] }],
  duration: { kind: 'infinite' },
  remaining: null,
})

/** README 7.4: somas, depois produtos, piso 0 e arredondamento só no fim. */
function apply(components: readonly TModifierComponent[]) {
  let sum = 0
  let factor = 1
  for (const { operation, amount } of components) {
    if (operation === 'add') sum += amount
    else factor *= amount
  }
  return Math.floor(Math.max(0, Math.round(sum * factor * 1e6) / 1e6))
}

function expectMatches(input: TEffectiveModifiersInput, hasClass = true) {
  const breakdown = modifierBreakdown({
    ...input,
    hasPlayerClass: hasClass,
  })
  const values = effectiveModifiers(input)
  for (const modifier of MODIFIERS) {
    expect(breakdown[modifier].length).toBeGreaterThan(0)
    expect(apply(breakdown[modifier])).toBe(values[modifier])
  }
  return breakdown
}

describe('modifierBreakdown (REQ-204, REQ-205)', () => {
  it('REQ-204: Guerreiro sem equipamento → base e Pico; base 0 também aparece', () => {
    const breakdown = expectMatches({
      modifiers: BASE,
      peak: 10,
      equipment: [],
    })
    expect(breakdown.attack).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 6 },
      { label: 'Pico', operation: 'multiply', amount: 1.1 },
    ])
    expect(breakdown.piercing).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 0 },
      { label: 'Pico', operation: 'multiply', amount: 1.1 },
    ])
  })

  it('REQ-204 (D-166 b): sem classe a base é "Valor padrão"; Pico 0 é omitido', () => {
    const breakdown = expectMatches(
      { modifiers: BASE, peak: 0, equipment: [] },
      false
    )
    expect(breakdown.attack).toEqual([
      { label: 'Valor padrão', operation: 'add', amount: 6 },
    ])
  })

  it('REQ-204: arma em uso vira parcela com o nome da carta', () => {
    const blade = makeEquipmentCard({
      modifiers: [{ modifier: 'attack', value: 3 }],
    })
    const breakdown = expectMatches({
      modifiers: BASE,
      peak: 10,
      equipment: [blade],
    })
    expect(breakdown.attack).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 6 },
      { label: 'Lâmina do Crepúsculo', operation: 'add', amount: 3 },
      { label: 'Pico', operation: 'multiply', amount: 1.1 },
    ])
    expect(breakdown.defense).toHaveLength(2)
  })

  it('REQ-204: Armadura do Guardião → +10, Pico ×1,1 e Percentuais ×1,2 (Defesa 19)', () => {
    const armor = makeEquipmentCard({
      id: 'fixture.guardian-armor',
      name: 'Armadura do Guardião',
      slot: 'torso',
      modifiers: [{ modifier: 'defense', value: 10 }],
      effects: [percentPassive('defense', 20)],
    })
    const input = { modifiers: BASE, peak: 10, equipment: [armor] }
    const breakdown = expectMatches(input)
    expect(breakdown.defense).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 5 },
      { label: 'Armadura do Guardião', operation: 'add', amount: 10 },
      { label: 'Pico', operation: 'multiply', amount: 1.1 },
      { label: 'Percentuais', operation: 'multiply', amount: 1.2 },
    ])
    expect(effectiveModifiers(input).defense).toBe(19)
  })

  it('REQ-204: equipamentos na ordem de EquipmentSlot; passivo fixo soma na parcela da carta; sem Pico suficiente não entra', () => {
    const armor = makeEquipmentCard({
      id: 'a',
      name: 'Cota',
      slot: 'torso',
      modifiers: [{ modifier: 'defense', value: 2 }],
      effects: [flatPassive('defense', 1)],
    })
    const shield = makeEquipmentCard({
      id: 's',
      name: 'Escudo',
      slot: 'shield',
      modifiers: [{ modifier: 'defense', value: 4 }],
    })
    const helmet = makeEquipmentCard({
      id: 'h',
      name: 'Elmo pesado',
      slot: 'head',
      modifiers: [{ modifier: 'defense', value: 9 }],
      peakRequirement: 50,
    })
    const breakdown = expectMatches({
      modifiers: BASE,
      peak: 10,
      equipment: [shield, helmet, armor],
    })
    expect(breakdown.defense.map(({ label }) => label)).toEqual([
      'Base da classe',
      'Cota',
      'Escudo',
      'Pico',
    ])
    expect(breakdown.defense[1]).toEqual({
      label: 'Cota',
      operation: 'add',
      amount: 3,
    })
  })

  it('REQ-204: refino com decimais vem com até 2 casas (7 em +3 = 8,05)', () => {
    const blade = makeEquipmentCard({
      modifiers: [{ modifier: 'attack', value: 7 }],
      refinement: { maxLevel: 10, materials: [] },
    })
    const input: TEffectiveModifiersInput = {
      modifiers: { ...BASE, attack: 3 },
      peak: 20,
      equipment: [blade],
      equipmentStates: {
        weapon: { refinement: 3, enchantments: [], repairMarks: 0 },
      },
      refineBonusPercent: 5,
    }
    const breakdown = expectMatches(input)
    expect(breakdown.attack[1]).toEqual({
      label: 'Lâmina do Crepúsculo',
      operation: 'add',
      amount: 8.05,
    })
    expect(effectiveModifiers(input).attack).toBe(13)
  })

  it('REQ-204: montaria (passivo fixo) vem depois dos equipamentos', () => {
    const blade = makeEquipmentCard({
      modifiers: [{ modifier: 'attack', value: 3 }],
    })
    const pony = makeMountCard({
      name: 'Pônei de Guerra',
      effects: [flatPassive('attack', 4)],
    })
    const breakdown = expectMatches({
      modifiers: BASE,
      peak: 0,
      equipment: [blade],
      mountCard: pony,
    })
    expect(breakdown.attack.map(({ label }) => label)).toEqual([
      'Base da classe',
      'Lâmina do Crepúsculo',
      'Pônei de Guerra',
    ])
  })

  it('REQ-204: habilidade passiva que funciona vira parcela com o nome dela', () => {
    const ability: TExecutableAbility = {
      id: 'stance',
      name: 'Postura Firme',
      text: '+2 de Defesa.',
      form: 'passive',
      element: null,
      cost: [],
      power: null,
      effects: [flatPassive('defense', 2)],
      cooldown: 0,
      timing: 'both',
      classRestriction: [],
      usesPerTurn: 0,
      target: 'self',
      duration: null,
      channel: null,
    }
    const blade = makeEquipmentCard({ modifiers: [], abilities: [ability] })
    const breakdown = expectMatches({
      modifiers: BASE,
      peak: 0,
      equipment: [blade],
      abilityOwner: { playerClasses: [], brokenEquipment: [] },
    })
    expect(breakdown.defense).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 5 },
      { label: 'Postura Firme', operation: 'add', amount: 2 },
    ])
  })

  it('REQ-204: status com bônus fixo usa o nome da carta de origem (ou o id, sem nome) e some ao expirar', () => {
    const names = new Map([['fixture.tonic', 'Tônico de Força']])
    const input = {
      modifiers: BASE,
      peak: 10,
      equipment: [],
      statuses: [
        status('fixture.tonic', 'attack', 3),
        status('fixture.ghost', 'attack', 1),
      ],
    }
    const breakdown = modifierBreakdown({
      ...input,
      hasPlayerClass: true,
      statusSourceName: (id) => names.get(id),
    })
    expect(breakdown.attack).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 6 },
      { label: 'Tônico de Força', operation: 'add', amount: 3 },
      { label: 'fixture.ghost', operation: 'add', amount: 1 },
      { label: 'Pico', operation: 'multiply', amount: 1.1 },
    ])
    expectMatches(input)
    expect(
      modifierBreakdown({ ...input, statuses: [], hasPlayerClass: true }).attack
    ).toHaveLength(2)
  })

  it('REQ-205: em combate, exaustão e projétil entram em Percentuais e o total bate', () => {
    const breakdown = expectMatches({
      modifiers: BASE,
      peak: 10,
      equipment: [],
      combat: {
        exhaustionPenaltyPercent: 50,
        projectileAccuracyBonusPercent: 20,
      },
    })
    expect(breakdown.accuracy.at(-1)).toEqual({
      label: 'Percentuais',
      operation: 'multiply',
      amount: 0.7,
    })
    expect(breakdown.attack.at(-1)).toEqual({
      label: 'Percentuais',
      operation: 'multiply',
      amount: 0.5,
    })
  })

  it('REQ-205: percentuais abaixo de −100 dão fator 0 e piso 0; valores negativos batem', () => {
    expectMatches({
      modifiers: { ...BASE, attack: -4 },
      peak: 33,
      equipment: [],
      statuses: [
        {
          ...status('x', 'defense', 0),
          activation: [
            {
              kind: 'modifierPercent',
              changes: [{ modifier: 'defense', percent: -150 }],
            },
          ],
        },
      ],
    })
  })

  it('REQ-204: Percentuais que somam 0 (+20% e −20%) são omitidos', () => {
    const armor = makeEquipmentCard({
      slot: 'torso',
      modifiers: [],
      effects: [percentPassive('defense', 20)],
    })
    const breakdown = expectMatches({
      modifiers: BASE,
      peak: 0,
      equipment: [armor],
      statuses: [
        {
          ...status('x', 'defense', 0),
          activation: [
            {
              kind: 'modifierPercent',
              changes: [{ modifier: 'defense', percent: -20 }],
            },
          ],
        },
      ],
    })
    expect(breakdown.defense).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 5 },
    ])
  })

  it('REQ-102: o Poder do golpe soma no Ataque (6 + 4, Pico 10 → 11), mas não entra na composição', () => {
    const input = {
      modifiers: BASE,
      peak: 10,
      equipment: [],
      combat: { power: 4, exhaustionPenaltyPercent: 0 },
    }
    expect(effectiveModifiers(input).attack).toBe(11)
    expect(
      modifierBreakdown({ ...input, hasPlayerClass: true }).attack
    ).toEqual([
      { label: 'Base da classe', operation: 'add', amount: 6 },
      { label: 'Pico', operation: 'multiply', amount: 1.1 },
    ])
  })
})
