import { type Either, left, right } from '@/core/error/either'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { AssetNotFoundError } from '@/domain/catalog/application/use-cases/_errors/asset-not-found-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import type { TAsset } from '@/domain/catalog/enterprise/asset-header'
import { isRecord } from '@/domain/catalog/enterprise/value-objects/content'

export class UpdateAssetNicknameUseCase {
  constructor(private readonly assetCatalog: AssetCatalog) {}

  async execute({
    assetId,
    body,
  }: {
    assetId: string
    body: unknown
  }): Promise<Either<ContentInvalidError | AssetNotFoundError, TAsset>> {
    const raw = isRecord(body) ? body.nickname : undefined
    const nickname = typeof raw === 'string' ? raw.trim() : raw
    if (
      nickname !== null &&
      (typeof nickname !== 'string' ||
        nickname.length === 0 ||
        [...nickname].length > 80)
    ) {
      return left(
        new ContentInvalidError([
          { path: 'nickname', reason: 'invalidNickname' },
        ])
      )
    }

    const asset = await this.assetCatalog.updateNickname(assetId, nickname)
    return asset ? right(asset) : left(new AssetNotFoundError())
  }
}
