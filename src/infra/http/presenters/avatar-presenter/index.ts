import type { TAvatarOption } from '@/domain/catalog/application/repositories/avatar-catalog'
import type { TCatalogAvatar } from '@/domain/catalog/application/use-cases/list-catalog-avatars'

/** CONTRATO FEAT-34/35/39, tipo `AvatarOption`. */
export type TAvatarOptionHttp = {
  id: string
  name: string
  assetId: string | null
  imageUrl: string | null
  origin: 'gallery' | 'uploaded'
  /** Reservado para a FEAT-25; `null` até lá. */
  ownerId: string | null
}

export class AvatarPresenter {
  /** Avatar do `AvatarCatalog` (galeria do Editor): `origin: 'gallery'`. `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final). */
  static toHTTP(avatar: TAvatarOption, publicUrl: string): TAvatarOptionHttp {
    return AvatarPresenter.fromCatalog(
      { ...avatar, origin: 'gallery', ownerId: null },
      publicUrl
    )
  }

  /** Item de `GET /catalog/avatars`: galeria ou enviado pelo jogador. */
  static fromCatalog(
    { id, name, assetId, origin, ownerId }: TCatalogAvatar,
    publicUrl: string
  ): TAvatarOptionHttp {
    return {
      id,
      name,
      assetId,
      imageUrl: assetId === null ? null : `${publicUrl}/${assetId}`,
      origin,
      ownerId,
    }
  }
}
