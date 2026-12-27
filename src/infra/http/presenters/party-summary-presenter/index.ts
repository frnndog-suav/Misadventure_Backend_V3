import type {
  Party,
  TPartyStatus,
} from '@/domain/campaign/enterprise/entities/party'
import type { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import type { TDimensionCard } from '@/domain/catalog/enterprise/value-objects/card'
import { currentDimensionCard } from '../party-presenter'

/** CONTRATO FEAT-05, tipo `PartySummary`. */
export interface TPartySummaryHttp {
  id: string
  name: string
  status: TPartyStatus
  characterNames: string[]
  createdAt: string
  savedAt: string
  currentDimension: {
    dimensionCardId: string
    name: string
    collectionId: string
    collectionName: string
    round: number
    playTimeSeconds: number
  } | null
  completedDimensionCount: number
}

export type TSummaryDimensions = ReadonlyMap<
  string,
  { card: TDimensionCard; collectionName: string }
>

/** D-230: só as dimensões e coleções dos saves da página. */
export async function findSummaryDimensions(
  catalog: CardCatalog,
  parties: readonly Party[]
): Promise<TSummaryDimensions> {
  const dimensions = new Map<
    string,
    { card: TDimensionCard; collectionName: string }
  >()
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

export class PartySummaryPresenter {
  static toHTTP(
    party: Party,
    dimensions: TSummaryDimensions
  ): TPartySummaryHttp {
    const found = dimensions.get(party.dimension.dimensionCardId)
    const card = currentDimensionCard(party, found?.card)
    return {
      id: party.id.toString(),
      name: party.name,
      status: party.status,
      characterNames: party.members.map((member) => member.characterName),
      createdAt: party.createdAt.toISOString(),
      savedAt: party.savedAt.toISOString(),
      currentDimension:
        found && card
          ? {
              dimensionCardId: card.id,
              name: card.name,
              collectionId: card.collectionId,
              collectionName: found.collectionName,
              round: party.turn.round,
              playTimeSeconds: party.playTimeSeconds,
            }
          : null,
      completedDimensionCount: party.completedDimensions.length,
    }
  }
}

/** CONTRATO FEAT-05, tipo `PartyPage` (aditivo de saves paginados). */
export interface TPartyPageHttp {
  items: TPartySummaryHttp[]
  total: number
  page: number
  pageSize: 10 | 25 | 50
}

export class PartyPagePresenter {
  static toHTTP(
    page: {
      parties: Party[]
      total: number
      page: number
      pageSize: 10 | 25 | 50
    },
    dimensions: TSummaryDimensions
  ): TPartyPageHttp {
    return {
      items: page.parties.map((party) =>
        PartySummaryPresenter.toHTTP(party, dimensions)
      ),
      total: page.total,
      page: page.page,
      pageSize: page.pageSize,
    }
  }
}
