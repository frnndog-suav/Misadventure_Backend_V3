import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type {
  TEditorCollection,
  TEditorCollectionSummary,
} from '@/domain/catalog/enterprise/editor-collection'
import type {
  TCardType,
  TRarity,
} from '@/domain/catalog/enterprise/value-objects/card'

/** CONTRATO FEAT-31, tipo `EditorCollectionSummary`. */
export interface TEditorCollectionSummaryHttp {
  id: string
  name: string
  description: string
  coverAssetId: string | null
  coverImageUrl: string | null
  coverThumbnailUrl: string | null
  publishedCount: number
  draftCount: number
}

/** CONTRATO FEAT-31, tipo `EditorCollection`. */
export interface TEditorCollectionHttp extends TEditorCollectionSummaryHttp {
  cardCounts: Record<TCardType, number>
  rarityCounts: Record<TRarity, number>
  tags: string[]
}

export class EditorCollectionPresenter {
  /** `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`: o backend monta a URL (REQ-230, REQ-237). */
  static toSummaryHTTP(
    summary: TEditorCollectionSummary,
    urls: TAssetUrls
  ): TEditorCollectionSummaryHttp {
    return {
      id: summary.id,
      name: summary.name,
      description: summary.description,
      coverAssetId: summary.coverAssetId,
      coverImageUrl:
        summary.coverAssetId === null ? null : urls.image(summary.coverAssetId),
      coverThumbnailUrl:
        summary.coverAssetId === null
          ? null
          : urls.thumbnail(summary.coverAssetId),
      publishedCount: summary.publishedCount,
      draftCount: summary.draftCount,
    }
  }

  static toHTTP(
    collection: TEditorCollection,
    urls: TAssetUrls
  ): TEditorCollectionHttp {
    return {
      ...EditorCollectionPresenter.toSummaryHTTP(collection, urls),
      cardCounts: { ...collection.cardCounts },
      rarityCounts: { ...collection.rarityCounts },
      tags: [...collection.tags],
    }
  }
}
