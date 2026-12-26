import { beforeEach, describe, expect, it, vi } from 'vitest'

import { makeParty } from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

import { PartyNotFoundError } from '../_errors/party-not-found-error'
import { PartySessionNotActiveError } from '../_errors/party-session-not-active-error'
import { PlayTimeInvalidError } from '../_errors/play-time-invalid-error'
import { RecordPlayTimeUseCase } from '.'

const BEFORE = '2026-12-26T10:00:00.000Z'

let repository: InMemoryPartiesRepository

const send = (instant: string, partyId: string, body: unknown) =>
  new RecordPlayTimeUseCase(repository, fixedClock(instant)).execute({
    partyId,
    body,
  })

async function savedParty(status: 'idle' | 'inSession' | 'frozen') {
  const party = makeParty({ status, savedAt: fixedClock(BEFORE).now() })
  await repository.create(party)
  return party.id.toString()
}

describe('RecordPlayTimeUseCase', () => {
  beforeEach(() => {
    repository = new InMemoryPartiesRepository()
  })

  it('REQ-301: soma os avisos entre gravações', async () => {
    const partyId = await savedParty('inSession')

    await send('2026-12-26T12:00:00.000Z', partyId, { state: 'active' })
    await send('2026-12-26T12:00:30.000Z', partyId, { state: 'active' })
    const last = await send('2026-12-26T12:00:40.000Z', partyId, {
      state: 'paused',
    })

    expect(last.isRight()).toBe(true)
    const stored = await repository.findById(partyId)
    expect(stored?.playTimeSeconds).toBe(40)
  })

  it('REQ-305: não muda savedAt, revision, RNG nem vez e não registra eventos', async () => {
    const partyId = await savedParty('inSession')
    const before = await repository.findById(partyId)

    const result = await send('2026-12-26T12:00:00.000Z', partyId, {
      state: 'active',
    })

    if (result.isLeft()) throw new Error(result.value.message)
    const { party } = result.value
    expect(party.savedAt.toISOString()).toBe(BEFORE)
    expect(party.revision).toBe(before?.revision)
    expect(party.rngState).toEqual(before?.rngState)
    expect(party.turn).toEqual(before?.turn)
    expect(party.pullDomainEvents()).toEqual([])
  })

  it('REQ-302: grupo inexistente vem antes do corpo inválido', async () => {
    const result = await send(BEFORE, 'nope', { state: 'x' })

    expect(result.value).toBeInstanceOf(PartyNotFoundError)
  })

  it('REQ-302: corpo inválido vem antes da sessão encerrada', async () => {
    const partyId = await savedParty('idle')
    const save = vi.spyOn(repository, 'save')

    const result = await send(BEFORE, partyId, { state: 'x' })

    expect(result.value).toBeInstanceOf(PlayTimeInvalidError)
    expect(result.value).toMatchObject({
      code: 'PLAY_TIME_INVALID',
      message: 'Aviso de tempo inválido.',
      details: { fields: [{ field: 'state', reason: 'invalidValue' }] },
    })
    expect(save).not.toHaveBeenCalled()
  })

  it.each(['idle', 'frozen'] as const)(
    'REQ-302: save %s → PARTY_SESSION_NOT_ACTIVE e nada muda',
    async (status) => {
      const partyId = await savedParty(status)
      const save = vi.spyOn(repository, 'save')

      const result = await send(BEFORE, partyId, { state: 'active' })

      expect(result.value).toBeInstanceOf(PartySessionNotActiveError)
      expect(save).not.toHaveBeenCalled()
    }
  )
})
