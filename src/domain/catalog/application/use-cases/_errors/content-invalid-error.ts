import { DomainError } from '@/core/error/domain-error'
import type { TContentIssue } from '@/domain/catalog/enterprise/value-objects/content'
import type { TAbilityUsage } from '@/domain/catalog/enterprise/value-objects/library-ability'

/**
 * CONTRATO §4 `CONTENT_INVALID`; `details.fields` = problemas (o infra põe os
 * textos pt-BR, D-49). `usedBy` só na edição de habilidade em uso (REQ-262).
 */
export class ContentInvalidError extends DomainError {
  readonly code = 'CONTENT_INVALID'
  readonly message = 'Conteúdo inválido.'
  override readonly details: {
    fields: readonly TContentIssue[]
    usedBy?: readonly TAbilityUsage[]
  }

  constructor(
    fields: readonly TContentIssue[],
    usedBy?: readonly TAbilityUsage[]
  ) {
    super()
    this.details = usedBy === undefined ? { fields } : { fields, usedBy }
  }
}
