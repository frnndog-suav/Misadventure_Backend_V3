import { beforeEach, describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import { AvatarNotFoundError } from '@/domain/catalog/application/use-cases/_errors/avatar-not-found-error'
import { ContentInUseError } from '@/domain/catalog/application/use-cases/_errors/content-in-use-error'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { InMemoryAvatarCatalog } from '../../../../../../test/repositories/in-memory-avatar-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

import { DeleteAvatarUseCase } from '.'

let avatars: InMemoryAvatarCatalog
let parties: InMemoryPartiesRepository
let sut: DeleteAvatarUseCase

describe('DeleteAvatarUseCase (REQ-209)', () => {
  beforeEach(() => {
    avatars = new InMemoryAvatarCatalog()
    parties = new InMemoryPartiesRepository()
    sut = new DeleteAvatarUseCase(avatars, parties)
  })

  it('REQ-209: sem uso → removido da galeria', async () => {
    const result = await sut.execute({ avatarId: 'test-avatar-a' })

    expect(result.isRight()).toBe(true)
    expect((await avatars.list()).map(({ id }) => id)).toEqual([
      'test-avatar-b',
    ])
  })

  it('REQ-209: avatar inexistente → AVATAR_NOT_FOUND', async () => {
    const result = await sut.execute({ avatarId: 'nope' })
    expect(result.value).toBeInstanceOf(AvatarNotFoundError)
  })

  it('REQ-209: avatar escolhido por algum save → CONTENT_IN_USE, nada muda', async () => {
    const host = PartyMember.create(
      {
        characterName: 'Ana',
        kind: 'human',
        avatarId: 'test-avatar-a',
        player: makePlayerState(),
      },
      new UniqueEntityID('member-1')
    )
    await parties.create(makeParty({ members: [host] }))

    const result = await sut.execute({ avatarId: 'test-avatar-a' })

    expect(result.value).toBeInstanceOf(ContentInUseError)
    expect(await avatars.list()).toHaveLength(2)
  })
})
