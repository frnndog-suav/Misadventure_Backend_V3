import type { TElement } from '@/domain/catalog/enterprise/value-objects/card'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  type CombatPlayer,
  type TCombatState,
  attackTarget,
  withStruck,
  damageEnemy,
  estimateCombatDamage,
  elementalDefense,
  playerElementalRules,
  enemyTarget,
  modifiersAgainst,
  currentEnemyBlock,
  estimateEnemyStrike,
  planEnemyAbility,
  prepareEnemyAbility,
  reactToEnemyAbilityUse,
  withAnnouncement,
} from '../combat'

export type Fighter = Pick<
  CombatPlayer,
  | 'health'
  | 'modifiers'
  | 'modifiersAgainst'
  | 'shield'
  | 'statuses'
  | 'passiveDefenses'
  | 'elementBonuses'
  | 'elementalAdvantages'
  | 'extraAttacks'
> & { memberId: string; healer?: () => boolean }
type Action = {
  targetId?: string
  targetIds?: readonly string[]
  outgoingOnly?: boolean
  strike?: {
    form: 'targeted' | 'area' | 'projectile'
  } & Pick<Fighter, 'modifiers' | 'modifiersAgainst'>
  amounts?: number[]
  element?: TElement | null
  healing?: number
  escape?: boolean
}

export function knockoutRisk(
  state: TCombatState,
  fighters: readonly Fighter[],
  config: TGameConfigValues
) {
  const forecast = combatEstimate(state, fighters, config)
  return (action: Action) => forecast(action).risk
}
export function combatEstimate(
  state: TCombatState,
  fighters: readonly Fighter[],
  config: TGameConfigValues
) {
  const actor = fighters.find((f) => f.memberId === state.memberId)!
  /** Os golpes básicos que faltam no turno, ou os do próximo (REQ-366). */
  const basicAttacks = Array<undefined>(
    state.turn.actorId === actor.memberId
      ? Math.max(1, state.turn.attacksRemaining)
      : 1 + (actor.extraAttacks ?? 0)
  ).fill(undefined)
  return (action: Action) => {
    let dealt = 0
    if (action.escape) return { risk: 0, dealt, received: 0, wins: false }
    let current = state
    let total = 0
    const health = actor.health + (action.healing ?? 0)
    const ids = action.targetIds ?? (action.targetId ? [action.targetId] : [])
    for (const id of ids) {
      const target = state.enemies.find((e) => e.id === id)
      if (target?.health) {
        const element = action.element ?? null
        let probability = 1
        const amounts = action.strike
          ? [undefined, ...(action.amounts ?? [])]
          : (action.amounts ?? basicAttacks)
        for (const amount of amounts) {
          const victim = current.enemies.find((e) => e.id === target.id)!
          if (!victim.health) break
          const targets = [
            {
              ...victim.effectiveModifiers,
              id: victim.id,
              health: victim.health,
              element: victim.element,
              shield: false,
              ...elementalDefense(victim.statuses, element),
            },
          ]
          const [result] = estimateCombatDamage(
            amount === undefined
              ? {
                  kind: 'attack',
                  form: action.strike?.form ?? 'basic',
                  projectileAccuracyIncluded:
                    action.strike?.form === 'projectile',
                  ...modifiersAgainst(
                    action.strike ?? actor,
                    // A Área é um golpe só; o 2º ataque básico já não é o primeiro.
                    attackTarget(action.strike ? state : current, victim)
                  ),
                  targets,
                  element,
                  elemental: playerElementalRules(actor, element),
                  config,
                }
              : {
                  kind: 'effect',
                  amount,
                  targets,
                  element,
                  config,
                  elemental: playerElementalRules(actor, element),
                }
          )
          // O acerto do golpe só pesa nos efeitos que vêm com ele.
          const hit = amount === undefined ? 1 : probability
          const expected = hit * result.damage
          dealt += Math.min(victim.health, expected)
          total += hit * result.reflectedDamage
          if (amount === undefined) probability = result.probability
          current = damageEnemy(current, target.id, expected, config, element)
          if (amount === undefined && !action.strike)
            current = withStruck(current, actor.memberId)
        }
      }
    }
    // O golpe, sem contar reflexos do turno inimigo, encerra o combate.
    const wins = total < health && !current.enemies.some((e) => e.health > 0)
    const result = () => ({
      risk: health > 0 ? Math.min(1, total / health) : 1,
      dealt,
      received: total,
      wins,
    })
    if (action.outgoingOnly || total >= health) return result()
    const members = fighters.map((f) => ({
      ...f,
      health: f === actor ? health - total : f.health,
    }))
    // Each living enemy acts once, including those already seen this cycle.
    const pivot = current.order.indexOf(state.turn.actorId) + 1
    for (const id of [
      ...current.order.slice(pivot),
      ...current.order.slice(0, pivot),
    ]) {
      const enemy = current.enemies.find((e) => e.id === id)
      if (!enemy?.health || enemy.skippedTurns) continue
      const block = currentEnemyBlock(current, enemy)
      const selected = enemyTarget(
        block,
        enemy,
        members.filter((m) => m.health > 0),
        config,
        ids.includes(id) ? actor.memberId : current.group?.lastAttacker[id]
      )!
      current = {
        ...current,
        memberId: selected.memberId,
        turn: {
          ...current.turn,
          actorId: id,
          phase: 'prepare',
          attacksRemaining: 1,
        },
        abilityUsage: current.abilityUsage?.map((u) =>
          u.actorId === id
            ? { ...u, uses: 0, cooldown: Math.max(0, u.cooldown - 1) }
            : u
        ),
      }
      const limit = block.combatRules?.abilityUsesPerTurn ?? 1
      for (let use = 0; use < limit && selected.health > 0; use++) {
        const source = current.enemies.find((e) => e.id === id)!
        if (!source.health) break
        const plan = planEnemyAbility(
          current,
          source,
          config,
          selected,
          members.filter((m) => m.health > 0).map((m) => m.memberId),
          use
        )
        if (!plan) break
        if (plan.type === 'announce') {
          current = withAnnouncement(current, id, plan.announcement)
          continue
        }
        if (use === 0) current = withAnnouncement(current, id, null)
        if (plan.type === 'cancel') continue
        const { option, targetIds } = plan
        const prepared = prepareEnemyAbility(
          current,
          source,
          option,
          use,
          config
        )
        current = prepared.current
        if (!prepared.strike) continue
        const { ability } = option
        for (const member of targetIds || prepared.strike.form === 'area'
          ? members.filter(
              (m) => m.health > 0 && (targetIds?.includes(m.memberId) ?? true)
            )
          : [selected]) {
          const { damage, reflectedDamage } = estimateEnemyStrike(
            prepared.strike,
            ability,
            source,
            member,
            config
          )
          if (reflectedDamage)
            current = damageEnemy(current, id, reflectedDamage, config)
          member.health -= damage
          if (member.memberId === actor.memberId) total += damage
        }
        if (total >= health) return result()
        current = reactToEnemyAbilityUse(current, id, ability, config)
      }
      const attacker = current.enemies.find((e) => e.id === id)!
      if (attacker.health && selected.health > 0) {
        const [basic] = estimateCombatDamage({
          kind: 'attack',
          form: 'basic',
          ...attacker.effectiveModifiers,
          element: null,
          config,
          targets: [
            {
              ...selected.modifiers,
              id: selected.memberId,
              health: selected.health,
              element: null,
              immune: false,
              resistant: false,
              shield: false,
            },
          ],
        })
        for (
          let n = 0;
          n < current.turn.attacksRemaining && selected.health > 0;
          n++
        ) {
          selected.health -= basic.damage
          if (selected.memberId === actor.memberId) total += basic.damage
          if (total >= health) return result()
          if (basic.reflectedDamage) {
            current = damageEnemy(current, id, basic.reflectedDamage, config)
            if (!current.enemies.find((e) => e.id === id)?.health) break
          }
        }
      }
    }
    return result()
  }
}
