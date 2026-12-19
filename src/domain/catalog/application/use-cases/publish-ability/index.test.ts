import { beforeEach, describe, expect, it } from 'vitest'

import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { makeStoredAbility } from '../../../../../../test/factories/make-library-ability'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { PublishAbilityUseCase } from '.'

let store: InMemoryContentStore
let sut: PublishAbilityUseCase

describe('PublishAbilityUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    sut = new PublishAbilityUseCase(
      store,
      fixedClock('2026-12-19T12:00:00.000Z')
    )
  })

  it('REQ-259: publica o rascunho', async () => {
    store.abilities = [makeStoredAbility({}, 'draft')]

    const result = await sut.execute({ abilityId: 'fixture.flame-cut' })

    expect(result.isRight()).toBe(true)
    expect(store.abilities[0]).toMatchObject({
      status: 'published',
      updatedAt: '2026-12-19T12:00:00.000Z',
    })
  })

  it('REQ-259: já publicada = sem mudança', async () => {
    store.abilities = [makeStoredAbility({}, 'published')]

    const result = await sut.execute({ abilityId: 'fixture.flame-cut' })

    expect(result.isRight()).toBe(true)
    expect(store.abilities[0].updatedAt).toBe('2026-11-14T12:00:00.000Z')
  })

  it('REQ-259: rascunho que não passa nas regras → CONTENT_INVALID, continua rascunho', async () => {
    store.abilities = [
      makeStoredAbility(
        { holder: 'enemy', classRestriction: ['mage'] },
        'draft'
      ),
    ]

    const result = await sut.execute({ abilityId: 'fixture.flame-cut' })

    expect(result.isLeft() && result.value).toBeInstanceOf(ContentInvalidError)
    expect(store.abilities[0].status).toBe('draft')
  })

  it('REQ-259: inexistente → ABILITY_NOT_FOUND', async () => {
    const result = await sut.execute({ abilityId: 'fixture.nope' })

    expect(result.isLeft() && result.value).toBeInstanceOf(AbilityNotFoundError)
  })
})
