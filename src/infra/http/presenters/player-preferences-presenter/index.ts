import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type { TPlayerPreferencesView } from '@/domain/catalog/application/use-cases/get-player-preferences'

/** CONTRATO FEAT-39, tipo `PlayerPreferences`. */
export type TPlayerPreferencesHttp = {
  mapBackgroundId: string | null
  mapBackgroundUrl: string | null
}

export class PlayerPreferencesPresenter {
  /** `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`: o backend monta a URL. */
  static toHTTP(
    { mapBackgroundId, mapBackgroundAssetId }: TPlayerPreferencesView,
    urls: TAssetUrls
  ): TPlayerPreferencesHttp {
    return {
      mapBackgroundId,
      mapBackgroundUrl: mapBackgroundAssetId
        ? urls.image(mapBackgroundAssetId)
        : null,
    }
  }
}
