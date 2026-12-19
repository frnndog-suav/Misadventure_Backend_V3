import { DomainError } from '@/core/error/domain-error'
import type { TAbilityUsage } from '@/domain/catalog/enterprise/value-objects/library-ability'

/** CONTRATO §4 `CONTENT_IN_USE` na lista de habilidades (REQ-262): `details.usedBy`. */
export class AbilityInUseError extends DomainError {
  readonly code = 'CONTENT_IN_USE'
  readonly message =
    'Esta habilidade é usada por cartas ou encantamentos e não pode ser apagada.'
  override readonly details: { usedBy: readonly TAbilityUsage[] }

  constructor(usedBy: readonly TAbilityUsage[]) {
    super()
    this.details = { usedBy }
  }
}
