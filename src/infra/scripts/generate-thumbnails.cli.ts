import { FileAssetCatalog, loadAssets } from '../assets/file-asset-catalog'
import { FileAssetStorage } from '../assets/file-asset-storage'
import { SharpThumbnailGenerator } from '../assets/sharp-thumbnail-generator'
import { generateMissingThumbnails } from './generate-missing-thumbnails'

/**
 * `npm run assets:thumbnails` (REQ-238): gera as miniaturas que faltam em
 * `CONTENT_DIR` (padrão `content`) e informa quantas gerou e quais falharam.
 * Código de saída 1 quando alguma falha.
 */
async function main(): Promise<void> {
  const root = process.env.CONTENT_DIR ?? 'content'
  const loaded = await loadAssets(root)
  if (!loaded.ok) {
    process.stderr.write(
      `assets.json inválido:\n${loaded.problems.map(({ message }) => `- ${message}`).join('\n')}\n`
    )
    process.exitCode = 1
    return
  }

  const report = await generateMissingThumbnails(
    new FileAssetCatalog(root, loaded.assets),
    new FileAssetStorage(root),
    new SharpThumbnailGenerator()
  )
  process.stdout.write(`Miniaturas geradas: ${report.generated}.\n`)
  if (report.failed.length > 0) {
    process.stderr.write(
      `Falharam (${report.failed.length}):\n${report.failed.map((id) => `- ${id}`).join('\n')}\n`
    )
    process.exitCode = 1
  }
}

void main()
