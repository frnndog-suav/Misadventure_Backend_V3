import { type Either, left, right } from '@/core/error/either'
import { AbilityInputParser } from '@/domain/catalog/application/repositories/ability-input-parser'
import {
  isRecord,
  type TContentIssue,
} from '@/domain/catalog/enterprise/value-objects/content'
import type { TLibraryAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

import { libraryAbilitySchema } from './card-schemas'
import { toContentIssues, zodLocale } from './zod-card-input-parser'

/**
 * Formato do `AbilityInput` com o schema Zod do conteúdo (D-24). Caminho com
 * pontos e índices (`equipmentRestriction.slots.0`); campo desconhecido vira
 * um problema no próprio campo.
 */
export class ZodAbilityInputParser extends AbilityInputParser {
  parse(raw: unknown): Either<TContentIssue[], TLibraryAbility> {
    if (!isRecord(raw)) return left([{ path: '', reason: 'notAnObject' }])

    const parsed = libraryAbilitySchema.safeParse(raw, { error: zodLocale })
    if (parsed.success) return right(parsed.data as TLibraryAbility)
    return left(toContentIssues(parsed.error.issues))
  }
}
