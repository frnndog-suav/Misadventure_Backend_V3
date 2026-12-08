import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type { TMapBackground } from '@/domain/catalog/application/use-cases/list-map-backgrounds'

/** CONTRATO FEAT-39, tipo `MapBackgroundOption`. */
export type TMapBackgroundHttp = {
  id: string
  origin: 'collectionCover' | 'uploaded'
  name: string
  imageUrl: string
  thumbnailUrl: string
  ownerId: string | null
}

export class MapBackgroundPresenter {
  /** `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`: o backend monta a URL. */
  static toHTTP(
    { id, origin, name, assetId, ownerId }: TMapBackground,
    urls: TAssetUrls
  ): TMapBackgroundHttp {
    return {
      id,
      origin,
      name,
      imageUrl: urls.image(assetId),
      thumbnailUrl: urls.thumbnail(assetId),
      ownerId,
    }
  }
}
