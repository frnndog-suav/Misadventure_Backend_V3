import type { TMapBackground } from '@/domain/catalog/application/use-cases/list-map-backgrounds'

/** CONTRATO FEAT-39, tipo `MapBackgroundOption`. */
export type TMapBackgroundHttp = {
  id: string
  origin: 'collectionCover' | 'uploaded'
  name: string
  imageUrl: string
  ownerId: string | null
}

export class MapBackgroundPresenter {
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL. */
  static toHTTP(
    { id, origin, name, assetId, ownerId }: TMapBackground,
    publicUrl: string
  ): TMapBackgroundHttp {
    return { id, origin, name, imageUrl: `${publicUrl}/${assetId}`, ownerId }
  }
}
