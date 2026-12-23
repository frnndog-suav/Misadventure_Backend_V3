import { isDeepStrictEqual } from 'node:util'
import { GameConfig } from '@/domain/lab/enterprise/value-objects/game-config'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'
import {
  makeFixtureContent,
  makeItemCard,
  makeRandomEventCard,
} from '../../../test/factories/make-card'
import { fixedClock } from '../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../test/fakes/in-memory-card-catalog'
import { InMemoryGameConfigRepository } from '../../../test/repositories/in-memory-game-config-repository'
import { SimulateAiCampaignsUseCase } from '@/domain/campaign/application/use-cases/simulate-ai-campaigns'

async function simulate(aiCount: number, seed: number, tolerance?: number) {
  const catalog = new InMemoryCardCatalog()
  const fixture = makeFixtureContent()
  const shard = makeItemCard({ id: 'fixture.shard', completionItem: true })
  const event = makeRandomEventCard({
    id: 'fixture.forest-search',
    requirements: [
      {
        id: 'min',
        text: 'Vigor mínimo 1.',
        kind: 'minimum',
        stat: 'vigor',
        value: 1,
      },
    ],
    goodOutcome: {
      text: 'Compre uma recompensa.',
      steps: [{ type: 'drawRewards', count: 1 }],
    },
    badOutcome: { text: 'Nada acontece.', steps: [] },
  })
  catalog.collections = fixture.collections
  catalog.classes = fixture.classes
  catalog.cards = fixture.cards.map((card): typeof card =>
    card.type !== 'dimension'
      ? card
      : {
          ...card,
          eventDecks: [
            { zoneType: 'forest', cards: [{ cardId: event.id, copies: 6 }] },
          ],
          rewardDecks: [
            { zoneType: 'forest', cards: [{ cardId: shard.id, copies: 6 }] },
          ],
          completion: {
            zoneTitle: 'Porto Cinzento',
            requirement: [{ cardId: shard.id, count: 1 }],
            grandPrize: { cards: [], gold: 0 },
            finalBoss: null,
          },
        }
  )
  catalog.cards = [...catalog.cards, shard, event]
  const repository = new InMemoryGameConfigRepository()
  if (tolerance !== undefined) {
    repository.item = GameConfig.create({
      ...GameConfig.withDefaults().values,
      aiPriorityTolerancePercent: tolerance,
    })
  }
  const config = new GetGameConfigUseCase(repository)
  const { values } = (await config.execute()).value.config
  const sut = new SimulateAiCampaignsUseCase(config, catalog, fixedClock())
  const result = await sut.execute({
    dimensionCardId: 'fixture.test-dimension',
    aiCount,
    runs: 20,
    seed,
    settings: {
      maxRounds: values.aiSimulationMaxRounds,
      targetMaxKnockoutsPer100Rounds: 10,
      targetMaxRoundsToComplete: 60,
    },
  })
  if (result.isLeft()) throw result.value
  return result.value.report
}

const cases = [
  { aiCount: 2, seed: 42 },
  { aiCount: 6, seed: 7 },
]

it.each(cases)(
  'REQ-277: busca o fragmento e volta ao porto com $aiCount IAs, semente $seed',
  async ({ aiCount, seed }) => {
    const reports = JSON.parse(
      readFileSync('test/fixtures/simulation/feat-44-completion.json', 'utf8')
    ) as Awaited<ReturnType<typeof simulate>>[]
    const current = await simulate(aiCount, seed)
    const original = reports.find((r) => r.request.aiCount === aiCount)!
    expect(current.request).toEqual(original.request)
    expect(current.maxRounds).toBe(original.maxRounds)
    expect(original.runs).toHaveLength(20)
    const before = original.summary
    const after = current.summary
    console.log('REQ-277', { aiCount, seed, 'T-218': before, atual: after })
    expect(await simulate(aiCount, seed)).toEqual(current)
    expect(after.completionRate).toBeGreaterThanOrEqual(before.completionRate)
    expect(after.knockoutsPer100Rounds).toBeLessThanOrEqual(
      before.knockoutsPer100Rounds
    )
    expect(
      after.completionRate > before.completionRate ||
        after.knockoutsPer100Rounds < before.knockoutsPer100Rounds ||
        (after.meanRoundsToComplete !== null &&
          before.meanRoundsToComplete !== null &&
          after.meanRoundsToComplete < before.meanRoundsToComplete)
    ).toBe(true)
  },
  180_000
)

it.each(cases)(
  'REQ-285: compara 0% e o padrão com $aiCount IAs, semente $seed',
  async ({ aiCount, seed }) => {
    expect(GameConfig.withDefaults().values.aiPriorityTolerancePercent).toBe(5)
    const run = (tolerance?: number) => simulate(aiCount, seed, tolerance)
    const exact = await run(0)
    const standard = await run()
    expect(standard.request).toEqual(exact.request)
    expect(standard.maxRounds).toBe(exact.maxRounds)
    expect(await run(0)).toEqual(exact)
    expect(await run(5)).toEqual(standard)
    console.log({
      aiCount,
      seed,
      exact: exact.summary,
      standard: standard.summary,
      changed: standard.runs.filter(
        (result, i) => !isDeepStrictEqual(result, exact.runs[i])
      ).length,
    })
  },
  180_000
)
