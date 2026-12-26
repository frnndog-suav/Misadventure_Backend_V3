import { type Either, left, right } from '@/core/error/either'
import type { Clock } from '@/core/ports/clock'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import type { Party } from '@/domain/campaign/enterprise/entities/party'
import { parsePlayTimeRequest } from '@/domain/campaign/enterprise/play-time'

import { PartyNotFoundError } from '../_errors/party-not-found-error'
import { PartySessionNotActiveError } from '../_errors/party-session-not-active-error'
import { PlayTimeInvalidError } from '../_errors/play-time-invalid-error'

export interface TRecordPlayTimeUseCaseRequest {
  partyId: string
  /** Corpo do POST, ainda não validado. */
  body: unknown
}

export type TRecordPlayTimeUseCaseResponse = Either<
  PartyNotFoundError | PlayTimeInvalidError | PartySessionNotActiveError,
  { party: Party }
>

/** Aviso de tempo da partida (REQ-301, REQ-302). Ordem: grupo → corpo → sessão. */
export class RecordPlayTimeUseCase {
  constructor(
    private readonly partiesRepository: PartiesRepository,
    private readonly clock: Clock
  ) {}

  execute({
    partyId,
    body,
  }: TRecordPlayTimeUseCaseRequest): Promise<TRecordPlayTimeUseCaseResponse> {
    return this.partiesRepository.withLockedParty(
      partyId,
      async (party, save) => {
        if (!party) return left(new PartyNotFoundError())
        const state = parsePlayTimeRequest(body)
        if (state.isLeft()) return left(new PlayTimeInvalidError([state.value]))
        if (party.recordPlayTime(state.value, this.clock.now()).isLeft())
          return left(new PartySessionNotActiveError())
        await save(party)
        return right({ party })
      }
    )
  }
}
