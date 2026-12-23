import { isDeepStrictEqual } from 'node:util'
import { GameConfig } from '@/domain/lab/enterprise/value-objects/game-config'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { FileContentStore } from '@/infra/content/file-content-store'
import { loadContent } from '@/infra/content/load-content'
import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'

import { fixedClock } from '../../../test/fakes/fixed-clock'
import { InMemoryGameConfigRepository } from '../../../test/repositories/in-memory-game-config-repository'
import { SimulateAiCampaignsUseCase } from '@/domain/campaign/application/use-cases/simulate-ai-campaigns'

/**
 * REQ-197, D-165(a): relatórios congelados antes da otimização. Mesmo pedido,
 * configuração e conteúdo → relatório idêntico. Regenerar só de propósito:
 * `UPDATE_GOLDEN=1 npx vitest run <este arquivo>`.
 */
const ROOT = join(process.cwd(), 'test/fixtures/content')
const GOLDEN = join(process.cwd(), 'test/fixtures/simulation/golden.json')

const CASES = [
  {
    name: '2 IAs, 5 execuções, 200 rodadas',
    aiCount: 2,
    runs: 5,
    maxRounds: 200,
  },
  {
    name: '6 IAs, 3 execuções, 200 rodadas',
    aiCount: 6,
    runs: 3,
    maxRounds: 200,
  },
  {
    name: '2 IAs, 2 execuções, teto 300',
    aiCount: 2,
    runs: 2,
    maxRounds: 300,
  },
  {
    name: '6 IAs, 1 execução, teto 300',
    aiCount: 6,
    runs: 1,
    maxRounds: 300,
  },
]

async function simulate(
  aiCount: number,
  runs: number,
  maxRounds?: number,
  seed = 42,
  tolerance?: number
) {
  const loaded = await loadContent(ROOT)
  if (!loaded.ok) throw new Error('Conteúdo de teste inválido.')
  const repository = new InMemoryGameConfigRepository()
  if (tolerance !== undefined) {
    repository.item = GameConfig.create({
      ...GameConfig.withDefaults().values,
      aiPriorityTolerancePercent: tolerance,
    })
  }
  const config = new GetGameConfigUseCase(repository)
  const { values } = (await config.execute()).value.config
  const sut = new SimulateAiCampaignsUseCase(
    config,
    new FileContentStore(ROOT, loaded.content),
    fixedClock()
  )
  const result = await sut.execute({
    dimensionCardId: 'fixture.test-dimension',
    aiCount,
    runs,
    seed,
    settings: {
      maxRounds: maxRounds ?? values.aiSimulationMaxRounds,
      targetMaxKnockoutsPer100Rounds: 10,
      targetMaxRoundsToComplete: 60,
    },
  })
  if (result.isLeft()) throw new Error('Simulação recusada.')
  return result.value.report
}

describe('SimulateAiCampaignsUseCase — regressão de desempenho (D-165)', () => {
  it('REQ-197: relatórios idênticos aos congelados', async () => {
    const actual: Record<string, unknown> = {}
    for (const { name, aiCount, runs, maxRounds } of CASES)
      actual[name] = await simulate(aiCount, runs, maxRounds)

    if (process.env.UPDATE_GOLDEN || !existsSync(GOLDEN))
      writeFileSync(GOLDEN, JSON.stringify(actual, null, 2) + '\n')
    const golden: unknown = JSON.parse(readFileSync(GOLDEN, 'utf8'))
    expect(JSON.parse(JSON.stringify(actual))).toEqual(golden)
  }, 120_000)
})

const BASELINE = join(process.cwd(), 'test/fixtures/simulation/feat-44.json')

it.runIf(process.env.MEASURE_AI === '1')(
  'REQ-283: mede a carga máxima em processo',
  async () => {
    const report = await simulate(6, 100, 300)
    expect(report.runs).toHaveLength(100)
    expect(report.maxRounds).toBe(300)
  },
  180_000
)

it('REQ-277: compara a IA com a linha de base da T-218 e verifica o determinismo', async () => {
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as Awaited<
    ReturnType<typeof simulate>
  >[]
  for (const [index, { aiCount, seed }] of [
    { aiCount: 2, seed: 42 },
    { aiCount: 6, seed: 7 },
  ].entries()) {
    const run = () => simulate(aiCount, 20, undefined, seed)
    const current = await run()
    const original = baseline[index]
    expect(current.request).toEqual(original.request)
    expect(current.maxRounds).toBe(original.maxRounds)
    expect(original.runs).toHaveLength(20)
    console.log(`REQ-277 · ${aiCount} IAs · semente ${seed}`, {
      'T-218': original.summary,
      atual: current.summary,
    })
    expect(await run()).toEqual(current)
    expect(current.summary.completionRate).toBeGreaterThanOrEqual(
      original.summary.completionRate
    )
    expect(current.summary.knockoutsPer100Rounds).toBeLessThanOrEqual(
      original.summary.knockoutsPer100Rounds
    )
  }
}, 180_000)

it.each([
  { aiCount: 2, seed: 42 },
  { aiCount: 6, seed: 7 },
])(
  'REQ-285: compara 0% e o padrão com $aiCount IAs, semente $seed',
  async ({ aiCount, seed }) => {
    expect(GameConfig.withDefaults().values.aiPriorityTolerancePercent).toBe(5)
    const run = (tolerance?: number) =>
      simulate(aiCount, 20, undefined, seed, tolerance)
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
