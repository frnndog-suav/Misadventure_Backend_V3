import { left, right } from '@/core/error/either'
import {
  isRecord,
  SLUG_PATTERN,
  type TContentIssue,
} from '@/domain/catalog/enterprise/value-objects/content'
import { ContentInvalidError } from '../_errors/content-invalid-error'

type TBatchRequest =
  | { mode: 'cards'; collectionId: string; entries: unknown[] }
  | { mode: 'collections'; entries: unknown[] }

function invalid(
  path: string,
  reason: TContentIssue['reason'] = 'invalidFormat'
) {
  return left<ContentInvalidError, TBatchRequest>(
    new ContentInvalidError([{ path, reason }])
  )
}

export function validSlug(value: unknown): value is string {
  return typeof value === 'string' && SLUG_PATTERN.test(value)
}

export function parseImportBatch(body: unknown) {
  if (!isRecord(body)) return invalid('', 'notAnObject')
  if (body.formatVersion !== 1) {
    return invalid('formatVersion', 'unsupportedFormatVersion')
  }
  if (body.mode === 'cards') {
    if (!validSlug(body.collectionId)) {
      return invalid('collectionId', 'invalidIdFormat')
    }
    if (
      !Array.isArray(body.cards) ||
      body.cards.length < 1 ||
      body.cards.length > 500
    ) {
      return invalid('cards')
    }
    return right<ContentInvalidError, TBatchRequest>({
      mode: 'cards',
      collectionId: body.collectionId,
      entries: body.cards,
    })
  }
  if (body.mode !== 'collections') return invalid('mode')
  if (
    !Array.isArray(body.collections) ||
    body.collections.length < 1 ||
    body.collections.length > 20
  ) {
    return invalid('collections')
  }
  const count = body.collections.reduce(
    (sum: number, entry: unknown) =>
      sum +
      (isRecord(entry) && Array.isArray(entry.cards) ? entry.cards.length : 0),
    0
  )
  if (count > 500) return invalid('collections')

  return right<ContentInvalidError, TBatchRequest>({
    mode: 'collections',
    entries: body.collections,
  })
}
