import { type Either, left, right } from '@/core/error/either'
import { Clock } from '@/core/ports/clock'
import { AbilityInputParser } from '@/domain/catalog/application/repositories/ability-input-parser'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import {
  toEditorAbility,
  withoutSpecializationNames,
} from '@/domain/catalog/application/use-cases/_shared/editor-ability'
import { libraryAbilityIssues } from '@/domain/catalog/enterprise/library-ability'
import type { TEditorAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

export type TCreateAbilityUseCaseRequest = { body: unknown }

export type TCreateAbilityUseCaseResponse = Either<
  ContentInvalidError | ContentIdTakenError,
  { editorAbility: TEditorAbility }
>

/** REQ-259. Ordem: formato e regras (400), id já usado (409). Nasce como rascunho. */
export class CreateAbilityUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly abilityInputParser: AbilityInputParser,
    private readonly clock: Clock
  ) {}

  async execute({
    body,
  }: TCreateAbilityUseCaseRequest): Promise<TCreateAbilityUseCaseResponse> {
    const parsed = this.abilityInputParser.parse(body)
    if (parsed.isLeft()) return left(new ContentInvalidError(parsed.value))

    const ability = withoutSpecializationNames(parsed.value)
    const classes = (await this.contentStore.listEditorClasses()).map(
      ({ classDefinition }) => classDefinition
    )
    const issues = libraryAbilityIssues(ability, classes)
    if (issues.length > 0) return left(new ContentInvalidError(issues))

    if (await this.contentStore.findAbility(ability.id)) {
      return left(new ContentIdTakenError([{ path: 'id', reason: 'idTaken' }]))
    }

    const stored = {
      ability,
      status: 'draft' as const,
      updatedAt: this.clock.now().toISOString(),
    }
    await this.contentStore.saveAbility(stored)
    return right({
      editorAbility: await toEditorAbility(this.contentStore, stored),
    })
  }
}
