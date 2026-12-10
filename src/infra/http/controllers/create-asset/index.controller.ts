import {
  Body,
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
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import type { TContentIssue } from '@/domain/catalog/enterprise/value-objects/content'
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
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: Record<string, unknown>
  ): Promise<TAssetHttp> {
    if (!file) throw new DomainErrorException(new AssetInvalidError())

    const origin = parseOrigin(body)
    const result = await this.uploadAsset.execute({
      bytes: file.buffer,
      origin,
    })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    return AssetPresenter.toHTTP(result.value.asset, this.env.assetUrls())
  }
}

function parseOrigin({ originAlias, originId }: Record<string, unknown>) {
  if (originAlias === undefined && originId === undefined) return undefined

  // O Multer representa partes repetidas como arrays.
  const alias = typeof originAlias === 'string' ? originAlias.trim() : ''
  const id = typeof originId === 'string' ? originId.trim() : ''
  if (alias && id) return { originAlias: alias, originId: id }

  const fields: TContentIssue[] = []
  if (!alias) fields.push({ path: 'originAlias', reason: 'invalidAssetOrigin' })
  if (!id) fields.push({ path: 'originId', reason: 'invalidAssetOrigin' })
  throw new DomainErrorException(new ContentInvalidError(fields))
}
