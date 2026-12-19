import { type Either, left, right } from '@/core/error/either'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { AbilityInUseError } from '@/domain/catalog/application/use-cases/_errors/ability-in-use-error'
import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { loadAbilityUsages } from '@/domain/catalog/application/use-cases/_shared/ability-usage'

export type TDeleteAbilityUseCaseRequest = { abilityId: string }

export type TDeleteAbilityUseCaseResponse = Either<
  AbilityNotFoundError | AbilityInUseError,
  null
>

/**
 * REQ-259, REQ-262: remove a habilidade; em uso por carta ou encantamento →
 * `CONTENT_IN_USE` com `details.usedBy` e nada muda.
 */
export class DeleteAbilityUseCase {
  constructor(private readonly contentStore: ContentStore) {}

  async execute({
    abilityId,
  }: TDeleteAbilityUseCaseRequest): Promise<TDeleteAbilityUseCaseResponse> {
    if (!(await this.contentStore.findAbility(abilityId))) {
      return left(new AbilityNotFoundError())
    }
    const usedBy = (await loadAbilityUsages(this.contentStore)).get(abilityId)
    if (usedBy) {
      return left(new AbilityInUseError(usedBy.map(({ usage }) => usage)))
    }
    await this.contentStore.deleteAbility(abilityId)
    return right(null)
  }
}
