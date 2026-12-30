import { hasElementalAdvantage } from '../combat'
import type { TEffectChoice } from '../effect-choice'
import type { Party } from '../entities/party'
import type { TResolveEffectChoiceAction } from '../party-action'

/** O ajudante responde na hora e nunca deixa a janela aberta (REQ-379). */
export function aiEffectChoice(
  party: Party,
  { choiceId, options }: TEffectChoice
): TResolveEffectChoiceAction {
  const command = { type: 'resolveEffectChoice' as const, choiceId }
  const enemies = (party.combatSnapshot().combat?.enemies ?? []).filter(
    ({ health }) => health > 0
  )
  const best = options.find(
    (option) =>
      option.type === 'element' &&
      enemies.some((enemy) =>
        hasElementalAdvantage(option.element, enemy.element)
      )
  )
  return best
    ? { ...command, decision: 'choose', optionIds: [best.optionId] }
    : { ...command, decision: 'decline' }
}
