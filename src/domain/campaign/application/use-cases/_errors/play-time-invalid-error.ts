import { DomainError } from '@/core/error/domain-error'
import type { TPlayTimeIssue } from '@/domain/campaign/enterprise/play-time'

/** CONTRATO §4 `PLAY_TIME_INVALID`; `details` = `PlayTimeInvalidDetails` (FEAT-48). */
export class PlayTimeInvalidError extends DomainError {
  readonly code = 'PLAY_TIME_INVALID'
  readonly message = 'Aviso de tempo inválido.'
  override readonly details: { fields: TPlayTimeIssue[] }

  constructor(fields: TPlayTimeIssue[]) {
    super()
    this.details = { fields }
  }
}
