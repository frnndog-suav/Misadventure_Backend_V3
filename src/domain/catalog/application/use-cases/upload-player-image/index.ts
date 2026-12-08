import { type Either, left, right } from '@/core/error/either'
import { Clock } from '@/core/ports/clock'
import { IdGenerator } from '@/core/ports/id-generator'
import {
  PlayerUploadsRepository,
  type TPlayerUpload,
  type TPlayerUploadKind,
} from '@/domain/catalog/application/repositories/player-uploads-repository'
import type { AssetInvalidError } from '@/domain/catalog/application/use-cases/_errors/asset-invalid-error'
import type { AssetTooLargeError } from '@/domain/catalog/application/use-cases/_errors/asset-too-large-error'
import { UploadAssetUseCase } from '@/domain/catalog/application/use-cases/upload-asset'

export type TUploadPlayerImageUseCaseRequest = {
  kind: TPlayerUploadKind
  bytes: Uint8Array
}

export type TUploadPlayerImageUseCaseResponse = Either<
  AssetInvalidError | AssetTooLargeError,
  { upload: TPlayerUpload }
>

/**
 * REQ-233, REQ-234, D-186. O arquivo passa pelas regras de REQ-206 (o mesmo
 * caso de uso do laboratório) e vira um asset comum; o registro do jogador
 * (`upload-<id>`) entra no fim da lista. Cada envio gera um registro.
 */
export class UploadPlayerImageUseCase {
  constructor(
    private readonly uploadAsset: UploadAssetUseCase,
    private readonly uploads: PlayerUploadsRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock
  ) {}

  async execute({
    kind,
    bytes,
  }: TUploadPlayerImageUseCaseRequest): Promise<TUploadPlayerImageUseCaseResponse> {
    const result = await this.uploadAsset.execute({ bytes })
    if (result.isLeft()) return left(result.value)

    const upload: TPlayerUpload = {
      id: `upload-${this.ids.next().toString()}`,
      kind,
      assetId: result.value.asset.id,
      ownerId: null,
      createdAt: this.clock.now(),
    }
    await this.uploads.add(upload)
    return right({ upload })
  }
}
