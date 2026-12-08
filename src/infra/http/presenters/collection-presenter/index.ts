import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type { TCollectionSummary } from '@/domain/catalog/application/use-cases/list-collections'
import type { TCardType } from '@/domain/catalog/enterprise/value-objects/card'

/** CONTRATO FEAT-04, tipo `CollectionSummary`. */
export interface TCollectionSummaryHttp {
  id: string
  name: string
  coverAssetId: string | null
  coverImageUrl: string | null
  coverThumbnailUrl: string | null
  cardCounts: Record<TCardType, number>
}

export class CollectionPresenter {
  /** `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`: o backend monta a URL (REQ-230, REQ-237). */
  static toHTTP(
    summary: TCollectionSummary,
    urls: TAssetUrls
  ): TCollectionSummaryHttp {
    return {
      id: summary.id,
      name: summary.name,
      coverAssetId: summary.coverAssetId,
      coverImageUrl:
        summary.coverAssetId === null ? null : urls.image(summary.coverAssetId),
      coverThumbnailUrl:
        summary.coverAssetId === null
          ? null
          : urls.thumbnail(summary.coverAssetId),
      cardCounts: { ...summary.cardCounts },
    }
  }
}
