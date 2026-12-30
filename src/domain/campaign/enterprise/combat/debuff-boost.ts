import type {
  TActivation,
  TEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'

type TDebuffBoost = Readonly<{ amount: number; cycles: number }>

/** A soma dos `enemyDebuffBoost` passivos de quem aplica o efeito (REQ-376). */
export function debuffBoostOf(passives: readonly TActivation[]): TDebuffBoost {
  return passives.reduce<TDebuffBoost>(
    (total, entry) =>
      entry.kind === 'enemyDebuffBoost'
        ? {
            amount: total.amount + entry.amount,
            cycles: total.cycles + entry.cycles,
          }
        : total,
    { amount: 0, cycles: 0 }
  )
}

function longer(duration: TEffect['duration'], cycles: number) {
  switch (duration.kind) {
    case 'forCombatCycles':
      return { ...duration, cycles: duration.cycles + cycles }
    case 'forOwnCombatTurns':
      return { ...duration, turns: duration.turns + cycles }
    default:
      return duration
  }
}

/** O efeito que vai para um inimigo: só o debuff muda, e só a redução fixa. */
export function strongerDebuff(
  effect: TEffect,
  { amount, cycles }: TDebuffBoost = { amount: 0, cycles: 0 }
): TEffect {
  if (effect.mark !== 'debuff' || (amount === 0 && cycles === 0)) return effect
  return {
    ...effect,
    duration: longer(effect.duration, cycles),
    activation: effect.activation.map((entry) =>
      entry.kind === 'modifierFlat' || entry.kind === 'enemyModifierFlat'
        ? {
            ...entry,
            changes: entry.changes.map((change) =>
              change.amount < 0
                ? { ...change, amount: change.amount - amount }
                : change
            ),
          }
        : entry
    ),
  }
}
