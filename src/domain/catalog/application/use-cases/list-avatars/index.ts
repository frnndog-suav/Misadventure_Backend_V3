import { type Either, right } from '@/core/error/either'
import {
  AvatarCatalog,
  type TAvatarOption,
} from '@/domain/catalog/application/repositories/avatar-catalog'

export type TListAvatarsUseCaseResponse = Either<
  never,
  { avatars: TAvatarOption[] }
>

/** REQ-201: a galeria na ordem do catálogo (a do arquivo). */
export class ListAvatarsUseCase {
  constructor(private readonly avatarCatalog: AvatarCatalog) {}

  async execute(): Promise<TListAvatarsUseCaseResponse> {
    return right({ avatars: await this.avatarCatalog.list() })
  }
}
