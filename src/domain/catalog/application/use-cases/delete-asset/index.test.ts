import { beforeEach, describe, expect, it } from 'vitest'

import { AssetNotFoundError } from '@/domain/catalog/application/use-cases/_errors/asset-not-found-error'
import { ContentInUseError } from '@/domain/catalog/application/use-cases/_errors/content-in-use-error'
import { ContentReferencedError } from '@/domain/catalog/application/use-cases/_errors/content-referenced-error'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { InMemoryAssetUsage } from '../../../../../../test/fakes/in-memory-asset-usage'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'

import { DeleteAssetUseCase } from '.'

let storage: InMemoryAssetStorage
let catalog: InMemoryAssetCatalog
let usage: InMemoryAssetUsage
let sut: DeleteAssetUseCase

describe('DeleteAssetUseCase', () => {
  beforeEach(async () => {
    storage = new InMemoryAssetStorage()
    catalog = new InMemoryAssetCatalog()
    usage = new InMemoryAssetUsage()
    await catalog.save({
      id: 'red.png',
      nickname: null,
      originAlias: null,
      originId: null,
      contentType: 'image/png',
      bytes: 3,
      width: 4,
      height: 2,
    })
    await storage.put('red.png', new Uint8Array([1, 2, 3]))
    await storage.put('thumbs/red.png.webp', new Uint8Array([4]))
    sut = new DeleteAssetUseCase(storage, catalog, usage)
  })

  it('REQ-207: asset sem uso → removido do catálogo e do armazenamento', async () => {
    const result = await sut.execute({ assetId: 'red.png' })

    expect(result.isRight()).toBe(true)
    expect(await catalog.find('red.png')).toBeNull()
    expect(await storage.exists('red.png')).toBe(false)
  })

  it('REQ-236: remove também a miniatura', async () => {
    await sut.execute({ assetId: 'red.png' })

    expect(storage.files.size).toBe(0)
  })

  it('REQ-207: inexistente → ASSET_NOT_FOUND', async () => {
    const result = await sut.execute({ assetId: 'nope.png' })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(AssetNotFoundError)
    expect(result.value.code).toBe('ASSET_NOT_FOUND')
    expect(result.value.message).toBe('Imagem não encontrada.')
  })

  it('REQ-207: citado por carta ou avatar → CONTENT_REFERENCED com a mensagem de imagem, nada muda', async () => {
    usage.inContent.add('red.png')

    const result = await sut.execute({ assetId: 'red.png' })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(ContentReferencedError)
    expect(result.value.message).toBe(
      'Esta imagem é usada por uma carta ou avatar e não pode ser apagada.'
    )
    expect(await catalog.find('red.png')).not.toBeNull()
    expect(await storage.exists('red.png')).toBe(true)
  })

  it('REQ-207: usado por um save → CONTENT_IN_USE, que vem antes de CONTENT_REFERENCED', async () => {
    usage.inSave.add('red.png')
    usage.inContent.add('red.png')

    const result = await sut.execute({ assetId: 'red.png' })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(ContentInUseError)
    expect(await storage.exists('red.png')).toBe(true)
  })
})
