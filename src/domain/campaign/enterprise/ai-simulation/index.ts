/** Pedido já validado da simulação (REQ-197; CONTRATO FEAT-24 `AiSimulationRequest`). */
export interface TAiSimulationRequest {
  dimensionCardId: string
  aiCount: number
  runs: number
  seed: number
}

/** Teto de rodadas e metas vigentes (D-159), lidos da configuração pelo chamador. */
export interface TAiSimulationSettings {
  maxRounds: number
  targetMaxKnockoutsPer100Rounds: number
  targetMaxRoundsToComplete: number
}

export interface TAiSimulationRun {
  index: number
  seed: number
  completed: boolean
  rounds: number
  knockouts: number
  knockoutsPer100Rounds: number
}

export interface TAiSimulationTarget {
  target: number
  value: number | null
  met: boolean
}

export interface TAiSimulationReport {
  request: TAiSimulationRequest
  maxRounds: number
  runs: TAiSimulationRun[]
  summary: {
    completionRate: number
    meanRoundsToComplete: number | null
    knockoutsPer100Rounds: number
  }
  targets: {
    knockoutsPer100Rounds: TAiSimulationTarget
    roundsToComplete: TAiSimulationTarget
  }
}

/**
 * `numerator ÷ denominator` com 2 casas, meio para cima (CONTRATO FEAT-24),
 * em inteiros para não sofrer com ponto flutuante. Só valores não negativos.
 */
function round2(numerator: number, denominator: number): number {
  return Math.floor((200 * numerator + denominator) / (2 * denominator)) / 100
}

/** Métricas de uma execução terminada (REQ-198). */
export function aiSimulationRun(input: {
  index: number
  seed: number
  aiCount: number
  completed: boolean
  rounds: number
  knockouts: number
}): TAiSimulationRun {
  const { index, seed, aiCount, completed, rounds, knockouts } = input
  return {
    index,
    seed,
    completed,
    rounds,
    knockouts,
    knockoutsPer100Rounds: round2(knockouts * 100, aiCount * rounds),
  }
}

function target(goal: number, value: number | null): TAiSimulationTarget {
  return { target: goal, value, met: value !== null && value <= goal }
}

/** Resumo e metas do conjunto de execuções (REQ-199). */
export function aiSimulationReport(
  request: TAiSimulationRequest,
  settings: TAiSimulationSettings,
  runs: TAiSimulationRun[]
): TAiSimulationReport {
  const completed = runs.filter((run) => run.completed)
  const knockouts = runs.reduce((sum, run) => sum + run.knockouts, 0)
  const memberRounds = runs.reduce(
    (sum, run) => sum + request.aiCount * run.rounds,
    0
  )
  const summary = {
    completionRate: round2(completed.length, runs.length),
    meanRoundsToComplete: completed.length
      ? round2(
          completed.reduce((sum, run) => sum + run.rounds, 0),
          completed.length
        )
      : null,
    knockoutsPer100Rounds: round2(knockouts * 100, memberRounds),
  }
  return {
    request,
    maxRounds: settings.maxRounds,
    runs,
    summary,
    targets: {
      knockoutsPer100Rounds: target(
        settings.targetMaxKnockoutsPer100Rounds,
        summary.knockoutsPer100Rounds
      ),
      roundsToComplete: target(
        settings.targetMaxRoundsToComplete,
        summary.meanRoundsToComplete
      ),
    },
  }
}
