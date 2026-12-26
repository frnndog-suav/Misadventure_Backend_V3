import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { TDimensionCompletionResult } from '@/domain/campaign/enterprise/entities/party'

import { makeParty } from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

import { PartyNotFoundError } from '../_errors/party-not-found-error'
import { AcknowledgeDimensionCompletionUseCase } from '.'

const BEFORE = '2026-12-26T10:00:00.000Z'

const completion: TDimensionCompletionResult = {
  completedDimensionCardId: 'fixture.test-dimension',
  completedDimensionName: 'Dimensão de Teste',
  completedByMemberId: 'member-1',
  finalBossDefeated: false,
  members: [{ memberId: 'member-1', peakDelta: 25, gold: 0, cards: [] }],
  next: { type: 'frozen' },
  completedAt: BEFORE,
  playTimeSeconds: 40,
}

let repository: InMemoryPartiesRepository
let sut: AcknowledgeDimensionCompletionUseCase

describe('AcknowledgeDimensionCompletionUseCase', () => {
  beforeEach(() => {
    repository = new InMemoryPartiesRepository()
    sut = new AcknowledgeDimensionCompletionUseCase(repository)
  })

  it.each(['idle', 'inSession', 'frozen'] as const)(
    'REQ-304/REQ-305: save %s apaga só o tempo do resumo, e repetir é aceito',
    async (status) => {
      const party = makeParty({
        status,
        savedAt: fixedClock(BEFORE).now(),
        lastDimensionCompletion: completion,
      })
      await repository.create(party)
      const partyId = party.id.toString()

      const first = await sut.execute({ partyId })
      const second = await sut.execute({ partyId })

      expect(first.isRight()).toBe(true)
      expect(second.isRight()).toBe(true)
      const stored = await repository.findById(partyId)
      expect(stored?.lastDimensionCompletion).toEqual({
        ...completion,
        playTimeSeconds: null,
      })
      expect(stored?.savedAt.toISOString()).toBe(BEFORE)
      expect(stored?.revision).toBe(party.revision)
      expect(stored?.rngState).toEqual(party.rngState)
      expect(stored?.turn).toEqual(party.turn)
      expect(stored?.status).toBe(status)
      if (first.isRight())
        expect(first.value.party.pullDomainEvents()).toEqual([])
    }
  )

  it('REQ-304: sem conclusão é aceito sem gravar', async () => {
    const party = makeParty()
    await repository.create(party)
    const save = vi.spyOn(repository, 'save')

    const result = await sut.execute({ partyId: party.id.toString() })

    expect(result.isRight()).toBe(true)
    expect(save).not.toHaveBeenCalled()
  })

  it('REQ-304: grupo inexistente → PARTY_NOT_FOUND', async () => {
    const result = await sut.execute({ partyId: 'nope' })

    expect(result.value).toBeInstanceOf(PartyNotFoundError)
  })
})
