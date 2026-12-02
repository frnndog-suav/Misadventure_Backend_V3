import { type Either, left, right } from '@/core/error/either'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { AvatarNotFoundError } from '@/domain/catalog/application/use-cases/_errors/avatar-not-found-error'
import { ContentInUseError } from '@/domain/catalog/application/use-cases/_errors/content-in-use-error'

export type TDeleteAvatarUseCaseRequest = { avatarId: string }

export type TDeleteAvatarUseCaseResponse = Either<
  AvatarNotFoundError | ContentInUseError,
  null
>

/** REQ-209. Ordem: avatar (404), escolhido por algum save (409 `CONTENT_IN_USE`). */
export class DeleteAvatarUseCase {
  constructor(
    private readonly avatarCatalog: AvatarCatalog,
    private readonly partiesRepository: PartiesRepository
  ) {}

  async execute({
    avatarId,
  }: TDeleteAvatarUseCaseRequest): Promise<TDeleteAvatarUseCaseResponse> {
    if (!(await this.avatarCatalog.find(avatarId))) {
      return left(new AvatarNotFoundError())
    }

    const { avatarIds } = await this.partiesRepository.findContentInUse()
    if (avatarIds.has(avatarId)) return left(new ContentInUseError())

    await this.avatarCatalog.delete(avatarId)
    return right(null)
  }
}
