import { type Either, left, right } from '@/core/error/either'
import { AssetStorage, thumbnailId } from '@/core/ports/asset-storage'
import { ContentHasher } from '@/core/ports/content-hasher'
import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { AssetInvalidError } from '@/domain/catalog/application/use-cases/_errors/asset-invalid-error'
import { AssetTooLargeError } from '@/domain/catalog/application/use-cases/_errors/asset-too-large-error'
import {
  assetExtension,
  readImageHeader,
  type TAsset,
} from '@/domain/catalog/enterprise/asset-header'

/** Limite do upload (CONTRATO FEAT-35, D-170): 2 MB. */
export const MAX_ASSET_BYTES = 2 * 1024 * 1024

export type TUploadAssetUseCaseRequest = {
  bytes: Uint8Array
  origin?: { originAlias: string; originId: string }
}

export type TUploadAssetUseCaseResponse = Either<
  AssetInvalidError | AssetTooLargeError,
  { asset: TAsset }
>

/**
 * REQ-206. Ordem: acima do limite (`ASSET_TOO_LARGE`), tipo e dimensões pelos
 * *magic bytes* (`ASSET_INVALID`), id = SHA-256 + extensão. O mesmo arquivo
 * devolve o mesmo asset, sem duplicar. REQ-236 (D-188 c): asset novo gera a
 * miniatura antes de gravar; se ela não sai, `ASSET_INVALID` e nada é gravado.
 */
export class UploadAssetUseCase {
  constructor(
    private readonly assetStorage: AssetStorage,
    private readonly assetCatalog: AssetCatalog,
    private readonly contentHasher: ContentHasher,
    private readonly thumbnailGenerator: ThumbnailGenerator
  ) {}

  async execute({
    bytes,
    origin,
  }: TUploadAssetUseCaseRequest): Promise<TUploadAssetUseCaseResponse> {
    if (bytes.length > MAX_ASSET_BYTES) {
      return left(new AssetTooLargeError())
    }

    const header = readImageHeader(bytes)
    if (!header) {
      return left(new AssetInvalidError())
    }

    const id = `${this.contentHasher.sha256Hex(bytes)}.${assetExtension(header.contentType)}`
    const existing = await this.assetCatalog.find(id)
    if (existing) {
      if (!(await this.assetStorage.exists(id))) {
        await this.assetStorage.put(id, bytes)
      }
      return right({ asset: existing })
    }

    const asset: TAsset = {
      id,
      nickname: null,
      originAlias: origin?.originAlias ?? null,
      originId: origin?.originId ?? null,
      contentType: header.contentType,
      bytes: bytes.length,
      width: header.width,
      height: header.height,
    }
    const thumbnail = await this.thumbnailGenerator.generate(bytes)
    if (!thumbnail) {
      return left(new AssetInvalidError())
    }
    await this.assetStorage.put(id, bytes)
    await this.assetStorage.put(thumbnailId(id), thumbnail)
    return right({ asset: await this.assetCatalog.save(asset) })
  }
}
