import { beforeEach, describe, expect, it } from 'vitest'

import { CardNotFoundError } from '@/domain/catalog/application/use-cases/_errors/card-not-found-error'
import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'
import { UpdateGameConfigUseCase } from '@/domain/lab/application/use-cases/update-game-config'
import { makeFixtureContent } from '../../../../../../test/factories/make-card'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryGameConfigRepository } from '../../../../../../test/repositories/in-memory-game-config-repository'

import { AiSimulationInvalidError } from '../_errors/ai-simulation-invalid-error'
import { SimulateAiCampaignsUseCase } from '../simulate-ai-campaigns'
import { RunAiSimulationUseCase } from '.'

const BODY = {
  dimensionCardId: 'fixture.test-dimension',
  aiCount: 2,
  runs: 2,
  seed: 42,
}

let configs: InMemoryGameConfigRepository
let catalog: InMemoryCardCatalog
let sut: RunAiSimulationUseCase

describe('RunAiSimulationUseCase', () => {
  beforeEach(() => {
    configs = new InMemoryGameConfigRepository()
    catalog = new InMemoryCardCatalog()
    const fixture = makeFixtureContent()
    catalog.collections = fixture.collections
    catalog.cards = fixture.cards
    catalog.classes = fixture.classes
    const getConfig = new GetGameConfigUseCase(configs)
    sut = new RunAiSimulationUseCase(
      getConfig,
      new SimulateAiCampaignsUseCase(getConfig, catalog, fixedClock())
    )
  })

  async function patch(values: Record<string, number>) {
    const result = await new UpdateGameConfigUseCase(configs, catalog).execute({
      patch: values,
    })
    expect(result.isRight()).toBe(true)
  }

  it('REQ-196/REQ-197: o teto de rodadas e as metas vêm da configuração vigente', async () => {
    await patch({
      aiSimulationMaxRounds: 2,
      aiTargetMaxRoundsToComplete: 7,
      aiTargetMaxKnockoutsPer100Rounds: 3,
    })

    const result = await sut.execute({ body: BODY })

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    const { report } = result.value
    expect(report.maxRounds).toBe(2)
    expect(report.targets.roundsToComplete.target).toBe(7)
    expect(report.targets.knockoutsPer100Rounds.target).toBe(3)
    expect(report.runs.every(({ rounds }) => rounds <= 2)).toBe(true)
  })

  it('REQ-197: mesmo pedido e configuração → relatório idêntico', async () => {
    const first = await sut.execute({ body: BODY })
    const second = await sut.execute({ body: BODY })

    expect(first.isRight() && second.isRight()).toBe(true)
    expect(second.value).toEqual(first.value)
  })

  it('REQ-200: corpo inválido → AI_SIMULATION_INVALID, sem simular', async () => {
    const result = await sut.execute({ body: { ...BODY, runs: 21 } })

    expect(result.value).toBeInstanceOf(AiSimulationInvalidError)
    expect((result.value as AiSimulationInvalidError).details).toEqual({
      fields: [{ field: 'runs', reason: 'outOfRange' }],
    })
  })

  it('REQ-197: aiCount acima de maxPlayers e runs acima do teto vigentes são recusados', async () => {
    await patch({ maxPlayers: 3, aiSimulationMaxRuns: 5 })

    const result = await sut.execute({
      body: { ...BODY, aiCount: 4, runs: 6 },
    })

    expect((result.value as AiSimulationInvalidError).details).toEqual({
      fields: [
        { field: 'aiCount', reason: 'outOfRange' },
        { field: 'runs', reason: 'outOfRange' },
      ],
    })
  })

  it('REQ-200: dimensão inexistente → CardNotFoundError', async () => {
    const result = await sut.execute({
      body: { ...BODY, dimensionCardId: 'fixture.nope' },
    })

    expect(result.value).toBeInstanceOf(CardNotFoundError)
  })
})
