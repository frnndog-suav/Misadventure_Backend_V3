import type { TElement } from '@/domain/catalog/enterprise/value-objects/card'

import type { TResolveEffectChoiceAction } from '../party-action'
import type { TSpecializationSource } from '../specializations'

export type TEffectChoiceOption = Readonly<{ optionId: string }> &
  (
    | Readonly<{ type: 'element'; element: TElement }>
    | Readonly<{ type: 'material'; cardId: string; inputs: readonly string[] }>
    | Readonly<{ type: 'eventCard'; cardId: string }>
    | Readonly<{ type: 'die'; roll: number }>
    | Readonly<{ type: 'attributeCard'; cardId: string }>
  )

/** A janela de escolha única dos efeitos (REQ-377, D-262; CONTRATO `EffectChoice`). */
export type TEffectChoice = Readonly<{
  choiceId: string
  memberId: string
  origin: Readonly<{ type: 'specialization'; effectIndex: number }> &
    TSpecializationSource
  text: string
  options: readonly TEffectChoiceOption[]
  min: number
  max: number
  /** A ordem de `optionIds` conta. */
  ordered: boolean
  canDecline: boolean
}>

export type TEffectChoiceRefusal = 'staleEffectChoice' | 'effectChoiceInvalid'

/** As opções escolhidas, na ordem do pedido; `null` = resposta fora das regras. */
export function chosenOptions(
  { options, min, max, canDecline }: TEffectChoice,
  action: TResolveEffectChoiceAction
): TEffectChoiceOption[] | null {
  if (action.decision === 'decline') return canDecline ? [] : null
  const { optionIds } = action
  if (
    optionIds.length < min ||
    optionIds.length > max ||
    new Set(optionIds).size !== optionIds.length
  )
    return null
  const chosen = optionIds.flatMap((id) =>
    options.filter(({ optionId }) => optionId === id)
  )
  return chosen.length === optionIds.length ? chosen : null
}
