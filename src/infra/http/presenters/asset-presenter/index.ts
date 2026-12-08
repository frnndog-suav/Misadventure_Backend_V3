import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type { TListedAsset } from '@/domain/catalog/application/use-cases/list-assets'

/** CONTRATO FEAT-35 e FEAT-37, tipo `Asset` e expansão de vínculos. */
export type TAssetHttp = TListedAsset & { url: string; thumbnailUrl: string }

export class AssetPresenter {
  /** `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`: o backend monta a URL, o frontend não. */
  static toHTTP(asset: TListedAsset, urls: TAssetUrls): TAssetHttp {
    return {
      ...asset,
      url: urls.image(asset.id),
      thumbnailUrl: urls.thumbnail(asset.id),
    }
  }
}
