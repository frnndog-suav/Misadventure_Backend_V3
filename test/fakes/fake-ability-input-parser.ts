import { type Either, left, right } from '@/core/error/either'
import { AbilityInputParser } from '@/domain/catalog/application/repositories/ability-input-parser'
import {
  isRecord,
  type TContentIssue,
} from '@/domain/catalog/enterprise/value-objects/content'
import type { TLibraryAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

/**
 * Parser de mentira (o real é o Zod do infra): aceita qualquer objeto com
 * `id` texto como `TLibraryAbility`. `issues` força problemas de formato.
 */
export class FakeAbilityInputParser extends AbilityInputParser {
  public issues: TContentIssue[] | null = null

  parse(raw: unknown): Either<TContentIssue[], TLibraryAbility> {
    if (this.issues) return left(this.issues)
    if (!isRecord(raw)) return left([{ path: '', reason: 'notAnObject' }])
    if (typeof raw.id !== 'string') {
      return left([{ path: 'id', reason: 'required' }])
    }
    return right(raw as unknown as TLibraryAbility)
  }
}
