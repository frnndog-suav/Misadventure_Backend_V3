import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type { TAvatarOption } from '@/domain/catalog/application/repositories/avatar-catalog'
import type { TCatalogAvatar } from '@/domain/catalog/application/use-cases/list-catalog-avatars'

/** CONTRATO FEAT-34/35/39, tipo `AvatarOption`. */
export type TAvatarOptionHttp = {
  id: string
  name: string
  assetId: string | null
  imageUrl: string | null
  thumbnailUrl: string | null
  origin: 'gallery' | 'uploaded'
  /** Reservado para a FEAT-25; `null` até lá. */
  ownerId: string | null
}

export class AvatarPresenter {
  /** Avatar do `AvatarCatalog` (galeria do Editor): `origin: 'gallery'`. `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`. */
  static toHTTP(avatar: TAvatarOption, urls: TAssetUrls): TAvatarOptionHttp {
    return AvatarPresenter.fromCatalog(
      { ...avatar, origin: 'gallery', ownerId: null },
      urls
    )
  }

  /** Item de `GET /catalog/avatars`: galeria ou enviado pelo jogador. */
  static fromCatalog(
    { id, name, assetId, origin, ownerId }: TCatalogAvatar,
    urls: TAssetUrls
  ): TAvatarOptionHttp {
    return {
      id,
      name,
      assetId,
      imageUrl: assetId === null ? null : urls.image(assetId),
      thumbnailUrl: assetId === null ? null : urls.thumbnail(assetId),
      origin,
      ownerId,
    }
  }
}
