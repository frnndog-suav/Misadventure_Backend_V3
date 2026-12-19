import { DomainError } from '@/core/error/domain-error'

/** CONTRATO §4 `ABILITY_NOT_FOUND`. */
export class AbilityNotFoundError extends DomainError {
  readonly code = 'ABILITY_NOT_FOUND'
  readonly message = 'Habilidade não encontrada.'
}
