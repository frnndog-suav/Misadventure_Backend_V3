import { Body, Controller, Param, Patch } from '@nestjs/common'
import { UpdateAssetNicknameUseCase } from '@/domain/catalog/application/use-cases/update-asset-nickname'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  AssetPresenter,
  type TAssetHttp,
} from '../../presenters/asset-presenter'

@Controller('lab/content/assets/:assetId')
export class UpdateAssetNicknameController {
  constructor(
    private readonly updateAssetNickname: UpdateAssetNicknameUseCase,
    private readonly env: EnvService
  ) {}

  @Patch()
  async handle(
    @Param('assetId') assetId: string,
    @Body() body: unknown
  ): Promise<TAssetHttp> {
    const result = await this.updateAssetNickname.execute({ assetId, body })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    return AssetPresenter.toHTTP(
      result.value,
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
