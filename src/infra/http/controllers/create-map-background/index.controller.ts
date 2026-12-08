import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { AssetInvalidError } from '@/domain/catalog/application/use-cases/_errors/asset-invalid-error'
import { UPLOADED_IMAGE_NAME } from '@/domain/catalog/application/use-cases/list-catalog-avatars'
import { MAX_ASSET_BYTES } from '@/domain/catalog/application/use-cases/upload-asset'
import { UploadPlayerImageUseCase } from '@/domain/catalog/application/use-cases/upload-player-image'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  MapBackgroundPresenter,
  type TMapBackgroundHttp,
} from '../../presenters/map-background-presenter'

/** REQ-234. Não depende do laboratório; mesmas regras de upload de REQ-206. */
@Controller('player/map-backgrounds')
export class CreateMapBackgroundController {
  constructor(
    private readonly uploadPlayerImage: UploadPlayerImageUseCase,
    private readonly env: EnvService
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_ASSET_BYTES, files: 1 } })
  )
  async handle(
    @UploadedFile() file: Express.Multer.File | undefined
  ): Promise<TMapBackgroundHttp> {
    if (!file) throw new DomainErrorException(new AssetInvalidError())

    const result = await this.uploadPlayerImage.execute({
      kind: 'mapBackground',
      bytes: file.buffer,
    })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    const { upload } = result.value
    return MapBackgroundPresenter.toHTTP(
      {
        id: upload.id,
        origin: 'uploaded',
        name: UPLOADED_IMAGE_NAME,
        assetId: upload.assetId,
        ownerId: upload.ownerId,
      },
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
