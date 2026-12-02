import { type Either, left, right } from '@/core/error/either'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import {
  AvatarCatalog,
  type TAvatarOption,
} from '@/domain/catalog/application/repositories/avatar-catalog'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { loadAssetIds } from '@/domain/catalog/application/use-cases/_shared/asset-ids'
import { avatarIdTaken } from '@/domain/catalog/application/use-cases/_shared/avatar-id-taken'
import { parseAvatarInput } from '@/domain/catalog/enterprise/avatar-input'

export type TCreateAvatarUseCaseRequest = { body: unknown }

export type TCreateAvatarUseCaseResponse = Either<
  ContentInvalidError | ContentIdTakenError,
  { avatar: TAvatarOption }
>

/** REQ-209: a validação vem antes da conferência de id usado; o avatar entra no fim da galeria. */
export class CreateAvatarUseCase {
  constructor(
    private readonly avatarCatalog: AvatarCatalog,
    private readonly assetCatalog: AssetCatalog
  ) {}

  async execute({
    body,
  }: TCreateAvatarUseCaseRequest): Promise<TCreateAvatarUseCaseResponse> {
    const assetIds = (await loadAssetIds(this.assetCatalog)) ?? new Set()
    const parsed = parseAvatarInput(body, assetIds)
    if (parsed.isLeft()) return left(new ContentInvalidError(parsed.value))

    const avatar = parsed.value
    if (await this.avatarCatalog.find(avatar.id)) return left(avatarIdTaken())

    await this.avatarCatalog.add(avatar)
    return right({ avatar })
  }
}
