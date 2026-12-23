import { describe, expect, it } from 'vitest'

import type {
  TEnemy,
  TEnemyBehavior,
  TEnemyTargetPriority,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  makeCombatEventCard,
  makeEffect,
  makeEnemy,
} from '../../../../../test/factories/make-card'
import { knockoutRisk } from '../ai-turn/risk'
import { chooseEnemyAbility, createCombat, enemyTarget } from '.'

const modifiers = {
  ...makeEnemy().modifiers,
  attack: 8,
  accuracy: 10,
  evasion: 0,
  defense: 0,
}

function candidate(
  memberId: string,
  health: number,
  changes: Partial<typeof modifiers> = {},
  healer = false
) {
  return {
    memberId,
    health,
    modifiers: { ...modifiers, ...changes },
    healer: () => healer,
  }
}
type Candidate = ReturnType<typeof candidate>

function fight(override: Partial<TEnemy> = {}) {
  const block = makeEnemy({ count: 1, modifiers, ...override })
  const state = createCombat(
    'fight',
    makeCombatEventCard({ enemies: [block] }),
    'ana',
    candidate('ana', 20),
    GAME_CONFIG_DEFAULTS
  )
  return { block, state, enemy: state.enemies[0] }
}

describe('REQ-287 — alvo por lista de critérios', () => {
  function pick(
    targetPriority: readonly TEnemyTargetPriority[],
    candidates: readonly Candidate[],
    last?: string
  ) {
    const { block, enemy } = fight({ combatRules: { targetPriority } })
    return enemyTarget(block, enemy, candidates, GAME_CONFIG_DEFAULTS, last)
      ?.memberId
  }

  it.each<[TEnemyBehavior, string | undefined, string]>([
    ['aggressive', 'ana', 'bia'],
    ['support', 'ana', 'bia'],
    ['hunter', 'ana', 'caio'],
    ['defensive', 'ana', 'ana'],
    ['defensive', undefined, 'bia'],
    ['defensive', 'saiu', 'bia'],
  ])(
    'REQ-287: com os padrões, %s com último atacante %s escolhe %s',
    (behavior, last, expected) => {
      const { block, enemy } = fight({ behavior })
      const candidates = [
        candidate('ana', 20, { defense: 5 }),
        candidate('bia', 15, { defense: 1 }),
        candidate('caio', 9, { defense: 3 }),
        candidate('duda', 9, { defense: 1 }),
      ]
      expect(
        enemyTarget(block, enemy, candidates, GAME_CONFIG_DEFAULTS, last)
          ?.memberId
      ).toBe(expected)
    }
  )

  it('REQ-287: highestThreat mira o maior dano médio, não o maior Ataque', () => {
    const candidates = [
      candidate('ana', 20, { attack: 20, accuracy: 0 }),
      candidate('bia', 20, { attack: 9 }),
      candidate('caio', 20, { attack: 8 }),
    ]
    expect(pick(['highestThreat'], candidates)).toBe('bia')
  })

  it('REQ-287: knockoutChance aceita vida igual ao dano médio', () => {
    const strong = candidate('ana', 20)
    expect(pick(['knockoutChance'], [strong, candidate('bia', 8)])).toBe('bia')
    // Evasão igual à Precisão: 50% de 8 = 4 de dano médio.
    expect(
      pick(['knockoutChance'], [strong, candidate('bia', 5, { evasion: 10 })])
    ).toBe('ana')
  })

  it('REQ-287: critério que ninguém atende é ignorado', () => {
    const candidates = [
      candidate('ana', 9, { defense: 2 }),
      candidate('bia', 9, { defense: 1 }),
    ]
    expect(
      pick(
        ['knockoutChance', 'healer', 'lastAttacker', 'lowestDefense'],
        candidates
      )
    ).toBe('bia')
  })

  it('REQ-287: healer filtra os curandeiros e o critério seguinte desempata', () => {
    const candidates = [
      candidate('ana', 3),
      candidate('bia', 9, {}, true),
      candidate('caio', 6, {}, true),
    ]
    expect(pick(['healer', 'lowestHealth'], candidates)).toBe('caio')
  })

  it('REQ-287: empate final segue a ordem dos jogadores', () => {
    const priorities: TEnemyTargetPriority[] = [
      'knockoutChance',
      'healer',
      'highestThreat',
      'lowestHealth',
      'lowestDefense',
      'lastAttacker',
    ]
    expect(pick(priorities, [candidate('bia', 9), candidate('ana', 9)])).toBe(
      'bia'
    )
    expect(pick(priorities, [])).toBeUndefined()
  })

  it('REQ-287/REQ-288: a lista do perfil vem da configuração e a da carta vale sobre ela', () => {
    const config = {
      ...GAME_CONFIG_DEFAULTS,
      enemyTargetPriorities: {
        ...GAME_CONFIG_DEFAULTS.enemyTargetPriorities,
        aggressive: ['lowestHealth' as const],
      },
    }
    const candidates = [
      candidate('ana', 20),
      candidate('bia', 9, { defense: 5 }),
    ]
    const profile = fight()
    expect(
      enemyTarget(profile.block, profile.enemy, candidates, config)?.memberId
    ).toBe('bia')
    const card = fight({ combatRules: { targetPriority: ['lowestDefense'] } })
    expect(
      enemyTarget(card.block, card.enemy, candidates, config)?.memberId
    ).toBe('ana')
  })

  it('REQ-279/REQ-287: a previsão de risco segue a lista de alvo da carta', () => {
    const party = [candidate('ana', 20), candidate('bia', 9)]
    const riskWith = (targetPriority: readonly TEnemyTargetPriority[]) =>
      knockoutRisk(
        fight({ combatRules: { targetPriority } }).state,
        party,
        GAME_CONFIG_DEFAULTS
      )({})
    expect(riskWith(['lowestHealth'])).toBe(0)
    expect(riskWith(['lowestDefense'])).toBeCloseTo(8 / 20)
  })
})

describe('REQ-289 — critérios extras de habilidade', () => {
  const ability = (
    id: string,
    power: number | null,
    override: Partial<TExecutableAbility> = {}
  ): TExecutableAbility => ({
    id,
    name: id,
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
    ...override,
  })

  function choose(override: Partial<TEnemy>, target: Candidate, standing = 2) {
    const { state, enemy } = fight(override)
    return chooseEnemyAbility(
      state,
      enemy,
      GAME_CONFIG_DEFAULTS,
      target,
      standing
    )?.ability.id
  }

  it('REQ-289: area só vale com 2 ou mais jogadores de pé', () => {
    const block: Partial<TEnemy> = {
      abilities: [
        ability('strike', 5),
        ability('sweep', 1, { form: 'area', target: 'allOpponents' }),
      ],
      combatRules: { abilityPriority: ['area', 'highestPower'] },
    }
    expect(choose(block, candidate('ana', 20), 2)).toBe('sweep')
    expect(choose(block, candidate('ana', 20), 1)).toBe('strike')
  })

  // Ataque 8 + Poder, sem Defesa: jab 10, slam 12, crush 15.
  const finishers: Partial<TEnemy> = {
    abilities: [ability('jab', 2), ability('slam', 4), ability('crush', 7)],
    combatRules: { abilityPriority: ['finisher'] },
  }

  it('REQ-289: finisher exige dano médio maior ou igual à vida do alvo', () => {
    expect(choose(finishers, candidate('ana', 12))).toBe('slam')
    expect(choose(finishers, candidate('ana', 13))).toBe('crush')
    expect(choose(finishers, candidate('ana', 16))).toBeUndefined()
    // Com 50% de acerto, crush vale 7,5 em média.
    expect(
      choose(finishers, candidate('ana', 8, { evasion: 10 }))
    ).toBeUndefined()
  })

  it('REQ-289: entre finalizadoras vale a preferida da carta', () => {
    const block = {
      ...finishers,
      combatRules: {
        ...finishers.combatRules,
        preferredAbilityIds: ['crush'],
      },
    }
    expect(choose(block, candidate('ana', 10))).toBe('crush')
  })

  it('REQ-289: finisher soma o dano de efeito', () => {
    const effects = [
      makeEffect({
        cost: [],
        activation: [{ kind: 'effectDamage', amount: 4 }],
      }),
    ]
    const block: Partial<TEnemy> = {
      ...finishers,
      abilities: [ability('burn', 0, { effects })],
    }
    expect(choose(block, candidate('ana', 12))).toBe('burn')
    expect(choose(block, candidate('ana', 13))).toBeUndefined()
  })

  it('REQ-289: finisher ignora habilidade que não atinge o alvo', () => {
    const block: Partial<TEnemy> = {
      ...finishers,
      abilities: [ability('guard', null, { target: 'self' })],
    }
    expect(choose(block, candidate('ana', 1))).toBeUndefined()
  })
})
