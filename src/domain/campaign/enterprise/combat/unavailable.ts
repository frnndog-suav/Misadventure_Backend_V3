import type { RngState } from '@/core/rng/seeded-rng'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import type { TCost } from '@/domain/catalog/enterprise/value-objects/effect'

import { quantityOf } from '../effect-payment'
import { describeHandPayment } from '../effect-payment/hand-payment'
import type { TPlayerState } from '../entities/party-member'
import { payAbility } from './payment'

/** REQ-311: motivos de `unavailableOptions` que não dependem do custo. */
export const UNAVAILABLE_REASONS = {
  preparationOver: 'A preparação deste turno já acabou.',
  noAttacks: 'Sem ataques neste turno.',
  broken: 'Equipamento quebrado.',
  nullified: 'Anulada por um efeito.',
  ownerRestricted: 'Exige uma classe ou especialização ativa.',
  alreadyUsed: 'Já usada neste turno.',
  effectUsedInTurn: 'Já usado neste turno.',
  effectUsedInCombat: 'Já usado neste combate.',
  alreadyActive: 'Já está ativa.',
  noKnockedOutAlly: 'Nenhum aliado nocauteado.',
  noAlly: 'Nenhum aliado para escolher.',
  enemyDefeated: 'Este inimigo já foi derrotado.',
} as const

const BELOW_MINIMUM = 'Não atinge o mínimo do custo.'

export const peakReason = (required: number) =>
  `Precisa de ${required} de Pico.`

export const cooldownReason = (cycles: number) =>
  `Em recarga: ${cycles} ${cycles === 1 ? 'ciclo' : 'ciclos'}.`

export const missingReason = (amount: number, resource: string) =>
  `${amount === 1 ? 'Falta' : 'Faltam'} ${amount} de ${resource}.`

/** `player` já vem descontado dos custos anteriores. */
function shortageReason(
  cost: TCost,
  player: TPlayerState,
  cards: ReadonlyMap<string, TCard>,
  enemyCount: number
): string {
  const resource = (
    field: 'vigor' | 'gold' | 'health',
    name: string,
    quantity: Extract<TCost, { kind: 'spendVigor' }>['amount']
  ) => {
    const amount = quantityOf(quantity, player, cards, enemyCount, true)
    if (amount === null) return BELOW_MINIMUM
    // Só o Vigor recusa um custo 0 (com Vigor 0).
    return amount === 0
      ? 'Sem Vigor.'
      : missingReason(amount - player[field], name)
  }
  switch (cost.kind) {
    case 'spendVigor':
      return resource('vigor', 'Vigor', cost.amount)
    case 'payGold':
      return resource('gold', 'ouro', cost.amount)
    case 'donateLife':
      return resource('health', 'vida', cost.amount)
    case 'discardFromHand': {
      const described = describeHandPayment([{ ...cost, random: false }])
      return described
        ? `Precisa de ${described.text.replace(/^Escolha |\.$/g, '')} na mão.`
        : BELOW_MINIMUM
    }
    case 'abandonEquipment':
      return `Precisa de ${cost.count} ${cost.count === 1 ? 'equipamento' : 'equipamentos'} em uso.`
    case 'offerResources': {
      const count = cost.requirements.reduce((sum, r) => sum + r.count, 0)
      return `Precisa de ${count} ${count === 1 ? 'recurso' : 'recursos'} do inventário.`
    }
    case 'reducePeak':
      return 'Pico insuficiente.'
    case 'consumeSelf':
    case 'discardWholeHand':
    case 'discardHandDownTo':
    case 'manipulateAttributeCards':
      return BELOW_MINIMUM
    default: {
      const _exhaustive: never = cost
      return _exhaustive
    }
  }
}

/**
 * REQ-311: o primeiro custo que não cabe, na ordem da carta, achado por
 * simulação com a própria regra de pagamento (D-233 b). Se todos cabem sem as
 * restrições, só elas impedem. Chamada apenas para um custo já recusado.
 */
export function costBlockReason(
  player: TPlayerState,
  cardId: string,
  costs: readonly TCost[],
  cards: ReadonlyMap<string, TCard>,
  rngState: RngState,
  enemyCount: number
): string {
  let paidSoFar = player
  for (const [index, cost] of costs.entries()) {
    const paid = payAbility(
      player,
      cardId,
      costs.slice(0, index + 1),
      cards,
      rngState,
      undefined,
      { simulate: true, enemyCount, respectRestrictions: false }
    )
    if (paid.isLeft()) return shortageReason(cost, paidSoFar, cards, enemyCount)
    paidSoFar = paid.value.player
  }
  return 'Pagamento proibido por um efeito.'
}
