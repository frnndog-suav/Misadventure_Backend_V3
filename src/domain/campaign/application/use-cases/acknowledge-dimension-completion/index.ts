import { type Either, left, right } from '@/core/error/either'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import type { Party } from '@/domain/campaign/enterprise/entities/party'

import { PartyNotFoundError } from '../_errors/party-not-found-error'

export interface TAcknowledgeDimensionCompletionUseCaseRequest {
  partyId: string
}

export type TAcknowledgeDimensionCompletionUseCaseResponse = Either<
  PartyNotFoundError,
  { party: Party }
>

/** Resumo da dimensão visto (REQ-304): apaga o tempo. Idempotente, em qualquer status. */
export class AcknowledgeDimensionCompletionUseCase {
  constructor(private readonly partiesRepository: PartiesRepository) {}

  execute({
    partyId,
  }: TAcknowledgeDimensionCompletionUseCaseRequest): Promise<TAcknowledgeDimensionCompletionUseCaseResponse> {
    return this.partiesRepository.withLockedParty(
      partyId,
      async (party, save) => {
        if (!party) return left(new PartyNotFoundError())
        if (party.acknowledgeDimensionCompletion()) await save(party)
        return right({ party })
      }
    )
  }
}
