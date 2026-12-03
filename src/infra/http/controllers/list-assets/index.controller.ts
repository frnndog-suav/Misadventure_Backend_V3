import { Controller, Get, Query } from '@nestjs/common'
import { ListAssetsUseCase } from '@/domain/catalog/application/use-cases/list-assets'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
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
  async handle(@Query('include') include: unknown): Promise<TAssetHttp[]> {
    const result = await this.listAssets.execute(include)
    if (result.isLeft()) throw new DomainErrorException(result.value)
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.assets.map((asset) =>
      AssetPresenter.toHTTP(asset, publicUrl)
    )
  }
}
