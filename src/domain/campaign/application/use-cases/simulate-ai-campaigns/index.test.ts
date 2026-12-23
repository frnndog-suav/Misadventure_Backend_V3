import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CardNotFoundError } from '@/domain/catalog/application/use-cases/_errors/card-not-found-error'
import type { TDimensionCard } from '@/domain/catalog/enterprise/value-objects/card'
import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'
import { UpdateGameConfigUseCase } from '@/domain/lab/application/use-cases/update-game-config'
import {
  makeCombatEventCard,
  makeDimensionCard,
  makeEnemy,
  makeFixtureContent,
  makeItemCard,
  makeRandomEventCard,
} from '../../../../../../test/factories/make-card'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryGameConfigRepository } from '../../../../../../test/repositories/in-memory-game-config-repository'

import { DimensionInvalidError } from '../_errors/dimension-invalid-error'
import { SimulateAiCampaignsUseCase } from '.'

const SETTINGS = {
  maxRounds: 200,
  targetMaxKnockoutsPer100Rounds: 10,
  targetMaxRoundsToComplete: 60,
}

/** Item de conclusão dado pelo único evento da cidade de chegada. */
const SHARD = makeItemCard({ id: 'fixture.shard', completionItem: true })
const SHARD_EVENT = makeRandomEventCard({
  id: 'fixture.shard-gift',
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
    text: 'Receba um fragmento.',
    steps: [{ type: 'grantReward', cardId: SHARD.id, copies: 1 }],
  },
  badOutcome: { text: 'Nada acontece.', steps: [] },
})

/** Conclusão na cidade de chegada, sem chefe: a IA conclui logo após o evento. */
function withQuickCompletion(): void {
  catalog.cards = [...catalog.cards, SHARD, SHARD_EVENT]
  withDimension({
    eventDecks: [
      { zoneType: 'urban', cards: [{ cardId: SHARD_EVENT.id, copies: 3 }] },
    ],
    completion: {
      zoneTitle: 'Porto Cinzento',
      requirement: [{ cardId: SHARD.id, count: 1 }],
      grandPrize: { cards: [], gold: 0 },
      finalBoss: null,
    },
  })
}

let configs: InMemoryGameConfigRepository
let catalog: InMemoryCardCatalog
let sut: SimulateAiCampaignsUseCase

function withDimension(override: Partial<TDimensionCard>): void {
  catalog.cards = catalog.cards.map((card) =>
    card.id === 'fixture.test-dimension' && card.type === 'dimension'
      ? { ...card, ...override }
      : card
  )
}

function request(
  override: Partial<Parameters<SimulateAiCampaignsUseCase['execute']>[0]> = {}
) {
  return {
    dimensionCardId: 'fixture.test-dimension',
    aiCount: 2,
    runs: 3,
    seed: 42,
    settings: SETTINGS,
    ...override,
  }
}

describe('SimulateAiCampaignsUseCase', () => {
  beforeEach(() => {
    configs = new InMemoryGameConfigRepository()
    catalog = new InMemoryCardCatalog()
    const fixture = makeFixtureContent()
    catalog.collections = fixture.collections
    catalog.cards = fixture.cards
    catalog.classes = fixture.classes
    sut = new SimulateAiCampaignsUseCase(
      new GetGameConfigUseCase(configs),
      catalog,
      fixedClock()
    )
  })

  it('REQ-283: reutiliza as cartas da coleção carregada na simulação', async () => {
    withQuickCompletion()
    const find = vi.spyOn(catalog, 'findCard')
    const result = await sut.execute(
      request({ settings: { ...SETTINGS, maxRounds: 3 } })
    )
    expect(result.isRight()).toBe(true)
    expect(find).not.toHaveBeenCalledWith(SHARD_EVENT.id)
  })

  it('REQ-197: roda as execuções em ordem, com seed + i, até o teto quando a dimensão não conclui', async () => {
    const result = await sut.execute(
      request({ settings: { ...SETTINGS, maxRounds: 3 } })
    )

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    const { report } = result.value
    expect(report.request).toEqual({
      dimensionCardId: 'fixture.test-dimension',
      aiCount: 2,
      runs: 3,
      seed: 42,
    })
    expect(report.maxRounds).toBe(3)
    expect(report.runs.map(({ index, seed }) => [index, seed])).toEqual([
      [0, 42],
      [1, 43],
      [2, 44],
    ])
    for (const run of report.runs) {
      expect(run.completed).toBe(false)
      expect(run.rounds).toBe(3)
    }
    expect(report.summary.completionRate).toBe(0)
    expect(report.summary.meanRoundsToComplete).toBeNull()
    expect(report.targets.roundsToComplete).toEqual({
      target: 60,
      value: null,
      met: false,
    })
  })

  it('REQ-197: para na primeira conclusão; a rodada da conclusão conta', async () => {
    withQuickCompletion()

    const result = await sut.execute(request({ aiCount: 1, runs: 2 }))

    if (result.isLeft()) throw result.value
    const { runs, summary } = result.value.report
    for (const run of runs) {
      expect(run.completed).toBe(true)
      expect(run.rounds).toBeGreaterThanOrEqual(1)
      expect(run.rounds).toBeLessThanOrEqual(SETTINGS.maxRounds)
    }
    expect(summary.completionRate).toBe(1)
    expect(summary.meanRoundsToComplete).toBe(
      runs.reduce((sum, { rounds }) => sum + rounds, 0) / runs.length
    )
  })

  it('REQ-197/D-160: a conclusão não prepara a sucessora (sucessora inválida não falha)', async () => {
    withQuickCompletion()
    catalog.collections = [
      ...catalog.collections,
      { id: 'fixture-next', name: 'Seguinte' },
    ]
    catalog.cards = [
      ...catalog.cards,
      // Sem zonas na coleção: preparar esta dimensão daria DIMENSION_INVALID.
      makeDimensionCard({
        id: 'fixture-next.dimension',
        collectionId: 'fixture-next',
        releaseOrder: 2,
      }),
    ]

    const result = await sut.execute(request({ aiCount: 1, runs: 1 }))

    expect(result.isRight()).toBe(true)
    if (result.isLeft()) return
    expect(result.value.report.runs[0].completed).toBe(true)
  })

  it('REQ-197: mesmo pedido, configuração e conteúdo → relatório idêntico', async () => {
    const first = await sut.execute(
      request({ settings: { ...SETTINGS, maxRounds: 5 } })
    )
    const second = await sut.execute(
      request({ settings: { ...SETTINGS, maxRounds: 5 } })
    )

    expect(first.isRight()).toBe(true)
    expect(second.value).toEqual(first.value)
  })

  it('REQ-197: cada execução é independente (a execução i é a de semente seed + i)', async () => {
    const settings = { ...SETTINGS, maxRounds: 5 }
    const batch = await sut.execute(request({ runs: 3, settings }))
    const single = await sut.execute(request({ runs: 1, seed: 44, settings }))

    if (batch.isLeft()) throw batch.value
    if (single.isLeft()) throw single.value
    expect({ ...batch.value.report.runs[2], index: 0 }).toEqual(
      single.value.report.runs[0]
    )
  })

  it('REQ-197: nada muda na configuração nem no conteúdo', async () => {
    const before = await new GetGameConfigUseCase(configs).execute()
    const cards = structuredClone(catalog.cards)

    await sut.execute(request({ settings: { ...SETTINGS, maxRounds: 3 } }))

    const after = await new GetGameConfigUseCase(configs).execute()
    expect(after.value.config.values).toEqual(before.value.config.values)
    expect(catalog.cards).toEqual(cards)
  })

  it('REQ-198: conta os nocautes pelos eventos e calcula a taxa por 100 rodadas-membro', async () => {
    // REQ-282: ameaça inicial baixa, mas o dano acumulado sem fuga derruba a IA.
    const ambush = makeCombatEventCard({
      id: 'fixture.ambush',
      noEscape: true,
      goodOutcome: { text: 'Nada.', steps: [] },
      badOutcome: { text: 'Nada.', steps: [] },
      enemies: [
        makeEnemy({
          count: 1,
          health: 200,
          modifiers: {
            attack: 5,
            defense: 50,
            accuracy: 200,
            evasion: 0,
            celerity: 200,
            piercing: 50,
            reflection: 0,
          },
        }),
      ],
    })
    catalog.cards = [...catalog.cards, ambush]
    withDimension({
      eventDecks: ['urban', 'forest'].map((zoneType) => ({
        zoneType: zoneType as 'urban' | 'forest',
        cards: [{ cardId: ambush.id, copies: 3 }],
      })),
    })
    const update = new UpdateGameConfigUseCase(configs, catalog)
    const patched = await update.execute({
      patch: {
        aiPlayerPriorities: [
          'quests',
          'peak',
          'gold',
          'dimensionCompletion',
          'avoidKnockout',
        ],
      },
    })
    expect(patched.isRight()).toBe(true)

    const result = await sut.execute(
      request({ settings: { ...SETTINGS, maxRounds: 20 } })
    )

    if (result.isLeft()) throw result.value
    const { runs, summary } = result.value.report
    const knockouts = runs.reduce((sum, run) => sum + run.knockouts, 0)
    expect(knockouts).toBeGreaterThan(0)
    for (const run of runs) {
      expect(run.knockoutsPer100Rounds).toBe(
        Math.round((run.knockouts * 10000) / (2 * run.rounds)) / 100
      )
    }
    const memberRounds = runs.reduce((sum, run) => sum + 2 * run.rounds, 0)
    expect(summary.knockoutsPer100Rounds).toBe(
      Math.round((knockouts * 10000) / memberRounds) / 100
    )
  })

  it.each([
    ['inexistente', 'fixture.nope'],
    ['que não é Carta de Dimensão', 'fixture.gray-harbor'],
  ])(
    'REQ-200: dimensão %s → CARD_NOT_FOUND, sem simular',
    async (_, dimensionCardId) => {
      const result = await sut.execute(request({ dimensionCardId }))

      expect(result.value).toBeInstanceOf(CardNotFoundError)
    }
  )

  it('REQ-197: preparação da dimensão falha → DIMENSION_INVALID', async () => {
    withDimension({ arrivalZoneTitle: 'Cidade Que Não Existe' })

    const result = await sut.execute(request())

    expect(result.value).toBeInstanceOf(DimensionInvalidError)
    expect(result.value).toMatchObject({
      code: 'DIMENSION_INVALID',
      details: { dimensionCardId: 'fixture.test-dimension' },
    })
  })
})
