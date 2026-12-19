import { type Either, left, right } from '@/core/error/either'
import { Clock } from '@/core/ports/clock'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { toEditorAbility } from '@/domain/catalog/application/use-cases/_shared/editor-ability'
import { libraryAbilityIssues } from '@/domain/catalog/enterprise/library-ability'
import type { TEditorAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

export type TPublishAbilityUseCaseRequest = { abilityId: string }

export type TPublishAbilityUseCaseResponse = Either<
  AbilityNotFoundError | ContentInvalidError,
  { editorAbility: TEditorAbility }
>

/** REQ-259: revalida e publica; já publicada = sem mudança. */
export class PublishAbilityUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly clock: Clock
  ) {}

  async execute({
    abilityId,
  }: TPublishAbilityUseCaseRequest): Promise<TPublishAbilityUseCaseResponse> {
    const current = await this.contentStore.findAbility(abilityId)
    if (!current) return left(new AbilityNotFoundError())
    if (current.status === 'published') {
      return right({
        editorAbility: await toEditorAbility(this.contentStore, current),
      })
    }

    const classes = (await this.contentStore.listEditorClasses()).map(
      ({ classDefinition }) => classDefinition
    )
    const issues = libraryAbilityIssues(current.ability, classes)
    if (issues.length > 0) return left(new ContentInvalidError(issues))

    const stored = {
      ...current,
      status: 'published' as const,
      updatedAt: this.clock.now().toISOString(),
    }
    await this.contentStore.saveAbility(stored)
    return right({
      editorAbility: await toEditorAbility(this.contentStore, stored),
    })
  }
}
