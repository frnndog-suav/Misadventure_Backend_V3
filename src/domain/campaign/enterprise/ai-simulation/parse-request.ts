import { type Either, left, right } from '@/core/error/either'

import type { TAiSimulationRequest } from '.'

/** CONTRATO FEAT-24 `AiSimulationInvalidDetails`. */
export type TAiSimulationIssue =
  | { field: null; reason: 'invalidBody' }
  | { field: 'dimensionCardId'; reason: 'required' | 'notString' }
  | {
      field: 'aiCount' | 'runs' | 'seed'
      reason: 'required' | 'notInteger' | 'outOfRange'
    }
  | { field: string; reason: 'unknownKey' }

/** Faixas vigentes: `maxPlayers` e `aiSimulationMaxRuns` da configuração. */
export interface TAiSimulationLimits {
  maxPlayers: number
  maxRuns: number
}

export const AI_SIMULATION_MAX_SEED = 2147483647

const KEYS = ['dimensionCardId', 'aiCount', 'runs', 'seed'] as const

/**
 * Lê o corpo de `POST /lab/ai-simulations` (REQ-197, REQ-200). Problemas na
 * ordem do contrato: `dimensionCardId`, `aiCount`, `runs`, `seed` e depois as
 * chaves a mais, na ordem do pedido.
 */
export function parseAiSimulationRequest(
  input: unknown,
  { maxPlayers, maxRuns }: TAiSimulationLimits
): Either<TAiSimulationIssue[], TAiSimulationRequest> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return left([{ field: null, reason: 'invalidBody' }])
  }
  const body = input as Record<string, unknown>
  const issues: TAiSimulationIssue[] = []

  const { dimensionCardId } = body
  if (dimensionCardId === undefined) {
    issues.push({ field: 'dimensionCardId', reason: 'required' })
  } else if (typeof dimensionCardId !== 'string') {
    issues.push({ field: 'dimensionCardId', reason: 'notString' })
  }

  const aiCount = readInteger(body, 'aiCount', 1, maxPlayers, issues)
  const runs = readInteger(body, 'runs', 1, maxRuns, issues)
  const seed = readInteger(body, 'seed', 0, AI_SIMULATION_MAX_SEED, issues)

  for (const key of Object.keys(body)) {
    if (!(KEYS as readonly string[]).includes(key)) {
      issues.push({ field: key, reason: 'unknownKey' })
    }
  }

  if (
    issues.length > 0 ||
    typeof dimensionCardId !== 'string' ||
    aiCount === null ||
    runs === null ||
    seed === null
  ) {
    return left(issues)
  }
  return right({ dimensionCardId, aiCount, runs, seed })
}

function readInteger(
  body: Record<string, unknown>,
  field: 'aiCount' | 'runs' | 'seed',
  min: number,
  max: number,
  issues: TAiSimulationIssue[]
): number | null {
  const value = body[field]
  if (value === undefined) {
    issues.push({ field, reason: 'required' })
    return null
  }
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    issues.push({ field, reason: 'notInteger' })
    return null
  }
  if (value < min || value > max) {
    issues.push({ field, reason: 'outOfRange' })
    return null
  }
  return value
}
