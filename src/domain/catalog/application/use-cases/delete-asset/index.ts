import { type Either, left, right } from '@/core/error/either'
import { AssetStorage, thumbnailId } from '@/core/ports/asset-storage'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { AssetUsage } from '@/domain/catalog/application/repositories/asset-usage'
import { AssetNotFoundError } from '@/domain/catalog/application/use-cases/_errors/asset-not-found-error'
import { ContentInUseError } from '@/domain/catalog/application/use-cases/_errors/content-in-use-error'
import { ContentReferencedError } from '@/domain/catalog/application/use-cases/_errors/content-referenced-error'

export type TDeleteAssetUseCaseRequest = { assetId: string }

export type TDeleteAssetUseCaseResponse = Either<
  AssetNotFoundError | ContentInUseError | ContentReferencedError,
  null
>

/**
 * REQ-207. Ordem: asset (404 `ASSET_NOT_FOUND`), usado por save (409
 * `CONTENT_IN_USE`), citado por carta ou avatar (409 `CONTENT_REFERENCED`).
 */
export class DeleteAssetUseCase {
  constructor(
    private readonly assetStorage: AssetStorage,
    private readonly assetCatalog: AssetCatalog,
    private readonly assetUsage: AssetUsage
  ) {}

  async execute({
    assetId,
  }: TDeleteAssetUseCaseRequest): Promise<TDeleteAssetUseCaseResponse> {
    if (!(await this.assetCatalog.find(assetId))) {
      return left(new AssetNotFoundError())
    }

    const references = await this.assetUsage.findReferences(assetId)
    if (references.inSave) {
      return left(new ContentInUseError())
    }
    if (references.inContent) {
      return left(new ContentReferencedError('asset'))
    }

    await this.assetStorage.delete(assetId)
    await this.assetStorage.delete(thumbnailId(assetId))
    await this.assetCatalog.delete(assetId)

    return right(null)
  }
}
