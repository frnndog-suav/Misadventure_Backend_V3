import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

/** Metadados dos assets (D-168; `CONTENT_DIR/assets.json` no infra). */
export abstract class AssetCatalog {
  /** Em ordem de `id`. */
  abstract list(): Promise<TAsset[]>
  abstract find(id: string): Promise<TAsset | null>
  /** Registra um hash novo ou devolve o registro existente com seus metadados. */
  abstract save(asset: TAsset): Promise<TAsset>
  abstract updateNickname(
    id: string,
    nickname: string | null
  ): Promise<TAsset | null>
  abstract delete(id: string): Promise<void>
}
