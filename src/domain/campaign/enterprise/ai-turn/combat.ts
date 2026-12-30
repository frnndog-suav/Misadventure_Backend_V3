import {
  ELEMENTS,
  type TCard,
  type TElement,
  type TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TEffect } from '@/domain/catalog/enterprise/value-objects/effect'
import {
  applyEnemyEffect,
  combatAbilityUsage,
  hasElementalAdvantage,
  releasesCharges,
} from '../combat'
import {
  equippedAbility,
  abilityWithModifiers,
  usedAbilityOf,
  abilityEffectDuration,
  applyAbilityEffect,
} from '../combat/abilities'
import { debuffBoostOf, strongerDebuff } from '../combat/debuff-boost'
import { payAbility } from '../combat/payment'
import type { Party } from '../entities/party'
import { maxHealthOf, type TPlayerState } from '../entities/party-member'
import { passiveActivationsOf } from '../passive-effects/sources'
import type { TEventPayment, TPartyAction } from '../party-action'
import { capacitiesOf } from '../markets'
import type { Candidate } from '.'
import { paymentOrder } from './information'
import { combatEstimate } from './risk'

const MAX_TARGETS = 12
const HORIZON = 2
type Choice = Extract<
  TPartyAction,
  { type: 'useAbility' | 'activateCombatEffect' }
>
type Combat = NonNullable<ReturnType<Party['describeCombat']>>

export function combatCandidates(
  party: Party,
  cards: ReadonlyMap<string, TCard>,
  combat: Combat,
  player: TPlayerState,
  value: (id: string) => number
): Candidate[] {
  const { state, fighters, forecastPlayer } = party.combatForecast(cards)!
  const config = party.config
  const estimate = combatEstimate(state, fighters, config)
  const options = party.combatActions(combat)
  const ids = { combatId: combat.id, turnId: combat.turn.id }
  const living = state.enemies.filter((e) => e.health > 0)
  const order = paymentOrder(player, value)
  const focused = (id: string) =>
    state.group?.attacksThisCycle?.[id]?.some(
      (attacker) => attacker !== state.memberId
    )
  const progress = {
    dimensionCompletion: combat.finalBoss ? 1 : 0,
    quests: party.questAttempt ? 1 : 0,
  }
  // Segurança do melhor golpe que vence sem nocautear o ajudante: fugir ou
  // passar não valem mais que ele (REQ-279).
  let victory = 0
  const candidates: Candidate[] = combat.attackTargetIds
    .slice(0, MAX_TARGETS)
    .map((targetId) => {
      const hit = estimate({ targetId })
      if (hit.wins) victory = Math.max(victory, 1 - hit.risk)
      return {
        action: { type: 'combatAttack', ...ids, targetId },
        alliedFocus: focused(targetId),
        scores: { avoidKnockout: 1 - hit.risk, ...progress, peak: hit.dealt },
      }
    })
  // Golpes prontos que ainda não têm vantagem contra nenhum inimigo (REQ-379).
  const upgradable = new Set<Candidate['action']>()
  if (options.includes('useAbility')) {
    for (const option of combat.abilities) {
      const slot = 'mountAbility' in option ? 'mount' : option.equipmentSlot
      if (!slot) continue
      const source = equippedAbility(
        player,
        cards,
        slot,
        option.abilityId,
        true
      )
      if (!source) continue
      const ability = abilityWithModifiers(
        source.ability,
        player,
        cards,
        source.card.tags,
        living.length
      )
      const usage = combatAbilityUsage(state, state.memberId, slot, ability.id)
      const released = releasesCharges(ability, usage?.charges)
      const before = candidates.length
      const action = {
        type: 'useAbility' as const,
        ...ids,
        abilityId: ability.id,
        amplify: { units: 0 },
        ...(slot === 'mount'
          ? { mountAbility: true as const }
          : { equipmentSlot: slot }),
      }
      add(
        action,
        source.card.id,
        ability.cost,
        option.targetIds,
        ability.effects.map((e) => abilityEffectDuration(ability, e)),
        ability,
        released,
        source.card.tags
      )
      const strikes =
        ability.target === 'opponent' || ability.target === 'allOpponents'
      if (
        released &&
        strikes &&
        ability.power !== null &&
        !advantageIn(ability.element)
      )
        for (const added of candidates.slice(before))
          upgradable.add(added.action)
    }
  }
  if (options.includes('activateCombatEffect')) {
    for (const {
      effect,
      effectId,
      targetIds,
      allEnemies,
      origin,
    } of party.combatEffectChoices(cards)) {
      if (origin.type === 'specialization') {
        if (effect.activation.some((a) => a.kind === 'combatPact')) {
          if (player.health * 2 > maxHealthOf(player))
            return [
              { action: { type: 'activateCombatEffect', ...ids, effectId } },
            ]
          continue
        }
        if (targetIds.length) {
          const target = living.find(
            (e) =>
              targetIds.includes(e.id) &&
              e.statuses.some((s) => s.mark === 'buff')
          )
          if (target)
            return [
              {
                action: {
                  type: 'activateCombatEffect',
                  ...ids,
                  effectId,
                  targetId: target.id,
                },
              },
            ]
        } else chooseElement(effectId)
        continue
      }
      // Consumível que serve a aliados (REQ-389): o ajudante usa em si.
      const own = targetIds.includes(state.memberId)
      add(
        {
          type: 'activateCombatEffect',
          ...ids,
          effectId,
          ...(own && { targetId: state.memberId }),
        },
        origin.cardId,
        effect.cost,
        allEnemies ? living.map(({ id }) => id) : own ? [] : targetIds,
        [effect],
        undefined,
        true,
        [],
        allEnemies
      )
    }
  }
  if (options.includes('escapeCombat'))
    candidates.push({
      action: { type: 'escapeCombat', ...ids },
      scores: { avoidKnockout: victory || 1 },
    })
  if (options.includes('endCombatTurn'))
    candidates.push({
      action: { type: 'endCombatTurn', ...ids },
      scores: {
        avoidKnockout: Math.min(victory || 1, 1 - estimate({}).risk),
      },
    })
  const best = Math.max(0, ...candidates.map((c) => c.scores?.peak ?? 0)) || 1
  for (const c of candidates)
    if (c.scores?.peak !== undefined)
      c.scores.peak = Math.max(0, c.scores.peak / best)
  return candidates

  function advantageIn(element: TElement | null) {
    return (
      element !== null &&
      living.some((enemy) => hasElementalAdvantage(element, enemy.element))
    )
  }

  /** Vale o melhor golpe com o bônus de vantagem; sem vantagem possível, não usa. */
  function chooseElement(effectId: string) {
    if (!ELEMENTS.some(advantageIn)) return
    const [strike] = candidates
      .filter(({ action }) => upgradable.has(action))
      .sort((a, b) => (b.scores?.peak ?? 0) - (a.scores?.peak ?? 0))
    if (!strike) return
    candidates.push({
      ...strike,
      action: { type: 'activateCombatEffect', ...ids, effectId },
      scores: {
        ...strike.scores,
        peak:
          ((strike.scores?.peak ?? 0) *
            (100 + config.elementAdvantageBonusPercent)) /
          100,
      },
    })
  }

  function add(
    action: Choice,
    source: string,
    cost: TEffect['cost'],
    targets: readonly string[],
    printed: readonly TEffect[],
    ability?: TExecutableAbility,
    released = true,
    tags: readonly string[] = [],
    area = ability?.target === 'allOpponents'
  ) {
    const selection: TEventPayment = {}
    const paid = payAbility(
      player,
      source,
      cost,
      cards,
      party.rngState,
      undefined,
      { simulate: true, enemyCount: living.length, plan: { order, selection } }
    )
    if (paid.isLeft()) return
    const after = paid.value.player
    const form = ability?.channel?.releaseForm ?? ability?.form
    const strike =
      ability?.power != null &&
      (form === 'projectile' || form === 'area' || form === 'targeted')
        ? {
            form,
            ...forecastPlayer(
              after,
              ability.power,
              form === 'projectile',
              undefined,
              usedAbilityOf(ability, tags)
            ),
          }
        : undefined
    const boost = debuffBoostOf(passiveActivationsOf(after, cards))
    const amounts = printed.flatMap((e) =>
      e.activation.flatMap((a) => (a.kind === 'effectDamage' ? [a.amount] : []))
    )
    for (const targetId of area || !targets.length
      ? [undefined]
      : targets.slice(0, MAX_TARGETS)) {
      const enemies = area
        ? targets
        : living.filter((e) => e.id === targetId).map((e) => e.id)
      const self = !area && !targetId
      const ally =
        ability?.target === 'ally'
          ? fighters.find((f) => f.memberId === targetId)
          : undefined
      const recipient = ally ? party.members[ally.index].player : after
      const effects =
        self || ally
          ? printed
          : printed.map((effect) => strongerDebuff(effect, boost))
      const perspective = ally ? { ...state, memberId: ally.memberId } : state
      function project(active: readonly TEffect[]) {
        let changed = recipient
        let battle = perspective
        for (const [index, e] of active.entries()) {
          if (self || ally)
            changed = applyAbilityEffect(
              changed,
              e,
              source,
              'forecast-' + index,
              capacitiesOf(config, changed.expansions).purse,
              index
            )
          else
            battle = {
              ...battle,
              enemies: battle.enemies.map((enemy) =>
                enemies.includes(enemy.id)
                  ? applyEnemyEffect(
                      battle,
                      enemy,
                      e,
                      'forecast-' + index,
                      index,
                      config,
                      source
                    )
                  : enemy
              ),
            }
        }
        const projected = fighters.map((f) => {
          if (f === ally)
            return {
              ...f,
              ...forecastPlayer(changed, undefined, false, f.index),
            }
          return f.memberId === state.memberId
            ? { ...f, ...forecastPlayer(ally ? after : changed) }
            : f
        })
        return {
          battle,
          changed,
          forecast: combatEstimate(battle, projected, config),
        }
      }
      const base = project([])
      const next = project(effects)
      const hit = next.forecast({
        targetIds: enemies,
        amounts,
        element: ability?.element,
        strike,
      })
      let benefit =
        hit.dealt +
        Math.min(
          maxHealthOf(recipient) - recipient.health,
          next.changed.health - recipient.health
        )
      for (const enemy of living)
        benefit +=
          enemy.health -
          next.battle.enemies.find((e) => e.id === enemy.id)!.health
      // Mede separadamente ataque e resposta para que um golpe hipotético
      // letal não esconda o dano evitado pelo status.
      for (let cycle = 0; cycle < HORIZON; cycle++) {
        const active = effects.filter((e) => {
          const d = e.duration
          if (
            e.activation.some(
              (a) => a.kind === 'skipEnemyTurn' && a.count > cycle
            )
          )
            return true
          if (d.kind === 'forCombatCycles') return d.cycles > cycle
          if (d.kind === 'forOwnCombatTurns') return d.turns > cycle
          return (
            d.kind !== 'immediate' &&
            (cycle === 0 || !d.kind.startsWith('until'))
          )
        })
        if (!active.length) break
        const projected = project(active)
        const targetId = enemies[0] ?? living[0]?.id
        const response = { targetIds: enemies, amounts: [] }
        benefit +=
          projected.forecast({ targetId, outgoingOnly: true }).dealt -
          base.forecast({ targetId, outgoingOnly: true }).dealt +
          base.forecast(response).received -
          projected.forecast(response).received
      }
      if (released && hit.wins) victory = Math.max(victory, 1 - hit.risk)
      if (!released) benefit /= ability?.channel?.chargesRequired ?? 1
      for (const id of next.changed.hand.slice(recipient.hand.length))
        benefit += value(id)
      const consumed = cost.some((c) => c.kind === 'consumeSelf')
      if (consumed) benefit -= value(source)
      candidates.push({
        action: {
          ...action,
          ...(targetId !== undefined && { targetId }),
          ...(Object.keys(selection).length && { payment: selection }),
        },
        alliedFocus: enemies.length === 1 && focused(enemies[0]),
        vigorCost:
          player.vigor - (released && !ally ? next.changed : after).vigor,
        scores: {
          avoidKnockout: 1 - (released ? hit : base.forecast({})).risk,
          ...(enemies.length && benefit > 0 ? progress : {}),
          peak: benefit,
        },
      })
    }
  }
}
