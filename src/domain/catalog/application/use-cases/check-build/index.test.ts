import { describe, expect, it } from 'vitest'

import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'
import { InMemoryGameConfigRepository } from '../../../../../../test/repositories/in-memory-game-config-repository'
import {
  makeAttributeCard,
  makeClassDefinition,
  makeCollection,
} from '../../../../../../test/factories/make-card'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { BuildInvalidError } from '../_errors/build-invalid-error'
import { ClassNotFoundError } from '../_errors/class-not-found-error'

import { CheckBuildUseCase } from '.'

function setup() {
  const catalog = new InMemoryCardCatalog()
  catalog.collections = [makeCollection()]
  catalog.cards = [
    makeAttributeCard({ id: 'fixture.strength-basic' }),
    makeAttributeCard({
      id: 'fixture.endurance-basic',
      attributes: ['endurance'],
    }),
  ]
  catalog.classes = [
    makeClassDefinition({ essentialAttributes: ['strength', 'endurance'] }),
  ]
  const configs = new InMemoryGameConfigRepository()
  return {
    configs,
    useCase: new CheckBuildUseCase(catalog, new GetGameConfigUseCase(configs)),
  }
}

describe('CheckBuildUseCase', () => {
  it('REQ-231: classe publicada e build aceita → BuildCheck sem issues', async () => {
    const { useCase } = setup()

    const result = await useCase.execute({
      playerClass: 'warrior',
      body: {
        build: [
          { cardId: 'fixture.strength-basic', copies: 30 },
          { cardId: 'fixture.endurance-basic', copies: 30 },
        ],
      },
    })

    expect(result.isRight() && result.value.check).toMatchObject({
      buildSize: 60,
      minDeckSize: 60,
      deckLockMet: true,
      issues: [],
      standardBasics: {
        strength: 'fixture.strength-basic',
        endurance: 'fixture.endurance-basic',
      },
    })
  })

  it('REQ-231: o minDeckSize vem da config atual do laboratório', async () => {
    const { useCase, configs } = setup()
    const { GameConfig } =
      await import('@/domain/lab/enterprise/value-objects/game-config')
    configs.item = GameConfig.create({
      ...GameConfig.withDefaults().values,
      minDeckSize: 40,
    })

    const result = await useCase.execute({
      playerClass: 'warrior',
      body: {
        build: [
          { cardId: 'fixture.strength-basic', copies: 20 },
          { cardId: 'fixture.endurance-basic', copies: 20 },
        ],
      },
    })

    expect(result.isRight() && result.value.check.minDeckSize).toBe(40)
    expect(result.isRight() && result.value.check.issues).toEqual([])
  })

  it('REQ-231: classe inexistente → ClassNotFoundError (antes de conferir a forma)', async () => {
    const { useCase } = setup()

    const result = await useCase.execute({
      playerClass: 'mage',
      body: { build: 3 },
    })

    expect(result.isLeft() && result.value).toBeInstanceOf(ClassNotFoundError)
  })

  it('REQ-231: forma inválida → BuildInvalidError com details.fields', async () => {
    const { useCase } = setup()

    const result = await useCase.execute({
      playerClass: 'warrior',
      body: { build: [{ cardId: 'fixture.strength-basic', copies: -1 }] },
    })

    expect(result.isLeft()).toBe(true)
    const error = result.value as BuildInvalidError
    expect(error).toBeInstanceOf(BuildInvalidError)
    expect(error.code).toBe('BUILD_INVALID')
    expect(error.message).toBe('Build inválida.')
    expect(error.details).toEqual({
      fields: [{ field: 'build.0.copies', reason: 'notNonNegativeInteger' }],
    })
  })
})
