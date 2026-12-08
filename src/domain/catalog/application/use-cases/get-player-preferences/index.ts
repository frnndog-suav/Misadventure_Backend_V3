import { type Either, right } from '@/core/error/either'
import { PlayerPreferencesRepository } from '@/domain/catalog/application/repositories/player-preferences-repository'
import type { ListMapBackgroundsUseCase } from '@/domain/catalog/application/use-cases/list-map-backgrounds'

/** CONTRATO FEAT-39, `PlayerPreferences` sem a URL (o infra monta `mapBackgroundUrl`). */
export type TPlayerPreferencesView = {
  mapBackgroundId: string | null
  mapBackgroundAssetId: string | null
}

export type TGetPlayerPreferencesUseCaseResponse = Either<
  never,
  TPlayerPreferencesView
>

/**
 * REQ-235: a escolha do jogador se ainda existe em REQ-234; senão (sem escolha
 * ou imagem sumida) o padrão: a capa da coleção mais recente, ou nenhuma.
 */
export class GetPlayerPreferencesUseCase {
  constructor(
    private readonly listMapBackgrounds: ListMapBackgroundsUseCase,
    private readonly preferences: PlayerPreferencesRepository
  ) {}

  async execute(): Promise<TGetPlayerPreferencesUseCaseResponse> {
    const { backgrounds } = (await this.listMapBackgrounds.execute()).value
    const { mapBackgroundId } = await this.preferences.get()
    const chosen = backgrounds.find(({ id }) => id === mapBackgroundId)
    if (chosen) {
      return right({
        mapBackgroundId: chosen.id,
        mapBackgroundAssetId: chosen.assetId,
      })
    }
    const standard = backgrounds.find(
      ({ origin }) => origin === 'collectionCover'
    )
    return right({
      mapBackgroundId: null,
      mapBackgroundAssetId: standard?.assetId ?? null,
    })
  }
}
