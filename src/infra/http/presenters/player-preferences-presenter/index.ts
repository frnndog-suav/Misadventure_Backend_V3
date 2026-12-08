import type { TPlayerPreferencesView } from '@/domain/catalog/application/use-cases/get-player-preferences'

/** CONTRATO FEAT-39, tipo `PlayerPreferences`. */
export type TPlayerPreferencesHttp = {
  mapBackgroundId: string | null
  mapBackgroundUrl: string | null
}

export class PlayerPreferencesPresenter {
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL. */
  static toHTTP(
    { mapBackgroundId, mapBackgroundAssetId }: TPlayerPreferencesView,
    publicUrl: string
  ): TPlayerPreferencesHttp {
    return {
      mapBackgroundId,
      mapBackgroundUrl: mapBackgroundAssetId
        ? `${publicUrl}/${mapBackgroundAssetId}`
        : null,
    }
  }
}
