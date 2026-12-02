import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

/** CONTRATO FEAT-35, tipo `Asset`. */
export type TAssetHttp = TAsset & { url: string }

export class AssetPresenter {
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL, o frontend não. */
  static toHTTP(asset: TAsset, publicUrl: string): TAssetHttp {
    return {
      id: asset.id,
      url: `${publicUrl}/${asset.id}`,
      contentType: asset.contentType,
      bytes: asset.bytes,
      width: asset.width,
      height: asset.height,
    }
  }
}
