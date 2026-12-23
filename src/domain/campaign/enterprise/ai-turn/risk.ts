import type { TElement } from '@/domain/catalog/enterprise/value-objects/card'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  type CombatPlayer,
  type TCombatState,
  damageEnemy,
  estimateCombatDamage,
  elementalDefense,
  elementalRules,
  enemyTarget,
  chooseEnemyAbility,
  prepareEnemyAbility,
  reactToEnemyAbilityUse,
} from '../combat'

export type Fighter = Pick<
  CombatPlayer,
  | 'health'
  | 'modifiers'
  | 'shield'
  | 'statuses'
  | 'passiveDefenses'
  | 'elementBonuses'
> & { memberId: string }
type Action = {
  targetId?: string
  targetIds?: readonly string[]
  outgoingOnly?: boolean
  strike?: {
    form: 'targeted' | 'area' | 'projectile'
    modifiers: Fighter['modifiers']
  }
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
  return (action: Action) => {
    let dealt = 0
    if (action.escape) return { risk: 0, dealt, received: 0 }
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
          : (action.amounts ?? [undefined])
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
                  ...(action.strike?.modifiers ?? actor.modifiers),
                  targets,
                  element,
                  elemental: elementalRules(
                    actor.statuses ?? [],
                    element ? actor.elementBonuses?.[element] : undefined
                  ),
                  config,
                }
              : {
                  kind: 'effect',
                  amount,
                  targets,
                  element,
                  config,
                  elemental: elementalRules(
                    actor.statuses ?? [],
                    element ? actor.elementBonuses?.[element] : undefined
                  ),
                }
          )
          const expected = probability * result.damage
          dealt += Math.min(victim.health, expected)
          total += probability * result.reflectedDamage
          if (amount === undefined) probability = result.probability
          current = damageEnemy(current, target.id, expected, config, element)
        }
      }
    }
    const result = () => ({
      risk: health > 0 ? Math.min(1, total / health) : 1,
      dealt,
      received: total,
    })
    if (action.outgoingOnly || total >= health) return result()
    const members = fighters.map((f) => ({
      ...f,
      health: f === actor ? health - total : f.health,
      defense: f.modifiers.defense,
    }))
    // Each living enemy acts once, including those already seen this cycle.
    const pivot = current.order.indexOf(state.turn.actorId) + 1
    for (const id of [
      ...current.order.slice(pivot),
      ...current.order.slice(0, pivot),
    ]) {
      const enemy = current.enemies.find((e) => e.id === id)
      if (!enemy?.health || enemy.skippedTurns) continue
      const block = current.card.enemies[enemy.blockIndex]
      const selected = enemyTarget(
        block.behavior,
        members.filter((m) => m.health > 0),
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
        const option = chooseEnemyAbility(current, source, config)
        if (!option) break
        const prepared = prepareEnemyAbility(
          current,
          source,
          option,
          use,
          config
        )
        current = prepared.current
        if (!prepared.strike) continue
        const { effects, form, modifiers } = prepared.strike
        const { ability } = option
        const { element } = ability
        for (const member of form === 'area'
          ? members.filter((m) => m.health > 0)
          : [selected]) {
          const targets = [
            {
              ...member.modifiers,
              id: member.memberId,
              health: member.health,
              element: null,
              shield: member.shield ?? false,
              ...elementalDefense(
                member.statuses ?? [],
                element,
                member.passiveDefenses
              ),
            },
          ]
          const base = {
            targets,
            config,
            element,
            elemental: elementalRules(source.statuses),
          }
          let damage = 0
          let probability = 1
          if (
            ability.power !== null &&
            (form === 'targeted' || form === 'area' || form === 'projectile')
          ) {
            const [hit] = estimateCombatDamage({
              ...base,
              kind: 'attack',
              form,
              ...modifiers,
              projectileAccuracyIncluded: true,
            })
            probability = hit.probability
            damage += hit.damage
            current = damageEnemy(current, id, hit.reflectedDamage, config)
          }
          for (const effect of effects.flatMap((e) => e.activation)) {
            if (effect.kind === 'effectDamage')
              damage +=
                probability *
                estimateCombatDamage({
                  ...base,
                  kind: 'effect',
                  amount: effect.amount,
                })[0].damage
          }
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
