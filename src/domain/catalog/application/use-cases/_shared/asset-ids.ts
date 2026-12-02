import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'

/**
 * Ids dos assets existentes, para conferir `artAssetId` (REQ-208). Sem
 * catálogo de assets o caso de uso não confere a arte (`undefined`).
 */
export async function loadAssetIds(
  assetCatalog: AssetCatalog | undefined
): Promise<ReadonlySet<string> | undefined> {
  if (!assetCatalog) return undefined
  return new Set((await assetCatalog.list()).map((asset) => asset.id))
}
