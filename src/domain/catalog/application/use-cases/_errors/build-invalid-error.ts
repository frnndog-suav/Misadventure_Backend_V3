import { DomainError } from '@/core/error/domain-error'
import type { TBuildFieldIssue } from '@/domain/catalog/enterprise/build-input'

/** CONTRATO §4 `BUILD_INVALID`; `details` = `BuildInvalidDetails`. */
export class BuildInvalidError extends DomainError {
  readonly code = 'BUILD_INVALID'
  readonly message = 'Build inválida.'
  override readonly details: { fields: TBuildFieldIssue[] }

  constructor(fields: TBuildFieldIssue[]) {
    super()
    this.details = { fields }
  }
}
