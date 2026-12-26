import { type Either, left, right } from '@/core/error/either'

/** Tolerância de transporte do contrato, não valor do Apêndice A (D-229 f). */
const MAX_GAP_MS = 60_000

/** Tempo da partida na dimensão atual (README 28.1; REQ-301, D-229). */
export type TPlayTime = Readonly<{
  elapsedMs: number
  /** Instante do último `active` (ISO 8601); `null` = sem marca. */
  markedAt: string | null
}>

export type TPlayTimeState = 'active' | 'paused'

/** Motivos de CONTRATO FEAT-48 (`PlayTimeInvalidDetails`). */
export type TPlayTimeIssue =
  | { field: null; reason: 'invalidBody' }
  | { field: 'state'; reason: 'required' | 'invalidValue' }

/** Soma o intervalo pendente, se couber no limite, e apaga a marca. */
export function settlePlayTime(
  playTime: TPlayTime | undefined,
  at: Date
): TPlayTime {
  const { elapsedMs, markedAt } = playTime ?? { elapsedMs: 0, markedAt: null }
  const gap = markedAt === null ? 0 : at.getTime() - Date.parse(markedAt)
  const counts = gap > 0 && gap <= MAX_GAP_MS
  return { elapsedMs: elapsedMs + (counts ? gap : 0), markedAt: null }
}

export function countPlayTime(
  playTime: TPlayTime | undefined,
  state: TPlayTimeState,
  at: Date
): TPlayTime {
  const settled = settlePlayTime(playTime, at)
  return state === 'active'
    ? { ...settled, markedAt: at.toISOString() }
    : settled
}

export function playTimeSeconds(playTime: TPlayTime | undefined): number {
  return Math.floor((playTime?.elapsedMs ?? 0) / 1000)
}

/** Corpo de `POST …/play-time` (REQ-302); campo a mais é ignorado. */
export function parsePlayTimeRequest(
  body: unknown
): Either<TPlayTimeIssue, TPlayTimeState> {
  if (typeof body !== 'object' || body === null || Array.isArray(body))
    return left({ field: null, reason: 'invalidBody' })
  const state = 'state' in body ? body.state : undefined
  if (state === undefined) return left({ field: 'state', reason: 'required' })
  if (state !== 'active' && state !== 'paused')
    return left({ field: 'state', reason: 'invalidValue' })
  return right(state)
}
