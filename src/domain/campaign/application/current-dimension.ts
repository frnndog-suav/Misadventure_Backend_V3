import type { Party } from '@/domain/campaign/enterprise/entities/party'
import type { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import type {
  TCard,
  TDimensionCard,
} from '@/domain/catalog/enterprise/value-objects/card'

export type TSummaryDimension = {
  card: TDimensionCard
  collectionName: string
}
export type TSummaryDimensions = ReadonlyMap<string, TSummaryDimension>

/**
 * A carta da dimensão em andamento; `null` no save congelado, com a sucessora
 * por preparar ou sem a carta no catálogo (REQ-300, D-230).
 */
export function currentDimensionCard(
  party: Party,
  card: TCard | null | undefined
): TDimensionCard | null {
  return party.status === 'frozen' ||
    party.lastDimensionCompletion?.next.type === 'frozen' ||
    card?.type !== 'dimension'
    ? null
    : card
}

/** Cada dimensão distinta dos saves, com o nome da coleção (D-230, D-231). */
export async function findSummaryDimensions(
  catalog: CardCatalog,
  parties: readonly Party[]
): Promise<TSummaryDimensions> {
  const dimensions = new Map<string, TSummaryDimension>()
  const ids = new Set(parties.map((party) => party.dimension.dimensionCardId))
  for (const id of ids) {
    const card = await catalog.findCard(id)
    if (card?.type !== 'dimension') continue
    const collection = await catalog.findCollection(card.collectionId)
    if (collection)
      dimensions.set(id, { card, collectionName: collection.name })
  }
  return dimensions
}

/** A dimensão que o resumo mostra e que a lista ordena (REQ-300, REQ-306). */
export function summaryDimensionOf(
  party: Party,
  dimensions: TSummaryDimensions
): TSummaryDimension | null {
  const found = dimensions.get(party.dimension.dimensionCardId)
  return found && currentDimensionCard(party, found.card) ? found : null
}
