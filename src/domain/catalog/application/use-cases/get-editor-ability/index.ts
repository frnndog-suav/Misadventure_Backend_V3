import { type Either, left, right } from '@/core/error/either'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { toEditorAbility } from '@/domain/catalog/application/use-cases/_shared/editor-ability'
import type { TEditorAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

export type TGetEditorAbilityUseCaseRequest = { abilityId: string }

export type TGetEditorAbilityUseCaseResponse = Either<
  AbilityNotFoundError,
  { editorAbility: TEditorAbility }
>

/** REQ-259: a habilidade da lista com `status` e `usedBy`. */
export class GetEditorAbilityUseCase {
  constructor(private readonly contentStore: ContentStore) {}

  async execute({
    abilityId,
  }: TGetEditorAbilityUseCaseRequest): Promise<TGetEditorAbilityUseCaseResponse> {
    const stored = await this.contentStore.findAbility(abilityId)
    if (!stored) return left(new AbilityNotFoundError())
    return right({
      editorAbility: await toEditorAbility(this.contentStore, stored),
    })
  }
}
