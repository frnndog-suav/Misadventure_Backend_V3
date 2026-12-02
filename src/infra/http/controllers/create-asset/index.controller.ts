import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import {
  MAX_ASSET_BYTES,
  UploadAssetUseCase,
} from '@/domain/catalog/application/use-cases/upload-asset'
import { AssetInvalidError } from '@/domain/catalog/application/use-cases/_errors/asset-invalid-error'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  AssetPresenter,
  type TAssetHttp,
} from '../../presenters/asset-presenter'

@Controller('lab/content/assets')
export class CreateAssetController {
  constructor(
    private readonly uploadAsset: UploadAssetUseCase,
    private readonly env: EnvService
  ) {}

  // D-171: sem `storage`/`dest` o multer guarda em memória; o limite fica no
  // próprio multer (o filtro traduz o estouro para 413 ASSET_TOO_LARGE).
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_ASSET_BYTES, files: 1 } })
  )
  async handle(
    @UploadedFile() file: Express.Multer.File | undefined
  ): Promise<TAssetHttp> {
    if (!file) throw new DomainErrorException(new AssetInvalidError())

    const result = await this.uploadAsset.execute({ bytes: file.buffer })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    return AssetPresenter.toHTTP(
      result.value.asset,
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
