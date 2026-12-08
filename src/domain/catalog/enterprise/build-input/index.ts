import { type Either, left, right } from '@/core/error/either'
import { isRecord } from '@/domain/catalog/enterprise/value-objects/content'

/** CONTRATO FEAT-39, `BuildEntry`. */
export type TBuildEntry = Readonly<{ cardId: string; copies: number }>

/** CONTRATO FEAT-39, `BuildInvalidDetails.fields[]`. */
export type TBuildFieldReason =
  | 'invalidBody'
  | 'required'
  | 'notArray'
  | 'invalidItem'
  | 'notString'
  | 'notNonNegativeInteger'
  | 'duplicateCard'
  | 'unknownKey'

export type TBuildFieldIssue = Readonly<{
  /** `null` só com `invalidBody`; indexado: `build.2.copies`. */
  field: string | null
  reason: TBuildFieldReason
}>

const ENTRY_KEYS = ['cardId', 'copies']

/**
 * A forma de `build` (REQ-231, D-185 b): todos os problemas juntos, na ordem
 * dos itens. Só confere a forma; carta e regras ficam para `checkStartingBuild`.
 * Entradas com `copies: 0` passam (quem confere as ignora).
 */
export function parseBuild(
  raw: unknown
): Either<TBuildFieldIssue[], TBuildEntry[]> {
  if (raw === undefined) {
    return left([{ field: 'build', reason: 'required' }])
  }
  if (!Array.isArray(raw)) {
    return left([{ field: 'build', reason: 'notArray' }])
  }

  const issues: TBuildFieldIssue[] = []
  const entries: TBuildEntry[] = []
  const seen = new Set<string>()

  raw.forEach((item: unknown, index) => {
    const path = `build.${index}`
    if (!isRecord(item)) {
      issues.push({ field: path, reason: 'invalidItem' })
      return
    }

    let valid = true
    if (item.cardId === undefined) {
      issues.push({ field: `${path}.cardId`, reason: 'required' })
      valid = false
    } else if (typeof item.cardId !== 'string') {
      issues.push({ field: `${path}.cardId`, reason: 'notString' })
      valid = false
    } else if (seen.has(item.cardId)) {
      issues.push({ field: `${path}.cardId`, reason: 'duplicateCard' })
      valid = false
    } else {
      seen.add(item.cardId)
    }

    if (item.copies === undefined) {
      issues.push({ field: `${path}.copies`, reason: 'required' })
      valid = false
    } else if (
      typeof item.copies !== 'number' ||
      !Number.isInteger(item.copies) ||
      item.copies < 0
    ) {
      issues.push({ field: `${path}.copies`, reason: 'notNonNegativeInteger' })
      valid = false
    }

    for (const key of Object.keys(item)) {
      if (!ENTRY_KEYS.includes(key)) {
        issues.push({ field: `${path}.${key}`, reason: 'unknownKey' })
        valid = false
      }
    }

    if (valid) {
      entries.push({
        cardId: item.cardId as string,
        copies: item.copies as number,
      })
    }
  })

  if (issues.length > 0) return left(issues)

  return right(entries)
}

/** O corpo do `build-check`: `{ build }` e nada mais. */
export function parseBuildCheckBody(
  body: unknown
): Either<TBuildFieldIssue[], TBuildEntry[]> {
  if (!isRecord(body)) {
    return left([{ field: null, reason: 'invalidBody' }])
  }

  const issues: TBuildFieldIssue[] = []
  const build = parseBuild(body.build)
  if (build.isLeft()) issues.push(...build.value)
  for (const key of Object.keys(body)) {
    if (key !== 'build') issues.push({ field: key, reason: 'unknownKey' })
  }

  if (issues.length > 0) return left(issues)

  return right(build.value as TBuildEntry[])
}
