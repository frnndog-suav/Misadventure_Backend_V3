import {
  PlayerPreferencesRepository,
  type TPlayerPreferences,
} from '@/domain/catalog/application/repositories/player-preferences-repository'

export class InMemoryPlayerPreferencesRepository extends PlayerPreferencesRepository {
  public current: TPlayerPreferences = { mapBackgroundId: null }

  async get(): Promise<TPlayerPreferences> {
    return { ...this.current }
  }

  async save(preferences: TPlayerPreferences): Promise<void> {
    this.current = { ...preferences }
  }
}
