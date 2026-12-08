import { DomainError } from '@/core/error/domain-error'

export type TPreferencesInvalidReason = 'unknownMapBackground' | 'notString'

/** CONTRATO §4 `PREFERENCES_INVALID`. */
export class PreferencesInvalidError extends DomainError {
  readonly code = 'PREFERENCES_INVALID'
  readonly message = 'Preferências inválidas.'
  override readonly details: {
    field: 'mapBackgroundId'
    reason: TPreferencesInvalidReason
  }

  constructor(reason: TPreferencesInvalidReason) {
    super()
    this.details = { field: 'mapBackgroundId', reason }
  }
}
