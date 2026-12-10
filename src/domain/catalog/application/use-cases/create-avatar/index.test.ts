import { beforeEach, describe, expect, it } from 'vitest'

import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryAvatarCatalog } from '../../../../../../test/repositories/in-memory-avatar-catalog'

import { CreateAvatarUseCase } from '.'

let avatars: InMemoryAvatarCatalog
let assets: InMemoryAssetCatalog
let sut: CreateAvatarUseCase

describe('CreateAvatarUseCase (REQ-209)', () => {
  beforeEach(async () => {
    avatars = new InMemoryAvatarCatalog()
    assets = new InMemoryAssetCatalog()
    await assets.save({
      id: 'red.png',
      nickname: null,
      originAlias: null,
      originId: null,
      contentType: 'image/png',
      bytes: 3,
      width: 4,
      height: 2,
    })
    sut = new CreateAvatarUseCase(avatars, assets)
  })

  it('REQ-209: cria e põe no fim da galeria', async () => {
    const result = await sut.execute({
      body: { id: 'lia', name: 'Lia', assetId: 'red.png' },
    })

    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({
      avatar: { id: 'lia', name: 'Lia', assetId: 'red.png' },
    })
    expect((await avatars.list()).map(({ id }) => id)).toEqual([
      'test-avatar-a',
      'test-avatar-b',
      'lia',
    ])
  })

  it('REQ-209: id já usado → CONTENT_ID_TAKEN com path id, nada muda', async () => {
    const result = await sut.execute({
      body: { id: 'test-avatar-a', name: 'Outro', assetId: 'red.png' },
    })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toBeInstanceOf(ContentIdTakenError)
    expect((result.value as ContentIdTakenError).details.fields).toEqual([
      {
        path: 'id',
        reason: 'idTaken',
        message: 'Já existe um avatar com este identificador.',
      },
    ])
    expect(await avatars.list()).toHaveLength(2)
  })

  it('REQ-209: asset inexistente e nome vazio → CONTENT_INVALID (vem antes do id usado)', async () => {
    const result = await sut.execute({
      body: { id: 'test-avatar-a', name: ' ', assetId: 'nope.png' },
    })

    expect(result.value).toBeInstanceOf(ContentInvalidError)
    expect((result.value as ContentInvalidError).details.fields).toEqual([
      { path: 'name', reason: 'required' },
      { path: 'assetId', reason: 'assetNotFound' },
    ])
    expect(await avatars.list()).toHaveLength(2)
  })
})
