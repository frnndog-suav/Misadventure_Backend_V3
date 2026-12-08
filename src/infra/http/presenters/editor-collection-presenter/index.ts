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
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL (REQ-230). */
  static toSummaryHTTP(
    summary: TEditorCollectionSummary,
    publicUrl: string
  ): TEditorCollectionSummaryHttp {
    return {
      id: summary.id,
      name: summary.name,
      description: summary.description,
      coverAssetId: summary.coverAssetId,
      coverImageUrl:
        summary.coverAssetId === null
          ? null
          : `${publicUrl}/${summary.coverAssetId}`,
      publishedCount: summary.publishedCount,
      draftCount: summary.draftCount,
    }
  }

  static toHTTP(
    collection: TEditorCollection,
    publicUrl: string
  ): TEditorCollectionHttp {
    return {
      ...EditorCollectionPresenter.toSummaryHTTP(collection, publicUrl),
      cardCounts: { ...collection.cardCounts },
      rarityCounts: { ...collection.rarityCounts },
      tags: [...collection.tags],
    }
  }
}
