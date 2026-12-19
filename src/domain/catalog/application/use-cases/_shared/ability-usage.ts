import {
  abilityUses,
  type TAbilityUse,
} from '@/domain/catalog/enterprise/ability-references'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import type { TAbilityUsage } from '@/domain/catalog/enterprise/value-objects/library-ability'
import type { TContentReader } from '@/domain/catalog/application/repositories/content-store'
import { loadAllCards } from '@/domain/catalog/application/use-cases/_shared/all-cards'

/** Uma citação à habilidade: o item do `usedBy` e a carta que cita. */
export type TAbilityUsageEntry = Readonly<{ usage: TAbilityUsage; card: TCard }>

function cardName(card: TCard): string {
  return 'title' in card ? card.title : card.name
}

function toUsage(card: TCard, use: TAbilityUse): TAbilityUsage {
  return use.enchantment
    ? {
        kind: 'blacksmithEnchantment',
        collectionId: card.collectionId,
        cardId: card.id,
        name: use.enchantment.name,
        enchantmentId: use.enchantment.id,
      }
    : {
        kind: 'card',
        collectionId: card.collectionId,
        cardId: card.id,
        name: cardName(card),
      }
}

/**
 * REQ-262: quem usa cada habilidade da lista (cartas de qualquer status e
 * encantamentos do ferreiro), por id da habilidade. Cada lista sai ordenada
 * por carta e depois por encantamento.
 */
export async function loadAbilityUsages(
  contentStore: TContentReader
): Promise<Map<string, TAbilityUsageEntry[]>> {
  return indexAbilityUsages(await loadAllCards(contentStore))
}

export function indexAbilityUsages(cards: readonly { card: TCard }[]) {
  const usages = new Map<string, TAbilityUsageEntry[]>()
  for (const { card } of cards) {
    for (const use of abilityUses(card)) {
      const list = usages.get(use.abilityId) ?? []
      list.push({ usage: toUsage(card, use), card })
      usages.set(use.abilityId, list)
    }
  }
  for (const list of usages.values()) {
    list.sort((a, b) =>
      a.usage.cardId === b.usage.cardId
        ? (a.usage.enchantmentId ?? '').localeCompare(
            b.usage.enchantmentId ?? ''
          )
        : a.usage.cardId < b.usage.cardId
          ? -1
          : 1
    )
  }
  return usages
}
