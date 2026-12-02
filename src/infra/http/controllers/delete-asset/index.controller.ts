import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import { DeleteAssetUseCase } from '@/domain/catalog/application/use-cases/delete-asset'
import { DomainErrorException } from '../../errors/domain-error-exception'

@Controller('lab/content/assets/:assetId')
export class DeleteAssetController {
  constructor(private readonly deleteAsset: DeleteAssetUseCase) {}

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param('assetId') assetId: string): Promise<void> {
    const result = await this.deleteAsset.execute({ assetId })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
  }
}
