import { type Either, left, right } from '@/core/error/either'
import { Clock } from '@/core/ports/clock'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { toEditorAbility } from '@/domain/catalog/application/use-cases/_shared/editor-ability'
import type { TEditorAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

export type TDuplicateAbilityUseCaseRequest = { abilityId: string }

export type TDuplicateAbilityUseCaseResponse = Either<
  AbilityNotFoundError,
  { editorAbility: TEditorAbility }
>

/**
 * REQ-259: rascunho igual, com id `<id>-copia`, ou `-copia-2`, `-copia-3`…
 * (o primeiro livre). Não valida de novo, como a cópia de carta.
 */
export class DuplicateAbilityUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly clock: Clock
  ) {}

  async execute({
    abilityId,
  }: TDuplicateAbilityUseCaseRequest): Promise<TDuplicateAbilityUseCaseResponse> {
    const source = await this.contentStore.findAbility(abilityId)
    if (!source) return left(new AbilityNotFoundError())

    const base = `${abilityId}-copia`
    let id = base
    for (let n = 2; await this.contentStore.findAbility(id); n += 1) {
      id = `${base}-${n}`
    }

    const stored = {
      ability: { ...source.ability, id },
      status: 'draft' as const,
      updatedAt: this.clock.now().toISOString(),
    }
    await this.contentStore.saveAbility(stored)
    return right({
      editorAbility: await toEditorAbility(this.contentStore, stored),
    })
  }
}
