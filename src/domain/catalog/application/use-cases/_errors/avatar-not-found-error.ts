import { DomainError } from '@/core/error/domain-error'

/** CONTRATO §4 `AVATAR_NOT_FOUND`. */
export class AvatarNotFoundError extends DomainError {
  readonly code = 'AVATAR_NOT_FOUND'
  readonly message = 'Avatar não encontrado.'
}
