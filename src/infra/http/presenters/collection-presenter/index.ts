import type { TCollectionSummary } from '@/domain/catalog/application/use-cases/list-collections'
import type { TCardType } from '@/domain/catalog/enterprise/value-objects/card'

/** CONTRATO FEAT-04, tipo `CollectionSummary`. */
export interface TCollectionSummaryHttp {
  id: string
  name: string
  coverAssetId: string | null
  coverImageUrl: string | null
  cardCounts: Record<TCardType, number>
}

export class CollectionPresenter {
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL (REQ-230). */
  static toHTTP(
    summary: TCollectionSummary,
    publicUrl: string
  ): TCollectionSummaryHttp {
    return {
      id: summary.id,
      name: summary.name,
      coverAssetId: summary.coverAssetId,
      coverImageUrl:
        summary.coverAssetId === null
          ? null
          : `${publicUrl}/${summary.coverAssetId}`,
      cardCounts: { ...summary.cardCounts },
    }
  }
}
