import {
  summaryDimensionOf,
  type TSummaryDimensions,
} from '@/domain/campaign/application/current-dimension'
import type { TPartyPageSize } from '@/domain/campaign/application/use-cases/list-parties'
import type {
  Party,
  TPartyStatus,
} from '@/domain/campaign/enterprise/entities/party'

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

export class PartySummaryPresenter {
  static toHTTP(
    party: Party,
    dimensions: TSummaryDimensions
  ): TPartySummaryHttp {
    const current = summaryDimensionOf(party, dimensions)
    return {
      id: party.id.toString(),
      name: party.name,
      status: party.status,
      characterNames: party.members.map((member) => member.characterName),
      createdAt: party.createdAt.toISOString(),
      savedAt: party.savedAt.toISOString(),
      currentDimension: current && {
        dimensionCardId: current.card.id,
        name: current.card.name,
        collectionId: current.card.collectionId,
        collectionName: current.collectionName,
        round: party.turn.round,
        playTimeSeconds: party.playTimeSeconds,
      },
      completedDimensionCount: party.completedDimensions.length,
    }
  }
}

/** CONTRATO FEAT-05, tipo `PartyPage` (aditivo de saves paginados). */
export interface TPartyPageHttp {
  items: TPartySummaryHttp[]
  total: number
  page: number
  pageSize: TPartyPageSize
}

export class PartyPagePresenter {
  static toHTTP(
    page: {
      parties: Party[]
      total: number
      page: number
      pageSize: TPartyPageSize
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
