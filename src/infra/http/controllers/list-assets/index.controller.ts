import { Controller, Get } from '@nestjs/common'
import { ListAssetsUseCase } from '@/domain/catalog/application/use-cases/list-assets'
import { EnvService } from '../../../env/env.service'
import {
  AssetPresenter,
  type TAssetHttp,
} from '../../presenters/asset-presenter'

@Controller('lab/content/assets')
export class ListAssetsController {
  constructor(
    private readonly listAssets: ListAssetsUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TAssetHttp[]> {
    const result = await this.listAssets.execute()
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.assets.map((asset) =>
      AssetPresenter.toHTTP(asset, publicUrl)
    )
  }
}
