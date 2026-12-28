import { describe, expect, it, vi } from 'vitest'

import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  makeEnemy,
  makeCombatEventCard,
} from '../../../../../test/factories/make-card'
import { makePlayerState } from '../../../../../test/factories/make-party'
import { knockoutRisk } from '../ai-turn/risk'
import { effectiveModifiers } from '../effective-modifiers'
import {
  advanceCombatTurn,
  resolveCombatDamage,
  estimateCombatDamage,
  createCombat,
} from '.'

describe('T-46 — turnos de combate', () => {
  it('REQ-118: mantém a ordem no ciclo e recalcula a Celeridade dos vivos no seguinte', () => {
    const participants = [
      { id: 'player', side: 'player', celerity: 10, health: 10 },
      { id: 'first', side: 'enemy', celerity: 8, health: 10 },
      { id: 'second', side: 'enemy', celerity: 20, health: 10 },
      { id: 'defeated', side: 'enemy', celerity: 30, health: 0 },
    ] as const
    const order = ['first', 'defeated', 'player', 'second']
    expect(
      advanceCombatTurn({ cycle: 1, order, actorId: 'first', participants })
    ).toMatchObject({ cycle: 1, order, actorId: 'player' })
    expect(
      advanceCombatTurn({ cycle: 1, order, actorId: 'second', participants })
    ).toMatchObject({
      cycle: 2,
      order: ['second', 'player', 'first'],
      actorId: 'second',
    })
  })
})

const target = {
  id: 'first',
  health: 10,
  defense: 3,
  evasion: 5,
  reflection: 2,
  element: 'fire',
  resistant: false,
  immune: false,
  shield: false,
} as const

const attack = {
  kind: 'attack',
  form: 'basic',
  attack: 9,
  accuracy: 0,
  piercing: 8,
  element: 'water',
  targets: [target],
  config: GAME_CONFIG_DEFAULTS,
} as const

describe('T-46 — dano de combate', () => {
  it('REQ-120: inclui Poder antes do Pico e soma Exaustão ao fator percentual', () => {
    expect(
      effectiveModifiers({
        modifiers: { ...makePlayerState().modifiers, attack: 10 },
        peak: 20,
        equipment: [],
        combat: {
          power: 5,
          exhaustionPenaltyPercent:
            GAME_CONFIG_DEFAULTS.exhaustionPenaltyPercent,
        },
        statuses: [
          {
            statusId: 'buff-attack',
            sourceCardId: 'fixture.tonic',
            effectIndex: 0,
            text: '+30% de Ataque.',
            mark: 'buff',
            duration: { kind: 'infinite' },
            remaining: null,
            activation: [
              {
                kind: 'modifierPercent',
                changes: [{ modifier: 'attack', percent: 30 }],
              },
            ],
          },
        ],
      }).attack
    ).toBe(21)
  })

  it('REQ-120: Precisão zero erra sem rolar', () => {
    const roll = vi.fn(() => 0)
    expect(resolveCombatDamage({ ...attack, roll })).toEqual([
      { targetId: 'first', hit: false, damage: 0, reflectedDamage: 0 },
    ])
    expect(roll).not.toHaveBeenCalled()
  })

  it('REQ-120: Área dispensa acerto e aplica Perfuração, elemento e Reflexão por alvo', () => {
    const roll = vi.fn(() => 0)
    expect(
      resolveCombatDamage({
        ...attack,
        form: 'area',
        targets: [target, { ...target, id: 'second', reflection: 9 }],
        roll,
      })
    ).toEqual([
      { targetId: 'first', hit: true, damage: 3, reflectedDamage: 2 },
      { targetId: 'second', hit: true, damage: 0, reflectedDamage: 5 },
    ])
    expect(roll).not.toHaveBeenCalled()
  })

  it('REQ-120: usa uma rolagem quando o ataque dirigido testa acerto', () => {
    const roll = vi.fn(() => 0)
    expect(resolveCombatDamage({ ...attack, accuracy: 5, roll })).toEqual([
      { targetId: 'first', hit: true, damage: 9, reflectedDamage: 2 },
    ])
    expect(roll).toHaveBeenCalledTimes(1)
  })

  it('REQ-120: dano de efeito em Área aplica elemento e resistência sem reduzir pela forma', () => {
    const roll = vi.fn(() => 0)
    expect(
      resolveCombatDamage({
        kind: 'effect',
        amount: 9,
        element: 'water',
        targets: [
          { ...target, resistant: true },
          { ...target, id: 'second', immune: true },
        ],
        config: GAME_CONFIG_DEFAULTS,
        roll,
      })
    ).toEqual([
      { targetId: 'first', hit: null, damage: 5, reflectedDamage: 0 },
      { targetId: 'second', hit: null, damage: 0, reflectedDamage: 0 },
    ])
    expect(roll).not.toHaveBeenCalled()
  })
})

describe('REQ-148 — bônus de elemento dos encantamentos (README 16.1)', () => {
  const effect = (
    bonusPercent: number | undefined,
    targetElement: 'fire' | null
  ) =>
    resolveCombatDamage({
      kind: 'effect',
      amount: 20,
      element: 'water',
      targets: [{ ...target, element: targetElement }],
      config: GAME_CONFIG_DEFAULTS,
      roll: () => 0,
      elemental: {
        inverted: false,
        ignoreDisadvantage: false,
        advantagePercent: undefined,
        bonusPercent,
      },
    })[0].damage

  it('REQ-148: o bônus soma à vantagem num fator só (+25% e +10% → ×1,35)', () => {
    expect(effect(undefined, 'fire')).toBe(25)
    expect(effect(10, 'fire')).toBe(27)
  })

  it('REQ-148: sem relação (neutro) o bônus vale sozinho', () => {
    expect(effect(undefined, null)).toBe(20)
    expect(effect(10, null)).toBe(22)
  })
})

it('REQ-278: averages rounded damage and reflection without drawing', () => {
  const input = { ...attack, accuracy: 5 }
  const [mean] = estimateCombatDamage(input)
  const outcomes = [0, 0.5].map(
    (roll) => resolveCombatDamage({ ...input, roll: () => roll })[0]
  )
  for (const key of ['damage', 'reflectedDamage'] as const)
    expect(mean[key]).toBe((outcomes[0][key] + outcomes[1][key]) / 2)
  expect(estimateCombatDamage(attack)[0].damage).toBe(0)
})
it('REQ-279: lethal attack beats healing, escape beats a nonlethal attack', () => {
  const modifiers = {
    ...makeEnemy().modifiers,
    attack: 8,
    evasion: 0,
    defense: 0,
  }
  const fighter = { memberId: 'ai', health: 6, modifiers }
  const card = makeCombatEventCard({
    enemies: [makeEnemy({ modifiers })],
  })
  const state = createCombat('fight', card, 'ai', fighter, GAME_CONFIG_DEFAULTS)
  const targetId = state.enemies[0].id
  const risk = knockoutRisk(state, [fighter], GAME_CONFIG_DEFAULTS)
  expect(risk({ targetId })).toBe(0)
  expect(risk({ healing: 3 })).toBeCloseTo(8 / 9)
  expect(risk({ targetId, amounts: [3] })).toBe(1)
  expect(risk({ escape: true })).toBe(0)
  expect(state.enemies[0].health).toBe(8)
})

it('REQ-308: o combate usa o limite do grupo (40 no novo, 20 no anterior)', () => {
  const fighter = {
    memberId: 'ai',
    health: 6,
    modifiers: makeEnemy().modifiers,
  }
  const start = (config: typeof GAME_CONFIG_DEFAULTS) =>
    createCombat('fight', makeCombatEventCard(), 'ai', fighter, config)

  expect(start(GAME_CONFIG_DEFAULTS).maxCycles).toBe(40)
  expect(
    start({ ...GAME_CONFIG_DEFAULTS, maxCombatCycles: 20 }).maxCycles
  ).toBe(20)
})

it('REQ-279: a hunter uses the strongest available power then attacks the weakest member', () => {
  const modifiers = {
    ...makeEnemy().modifiers,
    attack: 4,
    evasion: 0,
    defense: 0,
  }
  const actor = { memberId: 'ai', health: 20, modifiers }
  const ally = { ...actor, memberId: 'ally', health: 21 }
  const abilities = [1, 3].map(
    (power) =>
      ({
        id: String(power),
        name: 'Strike',
        text: '',
        form: 'targeted',
        element: null,
        cost: [],
        power,
        effects: [],
        cooldown: 0,
        timing: 'combat',
        classRestriction: [],
        usesPerTurn: 1,
        target: 'opponent',
        duration: null,
        channel: null,
      }) as const
  )
  const card = makeCombatEventCard({
    enemies: [makeEnemy({ behavior: 'hunter', modifiers, abilities })],
  })
  const state = createCombat('fight', card, 'ai', actor, GAME_CONFIG_DEFAULTS)
  const risk = knockoutRisk(state, [actor, ally], GAME_CONFIG_DEFAULTS)
  expect(risk({})).toBeCloseTo(11 / 20)
  expect(risk({ healing: 3 })).toBe(0)
})
it('REQ-279: reflection still counts when the last enemy falls', () => {
  const modifiers = {
    ...makeEnemy().modifiers,
    attack: 10,
    evasion: 0,
    defense: 0,
  }
  const actor = { memberId: 'ai', health: 10, modifiers }
  const card = makeCombatEventCard({
    enemies: [makeEnemy({ modifiers: { ...modifiers, reflection: 2 } })],
  })
  const state = createCombat('fight', card, 'ai', actor, GAME_CONFIG_DEFAULTS)
  expect(
    knockoutRisk(
      state,
      [actor],
      GAME_CONFIG_DEFAULTS
    )({ targetId: state.enemies[0].id })
  ).toBeCloseTo(0.2)
})
