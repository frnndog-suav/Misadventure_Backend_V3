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
    name: '2 IAs, 2 execuções, teto 1000',
    aiCount: 2,
    runs: 2,
    maxRounds: 1000,
  },
  {
    name: '6 IAs, 1 execução, teto 1000',
    aiCount: 6,
    runs: 1,
    maxRounds: 1000,
  },
]

async function simulate(aiCount: number, runs: number, maxRounds: number) {
  const loaded = await loadContent(ROOT)
  if (!loaded.ok) throw new Error('Conteúdo de teste inválido.')
  const sut = new SimulateAiCampaignsUseCase(
    new GetGameConfigUseCase(new InMemoryGameConfigRepository()),
    new FileContentStore(ROOT, loaded.content),
    fixedClock()
  )
  const result = await sut.execute({
    dimensionCardId: 'fixture.test-dimension',
    aiCount,
    runs,
    seed: 42,
    settings: {
      maxRounds,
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
