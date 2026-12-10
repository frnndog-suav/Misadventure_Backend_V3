import { beforeEach, describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import { AvatarNotFoundError } from '@/domain/catalog/application/use-cases/_errors/avatar-not-found-error'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInUseError } from '@/domain/catalog/application/use-cases/_errors/content-in-use-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'
import { InMemoryAvatarCatalog } from '../../../../../../test/repositories/in-memory-avatar-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

import { ReplaceAvatarUseCase } from '.'

let avatars: InMemoryAvatarCatalog
let assets: InMemoryAssetCatalog
let parties: InMemoryPartiesRepository
let sut: ReplaceAvatarUseCase

async function useAvatar(avatarId: string): Promise<void> {
  const host = PartyMember.create(
    {
      characterName: 'Ana',
      kind: 'human',
      avatarId,
      player: makePlayerState(),
    },
    new UniqueEntityID('member-1')
  )
  await parties.create(makeParty({ members: [host] }))
}

describe('ReplaceAvatarUseCase (REQ-209)', () => {
  beforeEach(async () => {
    avatars = new InMemoryAvatarCatalog()
    assets = new InMemoryAssetCatalog()
    parties = new InMemoryPartiesRepository()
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
    sut = new ReplaceAvatarUseCase(avatars, assets, parties)
  })

  it('REQ-209: troca nome, imagem e id, na mesma posição', async () => {
    const result = await sut.execute({
      avatarId: 'test-avatar-a',
      body: { id: 'lia', name: 'Lia', assetId: 'red.png' },
    })

    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({
      avatar: { id: 'lia', name: 'Lia', assetId: 'red.png' },
    })
    expect(await avatars.list()).toEqual([
      { id: 'lia', name: 'Lia', assetId: 'red.png' },
      { id: 'test-avatar-b', name: 'Avatar B', assetId: null },
    ])
  })

  it('REQ-209: avatar inexistente → AVATAR_NOT_FOUND (vem antes da validação)', async () => {
    const result = await sut.execute({ avatarId: 'nope', body: 3 })
    expect(result.value).toBeInstanceOf(AvatarNotFoundError)
  })

  it('REQ-209: corpo inválido → CONTENT_INVALID, nada muda', async () => {
    const result = await sut.execute({
      avatarId: 'test-avatar-a',
      body: { id: 'test-avatar-a', name: '', assetId: 'nope.png' },
    })

    expect(result.value).toBeInstanceOf(ContentInvalidError)
    expect((await avatars.find('test-avatar-a'))?.name).toBe('Avatar A')
  })

  it('REQ-209: id novo já usado por outro avatar → CONTENT_ID_TAKEN', async () => {
    const result = await sut.execute({
      avatarId: 'test-avatar-a',
      body: { id: 'test-avatar-b', name: 'X', assetId: 'red.png' },
    })

    expect(result.value).toBeInstanceOf(ContentIdTakenError)
    expect((result.value as ContentIdTakenError).details.fields).toEqual([
      {
        path: 'id',
        reason: 'idTaken',
        message: 'Já existe um avatar com este identificador.',
      },
    ])
  })

  it('REQ-209: avatar usado por um save não troca de id → CONTENT_IN_USE', async () => {
    await useAvatar('test-avatar-a')

    const result = await sut.execute({
      avatarId: 'test-avatar-a',
      body: { id: 'lia-nova', name: 'Lia', assetId: 'red.png' },
    })

    expect(result.value).toBeInstanceOf(ContentInUseError)
    expect(await avatars.find('test-avatar-a')).not.toBeNull()
  })

  it('REQ-209: avatar usado por um save pode mudar nome e imagem com o mesmo id', async () => {
    await useAvatar('test-avatar-a')

    const result = await sut.execute({
      avatarId: 'test-avatar-a',
      body: { id: 'test-avatar-a', name: 'Lia Nova', assetId: 'red.png' },
    })

    expect(result.isRight()).toBe(true)
    expect(await avatars.find('test-avatar-a')).toEqual({
      id: 'test-avatar-a',
      name: 'Lia Nova',
      assetId: 'red.png',
    })
  })
})
