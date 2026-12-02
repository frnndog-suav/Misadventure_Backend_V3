import { type Either, left, right } from '@/core/error/either'
import {
  isRecord,
  SLUG_PATTERN,
  type TContentIssue,
} from '@/domain/catalog/enterprise/value-objects/content'

/** CONTRATO FEAT-35, `AvatarInput`. */
export type TAvatarInput = { id: string; name: string; assetId: string }

const KNOWN_FIELDS = ['id', 'name', 'assetId']

/**
 * `AvatarInput` (REQ-209): todos os problemas juntos, na ordem `id`, `name`,
 * `assetId` e depois os campos desconhecidos. `name` sai sem espaços nas
 * pontas; `assetId` precisa estar em `assetIds` (os assets existentes).
 */
export function parseAvatarInput(
  raw: unknown,
  assetIds: ReadonlySet<string>
): Either<TContentIssue[], TAvatarInput> {
  if (!isRecord(raw)) return left([{ path: '', reason: 'notAnObject' }])

  const issues: TContentIssue[] = []
  if (typeof raw.id !== 'string' || !SLUG_PATTERN.test(raw.id)) {
    issues.push({ path: 'id', reason: 'invalidIdFormat' })
  }
  if (typeof raw.name !== 'string' || raw.name.trim() === '') {
    issues.push({ path: 'name', reason: 'required' })
  }
  if (typeof raw.assetId !== 'string' || raw.assetId === '') {
    issues.push({ path: 'assetId', reason: 'required' })
  } else if (!assetIds.has(raw.assetId)) {
    issues.push({ path: 'assetId', reason: 'assetNotFound' })
  }
  for (const key of Object.keys(raw)) {
    if (!KNOWN_FIELDS.includes(key)) {
      issues.push({ path: key, reason: 'unknownField' })
    }
  }

  if (issues.length > 0) return left(issues)

  return right({
    id: raw.id as string,
    name: (raw.name as string).trim(),
    assetId: raw.assetId as string,
  })
}
