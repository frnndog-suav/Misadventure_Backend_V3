import { describe, expect, it } from 'vitest'

import {
  makeClassDefinition,
  makeEffect,
} from '../../../../../test/factories/make-card'
import { makeLibraryAbility } from '../../../../../test/factories/make-library-ability'
import {
  libraryAbilityIssues,
  satisfiesEquipmentRestriction,
  type TEquipmentDescription,
} from '.'

describe('REQ-315: habilidade que revela', () => {
  const effect = makeEffect({
    cost: [],
    activation: [{ kind: 'revealEnemyInfo', info: ['vigor'], target: 'enemy' }],
  })
  const amplify = {
    unitCost: [{ kind: 'payGold' as const, amount: 1 }],
    maxUnits: 2,
    powerPerUnit: 1,
    effectsPerUnit: [effect],
    text: 'Revele.',
  }
  it.each(['enemy', 'both'] as const)('recusa holder %s', (holder) => {
    expect(
      libraryAbilityIssues(
        makeLibraryAbility({ holder, effects: [effect] }),
        []
      )
    ).toContainEqual({ path: 'holder', reason: 'invalidAbility' })
  })
  it.each(['opponent', 'allOpponents'] as const)(
    'aceita gatilho e Amplificar em %s',
    (target) => {
      expect(
        libraryAbilityIssues(
          makeLibraryAbility({
            target,
            effects: [{ ...effect, trigger: { kind: 'onCombatFleeAttempt' } }],
            amplify,
          }),
          []
        )
      ).toEqual([])
    }
  )
  it.each(['self', 'ally'] as const)('aceita todos em %s', (target) => {
    const all = makeEffect({
      cost: [],
      activation: [
        { kind: 'revealEnemyInfo', info: ['abilities'], target: 'allEnemies' },
      ],
    })
    expect(
      libraryAbilityIssues(
        makeLibraryAbility({
          target,
          effects: [all],
          amplify: { ...amplify, effectsPerUnit: [all] },
        }),
        []
      )
    ).toEqual([])
  })
  it.each(['self', 'ally'] as const)('recusa escolha em %s', (target) => {
    expect(
      libraryAbilityIssues(makeLibraryAbility({ target, amplify }), [])
    ).toContainEqual({
      path: 'amplify.effectsPerUnit.0.activation.0.target',
      reason: 'revealNeedsEnemy',
    })
  })
})

describe('REQ-337: habilidade que impede o Reforço', () => {
  const forbid = { kind: 'forbidAttackBoost' } as const
  const effect = makeEffect({
    trigger: null,
    cost: [],
    activation: [forbid],
    duration: { kind: 'infinite' },
    mark: 'buff',
  })
  const presence = makeLibraryAbility({
    holder: 'enemy',
    form: 'passive',
    target: 'self',
    power: null,
    cost: [],
    effects: [effect],
  })

  it('aceita a forma do contrato', () => {
    expect(libraryAbilityIssues(presence, [])).toEqual([])
  })

  it.each([
    [{ holder: 'player' }, 'holder'],
    [{ holder: 'both' }, 'holder'],
    [{ form: 'targeted' }, 'form'],
    [{ target: 'opponent' }, 'target'],
  ] as const)('recusa a habilidade com %o', (override, path) => {
    expect(
      libraryAbilityIssues(makeLibraryAbility({ ...presence, ...override }), [])
    ).toEqual([{ path, reason: 'invalidAbility' }])
  })

  it.each([
    [{ trigger: { kind: 'onCombatFleeAttempt' } }, 'trigger'],
    [{ cost: [{ kind: 'spendVigor', amount: 1 }] }, 'cost'],
    [{ activation: [forbid, { kind: 'heal', amount: 1 }] }, 'activation.1'],
    [{ duration: { kind: 'forCombatCycles', cycles: 1 } }, 'duration'],
    [{ mark: 'debuff' }, 'mark'],
  ] as const)('recusa o efeito com %o', (override, path) => {
    expect(
      libraryAbilityIssues(
        makeLibraryAbility({
          ...presence,
          effects: [{ ...effect, ...override }],
        }),
        []
      )
    ).toEqual([{ path: `effects.0.${path}`, reason: 'invalidAbility' }])
  })

  it('recusa no Amplificar', () => {
    expect(
      libraryAbilityIssues(
        makeLibraryAbility({
          amplify: {
            unitCost: [{ kind: 'payGold', amount: 1 }],
            maxUnits: 1,
            powerPerUnit: 1,
            effectsPerUnit: [effect],
            text: 'Impeça.',
          },
        }),
        []
      )
    ).toEqual([
      {
        path: 'amplify.effectsPerUnit.0.activation.0',
        reason: 'unknownEffectKind',
      },
    ])
  })
})

const knight = {
  id: 'knight',
  name: 'Cavaleiro',
  additionalAttributes: [],
  reinforcedAttributes: [],
  effects: [],
}
const classes = [makeClassDefinition({ specializations: [knight] })]
const none = {
  slots: [],
  tags: [],
  classes: [],
  specializations: [],
  rarities: [],
}

describe('libraryAbilityIssues (REQ-259)', () => {
  it('REQ-259: habilidade válida de jogador não tem problemas', () => {
    expect(libraryAbilityIssues(makeLibraryAbility(), classes)).toEqual([])
  })

  it('REQ-259: holder enemy com classRestriction e specializationRestriction → um problema por campo', () => {
    const issues = libraryAbilityIssues(
      makeLibraryAbility({
        holder: 'enemy',
        classRestriction: ['warrior'],
        specializationRestriction: [
          { classId: 'warrior', specializationId: 'knight' },
        ],
      }),
      classes
    )

    expect(issues).toEqual([
      { path: 'classRestriction', reason: 'enemyAbilityRestricted' },
      { path: 'specializationRestriction', reason: 'enemyAbilityRestricted' },
    ])
  })

  it.each([
    [{ holder: 'enemy' }, true],
    [{ holder: 'both' }, false],
    [{ holder: 'player' }, false],
    [{ holder: 'enemy', form: 'passive', target: 'self', power: null }, false],
    [
      {
        holder: 'enemy',
        form: 'channeled',
        channel: { chargesRequired: 2, releaseForm: 'targeted' },
      },
      false,
    ],
  ] as const)(
    'REQ-292: telegraphed em %j → aceita: %s',
    (override, accepted) => {
      const ability = makeLibraryAbility(override)
      expect(libraryAbilityIssues(ability, classes)).toEqual([])
      expect(
        libraryAbilityIssues({ ...ability, telegraphed: true }, classes)
      ).toEqual(
        accepted ? [] : [{ path: 'telegraphed', reason: 'telegraphNotAllowed' }]
      )
    }
  )

  it('REQ-259: holder enemy com amplify → amplifyNotAllowed em amplify; holder both não', () => {
    const amplify = {
      unitCost: [{ kind: 'payGold' as const, amount: 1 }],
      maxUnits: 2,
      powerPerUnit: 1,
      effectsPerUnit: [],
      text: 'Mais fogo.',
    }

    expect(
      libraryAbilityIssues(
        makeLibraryAbility({ holder: 'enemy', amplify }),
        classes
      )
    ).toEqual([{ path: 'amplify', reason: 'amplifyNotAllowed' }])
    expect(
      libraryAbilityIssues(
        makeLibraryAbility({ holder: 'both', amplify }),
        classes
      )
    ).toEqual([])
  })

  it('REQ-259: regras da FEAT-13 valem (Contínua sem duração) com o caminho a partir da raiz', () => {
    const issues = libraryAbilityIssues(
      makeLibraryAbility({ form: 'continuous', duration: null }),
      classes
    )

    expect(issues).toEqual([{ path: 'duration', reason: 'invalidAbility' }])
  })

  it('REQ-259: especialização inexistente na classe → unknownSpecialization nos dois lugares', () => {
    const issues = libraryAbilityIssues(
      makeLibraryAbility({
        specializationRestriction: [
          { classId: 'warrior', specializationId: 'knight' },
          { classId: 'warrior', specializationId: 'ghost' },
        ],
        equipmentRestriction: {
          ...none,
          specializations: [{ classId: 'rogue', specializationId: 'knight' }],
        },
      }),
      classes
    )

    expect(issues).toEqual([
      { path: 'specializationRestriction.1', reason: 'unknownSpecialization' },
      {
        path: 'equipmentRestriction.specializations.0',
        reason: 'unknownSpecialization',
      },
    ])
  })
})

const sword: TEquipmentDescription = {
  slot: 'weapon',
  tags: ['espada'],
  rarity: 'rare',
  classes: [],
  specializations: [],
}

describe('satisfiesEquipmentRestriction (REQ-260, README 17.3)', () => {
  it('REQ-260: restrição vazia não restringe', () => {
    expect(satisfiesEquipmentRestriction(none, sword)).toBe(true)
  })

  it('REQ-260: "ou" dentro do critério e etiqueta sem diferenciar maiúsculas e acentos', () => {
    const restriction = {
      ...none,
      slots: ['weapon', 'shield'] as const,
      tags: ['Espada', 'Adaga'],
    }

    expect(satisfiesEquipmentRestriction(restriction, sword)).toBe(true)
    expect(
      satisfiesEquipmentRestriction(restriction, { ...sword, tags: ['arco'] })
    ).toBe(false)
  })

  it('REQ-260: "E" entre critérios preenchidos; equipamento sem o dado não cumpre', () => {
    const restriction = {
      ...none,
      slots: ['weapon' as const],
      rarities: ['epic' as const],
    }

    expect(satisfiesEquipmentRestriction(restriction, sword)).toBe(false)
    expect(
      satisfiesEquipmentRestriction(
        { ...none, slots: ['weapon'] },
        { ...sword, slot: null }
      )
    ).toBe(false)
  })

  it('REQ-260: critério de classe casa por classe ou por especialização listada', () => {
    const restriction = {
      ...none,
      classes: ['mage' as const],
      specializations: [
        { classId: 'warrior' as const, specializationId: 'knight' },
      ],
    }

    expect(
      satisfiesEquipmentRestriction(restriction, {
        ...sword,
        classes: ['mage'],
      })
    ).toBe(true)
    expect(
      satisfiesEquipmentRestriction(restriction, {
        ...sword,
        specializations: [{ classId: 'warrior', specializationId: 'knight' }],
      })
    ).toBe(true)
    expect(satisfiesEquipmentRestriction(restriction, sword)).toBe(false)
  })
})
