import type { TAvatarOption } from '@/domain/catalog/application/repositories/avatar-catalog'

/** CONTRATO FEAT-34/35, tipo `AvatarOption`. */
export type TAvatarOptionHttp = {
  id: string
  name: string
  assetId: string | null
  imageUrl: string | null
}

export class AvatarPresenter {
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL, o frontend não. */
  static toHTTP(
    { id, name, assetId }: TAvatarOption,
    publicUrl: string
  ): TAvatarOptionHttp {
    return {
      id,
      name,
      assetId,
      imageUrl: assetId === null ? null : `${publicUrl}/${assetId}`,
    }
  }
}
