import { type Either, left } from '@/core/error/either'
import { PlayerPreferencesRepository } from '@/domain/catalog/application/repositories/player-preferences-repository'
import { PreferencesInvalidError } from '@/domain/catalog/application/use-cases/_errors/preferences-invalid-error'
import { GetPlayerPreferencesUseCase } from '@/domain/catalog/application/use-cases/get-player-preferences'
import type { TPlayerPreferencesView } from '@/domain/catalog/application/use-cases/get-player-preferences'
import type { ListMapBackgroundsUseCase } from '@/domain/catalog/application/use-cases/list-map-backgrounds'

export type TUpdatePlayerPreferencesUseCaseRequest = {
  /** Corpo cru: a forma é conferida aqui (como `build-check`). */
  body: unknown
}

export type TUpdatePlayerPreferencesUseCaseResponse = Either<
  PreferencesInvalidError,
  TPlayerPreferencesView
>

/** REQ-235: só aceita `null` ou o id de um item de REQ-234; inválido não muda nada. */
export class UpdatePlayerPreferencesUseCase {
  private readonly getPreferences: GetPlayerPreferencesUseCase

  constructor(
    private readonly listMapBackgrounds: ListMapBackgroundsUseCase,
    private readonly preferences: PlayerPreferencesRepository
  ) {
    this.getPreferences = new GetPlayerPreferencesUseCase(
      listMapBackgrounds,
      preferences
    )
  }

  async execute({
    body,
  }: TUpdatePlayerPreferencesUseCaseRequest): Promise<TUpdatePlayerPreferencesUseCaseResponse> {
    const id = this.readMapBackgroundId(body)
    if (id === undefined) return left(new PreferencesInvalidError('notString'))

    if (id !== null) {
      const { backgrounds } = (await this.listMapBackgrounds.execute()).value
      if (!backgrounds.some((background) => background.id === id)) {
        return left(new PreferencesInvalidError('unknownMapBackground'))
      }
    }

    await this.preferences.save({ mapBackgroundId: id })
    return this.getPreferences.execute()
  }

  /** `undefined` = forma inválida. */
  private readMapBackgroundId(body: unknown): string | null | undefined {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return undefined
    }
    const value = (body as Record<string, unknown>).mapBackgroundId
    return value === null || typeof value === 'string' ? value : undefined
  }
}
