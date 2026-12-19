import type { Either } from '@/core/error/either'
import type { TContentIssue } from '@/domain/catalog/enterprise/value-objects/content'
import type { TLibraryAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

/**
 * Confere o formato do corpo de uma habilidade (`AbilityInput`, FEAT-43):
 * objeto estrito, enums e tipos. Implementada no infra com os schemas Zod; o
 * domínio não conhece o Zod. Os `path` usam pontos e índices
 * (`equipmentRestriction.slots.0`). Os `name` das especializações são
 * ignorados (só existem na saída).
 */
export abstract class AbilityInputParser {
  abstract parse(raw: unknown): Either<TContentIssue[], TLibraryAbility>
}
