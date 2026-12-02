import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

/** Metadados dos assets (D-168; `CONTENT_DIR/assets.json` no infra). */
export abstract class AssetCatalog {
  /** Em ordem de `id`. */
  abstract list(): Promise<TAsset[]>
  abstract find(id: string): Promise<TAsset | null>
  abstract save(asset: TAsset): Promise<void>
  abstract delete(id: string): Promise<void>
}
