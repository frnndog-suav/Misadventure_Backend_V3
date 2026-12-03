import type { TListedAsset } from '@/domain/catalog/application/use-cases/list-assets'

/** CONTRATO FEAT-35 e FEAT-37, tipo `Asset` e expansão de vínculos. */
export type TAssetHttp = TListedAsset & { url: string }

export class AssetPresenter {
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL, o frontend não. */
  static toHTTP(asset: TListedAsset, publicUrl: string): TAssetHttp {
    return {
      ...asset,
      url: `${publicUrl}/${asset.id}`,
    }
  }
}
