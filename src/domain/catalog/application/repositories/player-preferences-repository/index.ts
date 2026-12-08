/** Preferências do jogador (REQ-235, D-186 a). */
export type TPlayerPreferences = {
  /** `null` = padrão (capa da coleção mais recente). */
  mapBackgroundId: string | null
}

/**
 * Uma linha por dono; até a FEAT-25 só há o jogador local (D-186 d).
 * Sem linha, a escolha é `null`.
 */
export abstract class PlayerPreferencesRepository {
  abstract get(): Promise<TPlayerPreferences>
  abstract save(preferences: TPlayerPreferences): Promise<void>
}
