import { type Either, left, right } from '@/core/error/either'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import {
  AvatarCatalog,
  type TAvatarOption,
} from '@/domain/catalog/application/repositories/avatar-catalog'
import { AvatarNotFoundError } from '@/domain/catalog/application/use-cases/_errors/avatar-not-found-error'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInUseError } from '@/domain/catalog/application/use-cases/_errors/content-in-use-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { loadAssetIds } from '@/domain/catalog/application/use-cases/_shared/asset-ids'
import { avatarIdTaken } from '@/domain/catalog/application/use-cases/_shared/avatar-id-taken'
import { parseAvatarInput } from '@/domain/catalog/enterprise/avatar-input'

export type TReplaceAvatarUseCaseRequest = { avatarId: string; body: unknown }

export type TReplaceAvatarUseCaseResponse = Either<
  | AvatarNotFoundError
  | ContentInvalidError
  | ContentIdTakenError
  | ContentInUseError,
  { avatar: TAvatarOption }
>

/**
 * REQ-209. Ordem: avatar (404), formato e imagem (400), `id` novo já usado
 * (409 `CONTENT_ID_TAKEN`), `id` novo de avatar escolhido por algum save
 * (409 `CONTENT_IN_USE`, D-177). Nome e imagem mudam mesmo com o avatar em uso.
 */
export class ReplaceAvatarUseCase {
  constructor(
    private readonly avatarCatalog: AvatarCatalog,
    private readonly assetCatalog: AssetCatalog,
    private readonly partiesRepository: PartiesRepository
  ) {}

  async execute({
    avatarId,
    body,
  }: TReplaceAvatarUseCaseRequest): Promise<TReplaceAvatarUseCaseResponse> {
    if (!(await this.avatarCatalog.find(avatarId))) {
      return left(new AvatarNotFoundError())
    }

    const assetIds = (await loadAssetIds(this.assetCatalog)) ?? new Set()
    const parsed = parseAvatarInput(body, assetIds)
    if (parsed.isLeft()) return left(new ContentInvalidError(parsed.value))

    const avatar = parsed.value
    if (avatar.id !== avatarId) {
      if (await this.avatarCatalog.find(avatar.id)) {
        return left(avatarIdTaken())
      }
      const { avatarIds } = await this.partiesRepository.findContentInUse()
      if (avatarIds.has(avatarId)) return left(new ContentInUseError())
    }

    await this.avatarCatalog.replace(avatarId, avatar)
    return right({ avatar })
  }
}
