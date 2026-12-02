import { type Either, right } from '@/core/error/either'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

export type TListAssetsUseCaseResponse = Either<never, { assets: TAsset[] }>

/** REQ-207: todos os assets, em ordem de `id` (a do catálogo). */
export class ListAssetsUseCase {
  constructor(private readonly assetCatalog: AssetCatalog) {}

  async execute(): Promise<TListAssetsUseCaseResponse> {
    return right({ assets: await this.assetCatalog.list() })
  }
}
