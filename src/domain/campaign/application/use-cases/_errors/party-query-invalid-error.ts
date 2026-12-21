import { DomainError } from '@/core/error/domain-error'

export type TPartyQueryField =
  'status' | 'savedFrom' | 'savedTo' | 'sort' | 'order' | 'page' | 'pageSize'

export type TPartyQueryIssue = {
  field: TPartyQueryField
  reason: 'invalidValue' | 'invalidDate' | 'rangeInverted'
}

/** CONTRATO §4 `PARTY_QUERY_INVALID`; `details` = `PartyQueryInvalidDetails`. */
export class PartyQueryInvalidError extends DomainError {
  readonly code = 'PARTY_QUERY_INVALID'
  readonly message = 'Filtro de jogos inválido.'
  override readonly details: { fields: TPartyQueryIssue[] }

  constructor(fields: TPartyQueryIssue[]) {
    super()
    this.details = { fields }
  }
}
