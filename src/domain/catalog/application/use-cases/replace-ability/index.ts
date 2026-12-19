import { type Either, left, right } from '@/core/error/either'
import { Clock } from '@/core/ports/clock'
import { AbilityInputParser } from '@/domain/catalog/application/repositories/ability-input-parser'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { ContentLockedError } from '@/domain/catalog/application/use-cases/_errors/content-locked-error'
import {
  toEditorAbility,
  withoutSpecializationNames,
} from '@/domain/catalog/application/use-cases/_shared/editor-ability'
import { libraryAbilityIssues } from '@/domain/catalog/enterprise/library-ability'
import type { TEditorAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

export type TReplaceAbilityUseCaseRequest = {
  abilityId: string
  body: unknown
}

export type TReplaceAbilityUseCaseResponse = Either<
  | AbilityNotFoundError
  | ContentInvalidError
  | ContentLockedError
  | ContentIdTakenError,
  { editorAbility: TEditorAbility }
>

/**
 * REQ-259. Ordem: habilidade (404), formato e regras (400), id novo de
 * habilidade publicada (409 `CONTENT_LOCKED`), id novo já usado (409).
 * Substitui inteira e mantém o status; rascunho com id novo é renomeado.
 */
export class ReplaceAbilityUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly abilityInputParser: AbilityInputParser,
    private readonly clock: Clock
  ) {}

  async execute({
    abilityId,
    body,
  }: TReplaceAbilityUseCaseRequest): Promise<TReplaceAbilityUseCaseResponse> {
    const current = await this.contentStore.findAbility(abilityId)
    if (!current) return left(new AbilityNotFoundError())

    const parsed = this.abilityInputParser.parse(body)
    if (parsed.isLeft()) return left(new ContentInvalidError(parsed.value))

    const ability = withoutSpecializationNames(parsed.value)
    const classes = (await this.contentStore.listEditorClasses()).map(
      ({ classDefinition }) => classDefinition
    )
    const issues = libraryAbilityIssues(ability, classes)
    if (issues.length > 0) return left(new ContentInvalidError(issues))

    const renamed = ability.id !== abilityId
    if (renamed) {
      if (current.status === 'published') return left(new ContentLockedError())
      if (await this.contentStore.findAbility(ability.id)) {
        return left(
          new ContentIdTakenError([{ path: 'id', reason: 'idTaken' }])
        )
      }
    }

    const stored = {
      ability,
      status: current.status,
      updatedAt: this.clock.now().toISOString(),
    }
    await this.contentStore.saveAbility(stored, renamed ? abilityId : undefined)
    return right({
      editorAbility: await toEditorAbility(this.contentStore, stored),
    })
  }
}
