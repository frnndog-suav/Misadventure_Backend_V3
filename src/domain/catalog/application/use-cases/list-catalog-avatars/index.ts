import { type Either, right } from '@/core/error/either'
import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { PlayerUploadsRepository } from '@/domain/catalog/application/repositories/player-uploads-repository'

/** CONTRATO FEAT-39, `AvatarOption` sem a URL (o infra monta `imageUrl`). */
export type TCatalogAvatar = {
  id: string
  name: string
  assetId: string | null
  origin: 'gallery' | 'uploaded'
  /** Reservado para a FEAT-25; `null` até lá. */
  ownerId: string | null
}

export const UPLOADED_IMAGE_NAME = 'Imagem enviada'

export type TListCatalogAvatarsUseCaseResponse = Either<
  never,
  { avatars: TCatalogAvatar[] }
>

/** REQ-233: a galeria (ordem do catálogo) e depois os avatares enviados (ordem de envio). */
export class ListCatalogAvatarsUseCase {
  constructor(
    private readonly avatarCatalog: AvatarCatalog,
    private readonly uploads: PlayerUploadsRepository
  ) {}

  async execute(): Promise<TListCatalogAvatarsUseCaseResponse> {
    const gallery = (await this.avatarCatalog.list()).map(
      (avatar): TCatalogAvatar => ({
        ...avatar,
        origin: 'gallery',
        ownerId: null,
      })
    )
    const uploaded = (await this.uploads.list('avatar')).map(
      (upload): TCatalogAvatar => ({
        id: upload.id,
        name: UPLOADED_IMAGE_NAME,
        assetId: upload.assetId,
        origin: 'uploaded',
        ownerId: upload.ownerId,
      })
    )
    return right({ avatars: [...gallery, ...uploaded] })
  }
}
