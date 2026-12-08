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
import { MAX_ASSET_BYTES } from '@/domain/catalog/application/use-cases/upload-asset'
import { UPLOADED_IMAGE_NAME } from '@/domain/catalog/application/use-cases/list-catalog-avatars'
import { UploadPlayerImageUseCase } from '@/domain/catalog/application/use-cases/upload-player-image'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  AvatarPresenter,
  type TAvatarOptionHttp,
} from '../../presenters/avatar-presenter'

/** REQ-233. Não depende do laboratório; mesmas regras de upload de REQ-206. */
@Controller('player/avatars')
export class CreatePlayerAvatarController {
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
  ): Promise<TAvatarOptionHttp> {
    if (!file) throw new DomainErrorException(new AssetInvalidError())

    const result = await this.uploadPlayerImage.execute({
      kind: 'avatar',
      bytes: file.buffer,
    })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    const { upload } = result.value
    return AvatarPresenter.fromCatalog(
      {
        id: upload.id,
        name: UPLOADED_IMAGE_NAME,
        assetId: upload.assetId,
        origin: 'uploaded',
        ownerId: upload.ownerId,
      },
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
