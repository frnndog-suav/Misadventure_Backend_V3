import { type Either, left, right } from '@/core/error/either'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import {
  AssetUsage,
  type TAssetLinkedCard,
} from '@/domain/catalog/application/repositories/asset-usage'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

export type TListedAsset = TAsset & { linkedCards?: TAssetLinkedCard[] }
export type TListAssetsUseCaseResponse = Either<
  ContentInvalidError,
  { assets: TListedAsset[] }
>

/** REQ-207: todos os assets, em ordem de `id` (a do catálogo). */
export class ListAssetsUseCase {
  constructor(
    private readonly assetCatalog: AssetCatalog,
    private readonly assetUsage: AssetUsage
  ) {}

  async execute(include?: unknown): Promise<TListAssetsUseCaseResponse> {
    if (include !== undefined && include !== 'linkedCards') {
      return left(
        new ContentInvalidError([
          {
            path: 'include',
            reason: Array.isArray(include)
              ? 'repeatedParam'
              : 'unknownFilterValue',
          },
        ])
      )
    }
    const assets = await this.assetCatalog.list()
    if (include === undefined) return right({ assets })

    const linkedCards = await this.assetUsage.listLinkedCards()
    return right({
      assets: assets.map((asset) => ({
        ...asset,
        linkedCards: linkedCards.get(asset.id) ?? [],
      })),
    })
  }
}
