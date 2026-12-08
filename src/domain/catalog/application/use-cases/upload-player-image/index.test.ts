import { beforeEach, describe, expect, it } from 'vitest'

import { AssetInvalidError } from '@/domain/catalog/application/use-cases/_errors/asset-invalid-error'
import { AssetTooLargeError } from '@/domain/catalog/application/use-cases/_errors/asset-too-large-error'
import { UploadAssetUseCase } from '@/domain/catalog/application/use-cases/upload-asset'
import { makePng } from '../../../../../../test/factories/make-image'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { FixedThumbnailGenerator } from '../../../../../../test/fakes/fixed-thumbnail-generator'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { sequentialIds } from '../../../../../../test/fakes/sequential-ids'
import { Sha256Hasher } from '../../../../../../test/fakes/sha256-hasher'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryPlayerUploadsRepository } from '../../../../../../test/repositories/in-memory-player-uploads-repository'

import { UploadPlayerImageUseCase } from '.'

let storage: InMemoryAssetStorage
let assets: InMemoryAssetCatalog
let uploads: InMemoryPlayerUploadsRepository
let sut: UploadPlayerImageUseCase

describe('UploadPlayerImageUseCase', () => {
  beforeEach(() => {
    storage = new InMemoryAssetStorage()
    assets = new InMemoryAssetCatalog()
    uploads = new InMemoryPlayerUploadsRepository()
    sut = new UploadPlayerImageUseCase(
      new UploadAssetUseCase(
        storage,
        assets,
        new Sha256Hasher(),
        new FixedThumbnailGenerator()
      ),
      uploads,
      sequentialIds('uuid'),
      fixedClock()
    )
  })

  it('REQ-233: avatar válido → registro upload-<id> com o asset gravado e dono nulo', async () => {
    const bytes = makePng(4, 2, 1)

    const result = await sut.execute({ kind: 'avatar', bytes })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    const assetId = result.value.upload.assetId
    expect(result.value.upload).toEqual({
      id: 'upload-uuid-1',
      kind: 'avatar',
      assetId,
      ownerId: null,
      createdAt: fixedClock().now(),
    })
    expect(await storage.exists(assetId)).toBe(true)
    expect(await storage.exists(`thumbs/${assetId}.webp`)).toBe(true) // REQ-236
    expect(await assets.find(assetId)).not.toBeNull()
    expect(await uploads.list()).toEqual([result.value.upload])
  })

  it('REQ-234: fundo do mapa → kind mapBackground', async () => {
    const result = await sut.execute({
      kind: 'mapBackground',
      bytes: makePng(8, 8, 2),
    })

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.upload.kind).toBe('mapBackground')
  })

  it('REQ-233: dois envios geram dois registros em ordem de envio', async () => {
    await sut.execute({ kind: 'avatar', bytes: makePng(4, 2, 1) })
    await sut.execute({ kind: 'avatar', bytes: makePng(4, 2, 2) })

    expect((await uploads.list('avatar')).map(({ id }) => id)).toEqual([
      'upload-uuid-1',
      'upload-uuid-2',
    ])
  })

  it('REQ-233: texto → ASSET_INVALID e nada é registrado', async () => {
    const result = await sut.execute({
      kind: 'avatar',
      bytes: new TextEncoder().encode('não sou imagem'),
    })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toBeInstanceOf(AssetInvalidError)
    expect(await uploads.list()).toEqual([])
    expect(storage.files.size).toBe(0)
  })

  it('REQ-233: acima de 2 MB → ASSET_TOO_LARGE e nada é registrado', async () => {
    const result = await sut.execute({
      kind: 'avatar',
      bytes: makePng(4, 2, 2 * 1024 * 1024),
    })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toBeInstanceOf(AssetTooLargeError)
    expect(await uploads.list()).toEqual([])
  })
})
