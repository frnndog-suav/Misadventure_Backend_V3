import type {
  TCardArt,
  TDimensionCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TAssetUrls } from '@/infra/assets/asset-urls'

/** CONTRATO FEAT-48, tipo `CatalogDimension`. */
export interface TCatalogDimensionHttp {
  dimensionCardId: string
  name: string
  collectionId: string
  collectionName: string
  releaseOrder: number
  imageUrl: string | null
  thumbnailUrl: string | null
}

export class CatalogDimensionPresenter {
  static toHTTP(
    {
      dimension,
      collectionName,
    }: { dimension: TDimensionCard & TCardArt; collectionName: string },
    urls: TAssetUrls
  ): TCatalogDimensionHttp {
    const artAssetId = dimension.artAssetId ?? null
    return {
      dimensionCardId: dimension.id,
      name: dimension.name,
      collectionId: dimension.collectionId,
      collectionName,
      releaseOrder: dimension.releaseOrder,
      imageUrl: artAssetId === null ? null : urls.image(artAssetId),
      thumbnailUrl: artAssetId === null ? null : urls.thumbnail(artAssetId),
    }
  }
}
