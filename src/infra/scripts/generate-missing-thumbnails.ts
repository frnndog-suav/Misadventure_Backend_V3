import { AssetStorage, thumbnailId } from '@/core/ports/asset-storage'
import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'

export type TThumbnailReport = { generated: number; failed: string[] }

/**
 * REQ-238 (D-188 e). Gera a miniatura dos assets do catálogo que ainda não
 * têm, sem tocar nas existentes. Arquivo ausente ou imagem ilegível entra em
 * `failed` e não interrompe os demais.
 */
export async function generateMissingThumbnails(
  catalog: AssetCatalog,
  storage: AssetStorage,
  generator: ThumbnailGenerator
): Promise<TThumbnailReport> {
  const report: TThumbnailReport = { generated: 0, failed: [] }
  for (const { id } of await catalog.list()) {
    if (await storage.exists(thumbnailId(id))) continue
    const bytes = await storage.get(id)
    const thumbnail = bytes ? await generator.generate(bytes) : null
    if (!thumbnail) {
      report.failed.push(id)
      continue
    }
    await storage.put(thumbnailId(id), thumbnail)
    report.generated += 1
  }
  return report
}
