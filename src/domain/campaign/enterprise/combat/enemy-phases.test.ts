import { describe, expect, it } from 'vitest'

import { SeededRng } from '@/core/rng/seeded-rng'
import type {
  TEnemy,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TEffect } from '@/domain/catalog/enterprise/value-objects/effect'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  makeCombatEventCard,
  makeEffect,
  makeEnemy,
} from '../../../../../test/factories/make-card'
import { knockoutRisk } from '../ai-turn/risk'
import {
  applyEnemyEffect,
  chooseEnemyAbility,
  createCombat,
  currentEnemyBlock,
  enemyTarget,
  forbidsAttackBoost,
  resolveCombatTurn,
  resolvePlayerAbility,
  type TCombatState,
  type TCombatUpdate,
} from '.'

const config = GAME_CONFIG_DEFAULTS
const base = {
  ...makeEnemy().modifiers,
  attack: 5,
  defense: 0,
  accuracy: 100,
  evasion: 0,
  celerity: 1,
}

const ability = (
  id: string,
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility => ({
  id,
  name: id,
  text: '',
  form: 'targeted',
  element: null,
  cost: [],
  power: 10,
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
const effect = (activation: TEffect['activation'], over = {}) =>
  makeEffect({ cost: [], activation, ...over })
const silence = effect([{ kind: 'nullifyAbilities', slots: [], tags: [] }], {
  duration: { kind: 'forCombatCycles', cycles: 1 },
  mark: 'debuff',
})

/** Chefe de 100 de vida contra um jogador que age primeiro e nunca erra. */
function fight(boss: Partial<TEnemy> = {}, attack = 0, copies = 1) {
  const updates: TCombatUpdate[] = []
  const player = {
    health: 1000,
    modifiers: { ...base, attack, celerity: 9 },
    update: (update: TCombatUpdate) => void updates.push(update),
  }
  const block = makeEnemy({
    health: 100,
    modifiers: base,
    ...boss,
  })
  const rng = SeededRng.fromState([1, 2, 3, 4])
  const context = {
    updates,
    player,
    state: createCombat(
      'fight',
      makeCombatEventCard({
        enemies: Array.from({ length: copies }, () => block),
      }),
      'ana',
      player,
      config
    ),
    boss: () => context.state.enemies[0],
    /** Um turno do jogador, seguido do turno dos inimigos. */
    turn: (hit = true) => {
      updates.length = 0
      context.state = resolveCombatTurn(
        context.state,
        player,
        config,
        rng,
        hit ? context.boss().id : undefined
      ).state
      return updates.filter(({ type }) => type !== 'combatTurnStarted')
    },
    use: (...effects: TEffect[]) => {
      updates.length = 0
      context.state = resolvePlayerAbility(
        context.state,
        player,
        ability('player', { power: null, effects }),
        [context.boss()],
        'fixture.staff',
        config,
        rng
      ).state
      return [...updates]
    },
  }
  return context
}
const types = (updates: readonly TCombatUpdate[]) =>
  updates.map(({ type }) => type)

describe('REQ-290 — fases por vida', () => {
  const phases: TEnemy['phases'] = [
    {
      healthBelowPercent: 70,
      behavior: 'hunter',
      modifiers: { attack: 2, defense: -1 },
    },
    {
      healthBelowPercent: 30,
      targetPriority: ['highestThreat'],
      abilityPriority: ['finisher', 'highestPower'],
      abilityIds: ['shatter'],
      modifiers: { attack: 3 },
    },
  ]

  it('REQ-290: carta sem fases segue como antes', () => {
    const battle = fight({}, 80)
    expect(types(battle.turn())).toEqual([
      'combatDamageResolved',
      'combatDamageResolved',
    ])
    expect(battle.boss()).toMatchObject({ phase: 0, announcement: null })
  })

  it('REQ-290 (cenário 4): o limite exato não inicia a fase; abaixo dele, sim', () => {
    const battle = fight({ phases }, 30)
    expect(types(battle.turn())).not.toContain('combatPhaseEntered')
    expect(battle.boss()).toMatchObject({ health: 70, phase: 0 })

    battle.player.modifiers.attack = 1
    const updates = battle.turn()
    expect(types(updates)).toEqual([
      'combatDamageResolved',
      'combatPhaseEntered',
      'combatDamageResolved',
    ])
    expect(updates[1]).toEqual({
      type: 'combatPhaseEntered',
      combatId: 'fight',
      actorId: battle.boss().id,
      phase: 1,
    })
    // O ataque básico do mesmo ciclo já soma a fase: 5 + 2.
    expect(updates[2]).toMatchObject({ damage: 7 })
    // Defesa 0 − 1: o piso continua 0.
    expect(battle.boss()).toMatchObject({
      phase: 1,
      effectiveModifiers: { attack: 7, defense: 0 },
    })
  })

  it('REQ-290 (cenário 5): um golpe cruza as duas faixas em ordem e a cura não volta fase', () => {
    const battle = fight({ phases }, 75)
    const entered = battle
      .turn()
      .flatMap((update) =>
        update.type === 'combatPhaseEntered' ? [update.phase] : []
      )
    expect(entered).toEqual([1, 2])
    expect(battle.boss().effectiveModifiers.attack).toBe(10)

    expect(battle.use(effect([{ kind: 'heal', amount: 60 }]))).toEqual([
      {
        type: 'combatHealthChanged',
        combatId: 'fight',
        actorId: 'ana',
        targetId: battle.boss().id,
        amount: 60,
        targetHealth: 85,
      },
    ])
    expect(battle.boss()).toMatchObject({ health: 85, phase: 2 })
    battle.player.modifiers.attack = 80
    expect(types(battle.turn())).not.toContain('combatPhaseEntered')
  })

  it('REQ-290: dano de efeito, perda de vida, reflexão e custo de vida também iniciam a fase', () => {
    const first = [{ healthBelowPercent: 70 }]
    const byEffect = fight({ phases: first })
    expect(
      types(byEffect.use(effect([{ kind: 'effectDamage', amount: 31 }])))
    ).toEqual(['combatDamageResolved', 'combatPhaseEntered'])

    // A cura do mesmo efeito não apaga a passagem abaixo do limite.
    const byLoss = fight({ phases: first })
    expect(
      types(
        byLoss.use(
          effect([
            { kind: 'loseLife', amount: 40 },
            { kind: 'heal', amount: 40 },
          ])
        )
      )
    ).toEqual(['combatPhaseEntered'])

    const byReflection = fight({
      phases: first,
      modifiers: { ...base, attack: 40 },
    })
    byReflection.player.modifiers.reflection = 40
    expect(types(byReflection.turn(false))).toEqual([
      'combatDamageResolved',
      'combatPhaseEntered',
    ])

    const byCost = fight({
      phases: first,
      abilities: [
        ability('blood', { cost: [{ kind: 'donateLife', amount: 31 }] }),
      ],
    })
    expect(types(byCost.turn(false))).toEqual([
      'combatAbilityUsed',
      'combatHealthChanged',
      'combatPhaseEntered',
      'combatDamageResolved',
      'combatDamageResolved',
    ])
  })

  it('REQ-290: derrotado não entra em fase', () => {
    const battle = fight({ phases }, 100)
    expect(types(battle.turn())).toEqual(['combatDamageResolved'])
    expect(battle.boss()).toMatchObject({ health: 0, phase: 0 })
  })

  it('REQ-290: cada cópia do bloco tem a própria fase', () => {
    const battle = fight({ phases }, 31, 2)
    battle.turn()
    expect(battle.state.enemies.map(({ phase }) => phase)).toEqual([1, 0])
  })

  it('REQ-290: habilidade citada numa fase fica bloqueada até ela, inclusive a passiva', () => {
    const passive = ability('shatter', {
      form: 'passive',
      power: null,
      target: 'self',
      effects: [
        effect([
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 4 }],
          },
        ]),
      ],
    })
    const locked = fight({ phases, abilities: [passive] }, 31)
    locked.turn()
    expect(locked.boss().effectiveModifiers.attack).toBe(7)
    locked.player.modifiers.attack = 45
    locked.turn()
    expect(locked.boss().effectiveModifiers.attack).toBe(14)

    const battle = fight(
      {
        phases,
        abilities: [
          ability('jab', { usesPerTurn: 9 }),
          ability('shatter', { power: 50, usesPerTurn: 9 }),
        ],
      },
      31
    )
    const choice = () =>
      chooseEnemyAbility(battle.state, battle.boss(), config, battle.player, 1)
        ?.ability.id
    battle.turn()
    expect(choice()).toBe('jab')
    battle.player.modifiers.attack = 45
    battle.turn()
    expect(choice()).toBe('shatter')
  })

  it('REQ-290: comportamento e listas seguem a fase mais recente que os definir', () => {
    const battle = fight({ phases }, 31)
    const block = () => currentEnemyBlock(battle.state, battle.boss())
    const candidates = [
      { memberId: 'ana', health: 20, modifiers: { ...base, attack: 9 } },
      {
        memberId: 'bia',
        health: 9,
        modifiers: { ...base, defense: 5, attack: 1 },
      },
    ]
    const pick = () =>
      enemyTarget(block(), battle.boss(), candidates, config)?.memberId
    expect(pick()).toBe('ana') // agressivo: menor Defesa
    battle.turn()
    expect(block().behavior).toBe('hunter')
    expect(pick()).toBe('bia') // caçador: menor vida
    battle.player.modifiers.attack = 45
    battle.turn()
    expect(block()).toMatchObject({
      behavior: 'hunter',
      combatRules: { abilityPriority: ['finisher', 'highestPower'] },
    })
    expect(pick()).toBe('ana') // lista da fase 2: maior ameaça
  })

  it('REQ-290: a lista própria da carta vale sobre o comportamento trocado pela fase', () => {
    const battle = fight(
      {
        phases: [{ healthBelowPercent: 70, behavior: 'hunter' }],
        combatRules: { targetPriority: ['lowestDefense'] },
      },
      31
    )
    battle.turn()
    expect(currentEnemyBlock(battle.state, battle.boss())).toMatchObject({
      behavior: 'hunter',
      combatRules: { targetPriority: ['lowestDefense'] },
    })
  })
})

describe('REQ-338 — impedir o Reforço', () => {
  const presence = ability('presence', {
    form: 'passive',
    power: null,
    target: 'self',
    effects: [
      effect([{ kind: 'forbidAttackBoost' }], {
        duration: { kind: 'infinite' },
        mark: 'buff',
      }),
    ],
  })

  it('REQ-338: vale com a habilidade em vigor, mesmo anulada, e sem status', () => {
    const battle = fight({ abilities: [presence] })
    const forbids = () => forbidsAttackBoost(battle.state, battle.boss())
    expect(forbids()).toBe(true)
    expect(battle.boss().statuses).toEqual([])
    battle.use(silence)
    battle.use(
      effect([{ kind: 'removeBuffs', target: 'enemy' }], { mark: null })
    )
    expect(forbids()).toBe(true)
    const other = fight()
    expect(forbidsAttackBoost(other.state, other.boss())).toBe(false)
  })

  it('REQ-338 (REQ-290): bloqueada por fase, só vale quando a fase começa', () => {
    const battle = fight(
      {
        abilities: [presence],
        phases: [{ healthBelowPercent: 70, abilityIds: ['presence'] }],
      },
      31
    )
    const forbids = () => forbidsAttackBoost(battle.state, battle.boss())
    expect(forbids()).toBe(false)
    battle.turn()
    expect(forbids()).toBe(true)
  })
})

describe('REQ-291 — ataque anunciado', () => {
  const slam = ability('slam', {
    telegraphed: true,
    cost: [{ kind: 'spendVigor', amount: 3 }],
    cooldown: 2,
  })
  const boss: Partial<TEnemy> = { vigor: 5, abilities: [slam] }

  it('REQ-291 (cenário 6): anuncia num turno e executa no seguinte', () => {
    const battle = fight(boss)
    const announced = battle.turn(false)
    expect(types(announced)).toEqual([
      'combatAbilityAnnounced',
      'combatDamageResolved',
    ])
    expect(announced[0]).toEqual({
      type: 'combatAbilityAnnounced',
      combatId: 'fight',
      actorId: battle.boss().id,
      abilityId: 'slam',
      targetIds: ['ana'],
    })
    expect(announced[1]).toMatchObject({ source: 'attack', damage: 5 })
    expect(battle.boss()).toMatchObject({
      vigor: 5,
      announcement: { abilityId: 'slam', targetIds: ['ana'] },
    })
    expect(battle.state.abilityUsage ?? []).toEqual([])

    const executed = battle.turn(false)
    expect(types(executed)).toEqual([
      'combatAbilityUsed',
      'combatDamageResolved',
      'combatDamageResolved',
    ])
    expect(executed[1]).toMatchObject({ source: 'ability', damage: 15 })
    expect(executed[2]).toMatchObject({ source: 'attack' })
    expect(battle.boss()).toMatchObject({ vigor: 2, announcement: null })
    // A recarga começou na execução: sem novo anúncio agora.
    expect(types(battle.turn(false))).toEqual(['combatDamageResolved'])
  })

  it.each([
    ['silenced', silence],
    ['turnSkipped', effect([{ kind: 'skipEnemyTurn', count: 1 }])],
  ] as const)(
    'REQ-291 (cenário 7): %s cancela na hora, sem custo',
    (reason, canceling) => {
      const battle = fight(boss)
      battle.turn(false)
      expect(battle.use(canceling)).toEqual([
        {
          type: 'combatAnnouncementCanceled',
          combatId: 'fight',
          actorId: battle.boss().id,
          abilityId: 'slam',
          reason,
        },
      ])
      expect(battle.boss()).toMatchObject({ vigor: 5, announcement: null })
    }
  )

  it('REQ-291: a derrota limpa o anúncio sem transição de cancelamento', () => {
    const battle = fight(boss)
    battle.turn(false)
    battle.player.modifiers.attack = 100
    expect(types(battle.turn())).toEqual(['combatDamageResolved'])
    expect(battle.boss().announcement).toBeNull()
  })

  it('REQ-291: sem custo pagável na execução, cancela como unavailable e só ataca', () => {
    const battle = fight({ ...boss, abilities: [slam, ability('jab')] })
    battle.turn(false)
    battle.state = {
      ...battle.state,
      enemies: battle.state.enemies.map((enemy) => ({ ...enemy, vigor: 2 })),
    }
    const updates = battle.turn(false)
    expect(types(updates)).toEqual([
      'combatAnnouncementCanceled',
      'combatDamageResolved',
    ])
    expect(updates[0]).toMatchObject({ reason: 'unavailable' })
    expect(updates[1]).toMatchObject({ source: 'attack' })
    expect(battle.boss()).toMatchObject({ vigor: 2, announcement: null })
  })

  it('REQ-291: o anúncio conta como um uso e não há segundo anúncio pendente', () => {
    const battle = fight({
      ...boss,
      abilities: [
        slam,
        ability('crush', { telegraphed: true, power: 8 }),
        ability('jab', { power: 1 }),
      ],
      combatRules: { abilityUsesPerTurn: 2 },
    })
    expect(types(battle.turn(false))).toEqual([
      'combatAbilityAnnounced',
      'combatAbilityUsed',
      'combatDamageResolved',
      'combatDamageResolved',
    ])
    // Executa slam com o primeiro uso e anuncia crush com o segundo.
    expect(types(battle.turn(false))).toEqual([
      'combatAbilityUsed',
      'combatDamageResolved',
      'combatAbilityAnnounced',
      'combatDamageResolved',
    ])
    expect(battle.boss().announcement?.abilityId).toBe('crush')
  })

  it('REQ-291: entrar numa fase não cancela o anúncio', () => {
    const battle = fight({ ...boss, phases: [{ healthBelowPercent: 70 }] })
    battle.turn(false)
    battle.use(effect([{ kind: 'effectDamage', amount: 40 }]))
    expect(battle.boss()).toMatchObject({
      phase: 1,
      announcement: { abilityId: 'slam' },
    })
  })

  it('REQ-291: suporte anuncia o aliado; se ele cai, cancela como noTarget', () => {
    const mend = ability('mend', {
      telegraphed: true,
      target: 'ally',
      power: null,
      effects: [effect([{ kind: 'heal', amount: 5 }])],
    })
    const card = {
      abilities: [mend],
      combatRules: { abilityPriority: ['supportWoundedAlly' as const] },
    }
    const wound = (health: number) => (state: TCombatState) => ({
      ...state,
      enemies: state.enemies.map((enemy, index) =>
        index === 0 ? { ...enemy, health } : enemy
      ),
    })
    const healed = fight(card, 0, 2)
    healed.state = wound(50)(healed.state)
    healed.turn(false)
    const [ally, healer] = healed.state.enemies
    expect(healer.announcement).toEqual({
      abilityId: 'mend',
      targetIds: [ally.id],
    })
    // Curado por fora, continua sendo o alvo anunciado.
    healed.state = wound(97)(healed.state)
    expect(types(healed.turn(false))).toContain('combatAbilityUsed')
    expect(healed.state.enemies[0].health).toBe(100)

    const fallen = fight(card, 0, 2)
    fallen.state = wound(50)(fallen.state)
    fallen.turn(false)
    fallen.state = wound(0)(fallen.state)
    expect(fallen.turn(false)).toContainEqual(
      expect.objectContaining({
        type: 'combatAnnouncementCanceled',
        reason: 'noTarget',
      })
    )
  })

  it('REQ-279/REQ-291: a ameaça conta o golpe anunciado, não o que ainda será anunciado', () => {
    const battle = fight(boss)
    const risk = (state: TCombatState) =>
      knockoutRisk(
        state,
        [{ memberId: 'ana', health: 100, modifiers: battle.player.modifiers }],
        config
      )({})
    expect(risk(battle.state)).toBeCloseTo(5 / 100)
    battle.turn(false)
    expect(risk(battle.state)).toBeCloseTo((15 + 5) / 100)
    const silenced = {
      ...battle.state,
      enemies: battle.state.enemies.map((enemy) =>
        applyEnemyEffect(battle.state, enemy, silence, 's', 0, config)
      ),
    }
    expect(risk(silenced)).toBeCloseTo(5 / 100)
  })
})
