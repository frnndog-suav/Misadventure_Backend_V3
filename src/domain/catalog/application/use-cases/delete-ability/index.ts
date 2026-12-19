import { type Either, left, right } from '@/core/error/either'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'

export type TDeleteAbilityUseCaseRequest = { abilityId: string }

export type TDeleteAbilityUseCaseResponse = Either<AbilityNotFoundError, null>

/**
 * REQ-259: remove a habilidade. A recusa `CONTENT_IN_USE` (REQ-262) entra na
 * T-206, junto do `usedBy` real.
 */
export class DeleteAbilityUseCase {
  constructor(private readonly contentStore: ContentStore) {}

  async execute({
    abilityId,
  }: TDeleteAbilityUseCaseRequest): Promise<TDeleteAbilityUseCaseResponse> {
    if (!(await this.contentStore.findAbility(abilityId))) {
      return left(new AbilityNotFoundError())
    }
    await this.contentStore.deleteAbility(abilityId)
    return right(null)
  }
}
