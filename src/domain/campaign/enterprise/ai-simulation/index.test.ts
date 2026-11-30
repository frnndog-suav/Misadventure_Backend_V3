import { describe, expect, it } from 'vitest'

import { aiSimulationReport, aiSimulationRun } from '.'

const REQUEST = {
  dimensionCardId: 'fixture.test-dimension',
  aiCount: 3,
  runs: 3,
  seed: 42,
}

const SETTINGS = {
  maxRounds: 200,
  targetMaxKnockoutsPer100Rounds: 10,
  targetMaxRoundsToComplete: 60,
}

describe('Relatório da simulação (REQ-198, REQ-199)', () => {
  it('REQ-198: nocautes por 100 rodadas-membro com 2 casas, meio para cima', () => {
    expect(
      aiSimulationRun({
        index: 1,
        seed: 43,
        aiCount: 3,
        completed: true,
        rounds: 7,
        knockouts: 2,
      })
    ).toEqual({
      index: 1,
      seed: 43,
      completed: true,
      rounds: 7,
      knockouts: 2,
      // 2 × 100 ÷ 21 = 9,5238…
      knockoutsPer100Rounds: 9.52,
    })
    // 1 × 100 ÷ (8 × 200) = 0,0625 → 0,06
    expect(
      aiSimulationRun({
        index: 0,
        seed: 1,
        aiCount: 8,
        completed: false,
        rounds: 200,
        knockouts: 1,
      }).knockoutsPer100Rounds
    ).toBe(0.06)
    // 1 × 100 ÷ (2 × 16) = 3,125 → 3,13 (meio para cima)
    expect(
      aiSimulationRun({
        index: 0,
        seed: 1,
        aiCount: 2,
        completed: false,
        rounds: 16,
        knockouts: 1,
      }).knockoutsPer100Rounds
    ).toBe(3.13)
  })

  it('REQ-199: resumo e metas a partir das execuções, na ordem de index', () => {
    const runs = [
      { completed: true, rounds: 10, knockouts: 3 },
      { completed: false, rounds: 200, knockouts: 0 },
      { completed: true, rounds: 15, knockouts: 1 },
    ].map((run, index) =>
      aiSimulationRun({ index, seed: 42 + index, aiCount: 3, ...run })
    )

    const report = aiSimulationReport(REQUEST, SETTINGS, runs)

    expect(report).toEqual({
      request: REQUEST,
      maxRounds: 200,
      runs,
      summary: {
        // 2 ÷ 3 = 0,666… → 0,67
        completionRate: 0.67,
        // (10 + 15) ÷ 2
        meanRoundsToComplete: 12.5,
        // 4 × 100 ÷ (3 × 225) = 0,5925… → 0,59
        knockoutsPer100Rounds: 0.59,
      },
      targets: {
        knockoutsPer100Rounds: { target: 10, value: 0.59, met: true },
        roundsToComplete: { target: 60, value: 12.5, met: true },
      },
    })
  })

  it('REQ-199: sem execução concluída, média null e meta de rodadas não atingida', () => {
    const runs = [0, 1].map((index) =>
      aiSimulationRun({
        index,
        seed: 42 + index,
        aiCount: 1,
        completed: false,
        rounds: 1,
        knockouts: 1,
      })
    )

    const report = aiSimulationReport(
      { ...REQUEST, aiCount: 1, runs: 2 },
      { ...SETTINGS, maxRounds: 1 },
      runs
    )

    expect(report.summary).toEqual({
      completionRate: 0,
      meanRoundsToComplete: null,
      knockoutsPer100Rounds: 100,
    })
    expect(report.targets).toEqual({
      knockoutsPer100Rounds: { target: 10, value: 100, met: false },
      roundsToComplete: { target: 60, value: null, met: false },
    })
  })

  it('REQ-199: meta atingida no limite (valor igual ao alvo)', () => {
    const runs = [
      aiSimulationRun({
        index: 0,
        seed: 0,
        aiCount: 1,
        completed: true,
        rounds: 10,
        knockouts: 1,
      }),
    ]

    const report = aiSimulationReport(
      { ...REQUEST, aiCount: 1, runs: 1 },
      {
        maxRounds: 200,
        targetMaxKnockoutsPer100Rounds: 10,
        targetMaxRoundsToComplete: 10,
      },
      runs
    )

    expect(report.summary.completionRate).toBe(1)
    expect(report.targets).toEqual({
      knockoutsPer100Rounds: { target: 10, value: 10, met: true },
      roundsToComplete: { target: 10, value: 10, met: true },
    })
  })
})
