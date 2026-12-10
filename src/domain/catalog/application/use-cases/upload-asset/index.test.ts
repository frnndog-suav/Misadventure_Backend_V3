import { beforeEach, describe, expect, it } from 'vitest'

import { AssetInvalidError } from '@/domain/catalog/application/use-cases/_errors/asset-invalid-error'
import { AssetTooLargeError } from '@/domain/catalog/application/use-cases/_errors/asset-too-large-error'
import {
  makeJpeg,
  makePng,
  makeWebp,
} from '../../../../../../test/factories/make-image'
import {
  FAKE_THUMBNAIL,
  FixedThumbnailGenerator,
} from '../../../../../../test/fakes/fixed-thumbnail-generator'
import { InMemoryAssetStorage } from '../../../../../../test/fakes/in-memory-asset-storage'
import { Sha256Hasher } from '../../../../../../test/fakes/sha256-hasher'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'

import { MAX_ASSET_BYTES, UploadAssetUseCase } from '.'

let storage: InMemoryAssetStorage
let catalog: InMemoryAssetCatalog
let thumbnails: FixedThumbnailGenerator
let sut: UploadAssetUseCase
const hasher = new Sha256Hasher()

const encode = (text: string) => new TextEncoder().encode(text)

describe('UploadAssetUseCase', () => {
  beforeEach(() => {
    storage = new InMemoryAssetStorage()
    catalog = new InMemoryAssetCatalog()
    thumbnails = new FixedThumbnailGenerator()
    sut = new UploadAssetUseCase(storage, catalog, hasher, thumbnails)
  })

  it('REQ-241: preserves the entire first origin for a hash', async () => {
    const bytes = makePng(4, 2)
    const origin = { originAlias: 'Bosque', originId: 'bosque' }
    const first = await sut.execute({ bytes, origin })
    const second = await sut.execute({
      bytes,
      origin: { originAlias: 'Ruínas', originId: 'ruinas' },
    })
    expect(first.isRight()).toBe(true)
    expect(first.value).toMatchObject({ asset: origin })
    expect(second).toEqual(first)
  })

  it('REQ-206: PNG válido → id = SHA-256 + extensão, arquivo gravado e registro no catálogo', async () => {
    const bytes = makePng(4, 2, 30)

    const result = await sut.execute({ bytes })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    const id = `${hasher.sha256Hex(bytes)}.png`
    expect(result.value.asset).toEqual({
      id,
      nickname: null,
      originAlias: null,
      originId: null,
      contentType: 'image/png',
      bytes: bytes.length,
      width: 4,
      height: 2,
    })
    expect(await storage.get(id)).toEqual(bytes)
    expect(await catalog.find(id)).toEqual(result.value.asset)
  })

  it('REQ-236: asset novo → grava também a miniatura em thumbs/<id>.webp', async () => {
    const bytes = makePng(4, 2, 30)

    const result = await sut.execute({ bytes })

    if (result.isLeft()) throw new Error('esperava sucesso')
    const id = result.value.asset.id
    expect(await storage.get(`thumbs/${id}.webp`)).toEqual(FAKE_THUMBNAIL)
    expect(await storage.get(id)).toEqual(bytes)
  })

  it('REQ-236: falha ao gerar a miniatura → ASSET_INVALID, nada gravado', async () => {
    thumbnails.fail()

    const result = await sut.execute({ bytes: makePng(4, 2, 31) })

    expect(result.isLeft()).toBe(true)
    if (result.isRight()) return
    expect(result.value).toBeInstanceOf(AssetInvalidError)
    expect(catalog.items).toEqual([])
    expect(storage.files.size).toBe(0)
  })

  it('REQ-236: repetir o mesmo arquivo não gera a miniatura de novo', async () => {
    const bytes = makePng(4, 2, 32)
    await sut.execute({ bytes })
    await sut.execute({ bytes })

    expect(thumbnails.calls).toBe(1)
  })

  it('REQ-206: JPEG e WebP → extensões .jpg e .webp', async () => {
    const jpeg = await sut.execute({ bytes: makeJpeg(10, 20) })
    const webp = await sut.execute({ bytes: makeWebp(1, 1) })

    if (jpeg.isLeft() || webp.isLeft()) throw new Error('esperava sucesso')
    expect(jpeg.value.asset.id.endsWith('.jpg')).toBe(true)
    expect(webp.value.asset.id.endsWith('.webp')).toBe(true)
    expect(webp.value.asset).toMatchObject({ width: 1, height: 1 })
  })

  it('REQ-206: repetir o mesmo arquivo → mesmo asset, sem duplicar', async () => {
    const bytes = makePng(4, 2)

    const first = await sut.execute({ bytes })
    const second = await sut.execute({ bytes })

    if (first.isLeft() || second.isLeft()) throw new Error('esperava sucesso')
    expect(second.value.asset).toEqual(first.value.asset)
    expect(catalog.items).toHaveLength(1)
    expect(storage.files.size).toBe(2) // original + miniatura
  })

  it('REQ-206: repetir um arquivo catalogado cujo arquivo sumiu do armazenamento → regrava o arquivo', async () => {
    const bytes = makePng(4, 2)
    const first = await sut.execute({ bytes })
    if (first.isLeft()) throw new Error('esperava sucesso')
    storage.files.clear()

    await sut.execute({ bytes })

    expect(await storage.get(first.value.asset.id)).toEqual(bytes)
    expect(catalog.items).toHaveLength(1)
  })

  it('REQ-206: conteúdos diferentes → ids diferentes', async () => {
    const a = await sut.execute({ bytes: makePng(4, 2) })
    const b = await sut.execute({ bytes: makePng(4, 3) })

    if (a.isLeft() || b.isLeft()) throw new Error('esperava sucesso')
    expect(a.value.asset.id).not.toBe(b.value.asset.id)
  })

  it('REQ-206: texto disfarçado de .png, SVG e arquivo vazio/ausente → ASSET_INVALID, nada gravado', async () => {
    for (const bytes of [
      encode('não sou imagem'),
      encode('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      new Uint8Array(),
    ]) {
      const result = await sut.execute({ bytes })
      expect(result.isLeft()).toBe(true)
      if (result.isRight()) return
      expect(result.value).toBeInstanceOf(AssetInvalidError)
      expect(result.value.code).toBe('ASSET_INVALID')
    }
    expect(catalog.items).toEqual([])
    expect(storage.files.size).toBe(0)
  })

  it('REQ-206: acima de 2 MB → ASSET_TOO_LARGE, nada gravado; exatamente 2 MB passa', async () => {
    const limit = makePng(4, 2, MAX_ASSET_BYTES - makePng(4, 2).length)
    expect(limit.length).toBe(MAX_ASSET_BYTES)

    const ok = await sut.execute({ bytes: limit })
    expect(ok.isRight()).toBe(true)

    catalog.items = []
    storage.files.clear()
    const big = await sut.execute({
      bytes: makePng(4, 2, MAX_ASSET_BYTES - makePng(4, 2).length + 1),
    })

    expect(big.isLeft()).toBe(true)
    if (big.isRight()) return
    expect(big.value).toBeInstanceOf(AssetTooLargeError)
    expect(big.value.code).toBe('ASSET_TOO_LARGE')
    expect(catalog.items).toEqual([])
    expect(storage.files.size).toBe(0)
  })
})
