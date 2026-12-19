import { type Either, left, right } from '@/core/error/either'
import { Clock } from '@/core/ports/clock'
import { AbilityInputParser } from '@/domain/catalog/application/repositories/ability-input-parser'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { AbilityNotFoundError } from '@/domain/catalog/application/use-cases/_errors/ability-not-found-error'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { ContentLockedError } from '@/domain/catalog/application/use-cases/_errors/content-locked-error'
import { loadAbilityUsages } from '@/domain/catalog/application/use-cases/_shared/ability-usage'
import {
  toEditorAbility,
  withoutSpecializationNames,
} from '@/domain/catalog/application/use-cases/_shared/editor-ability'
import { abilityEditFields } from '@/domain/catalog/enterprise/ability-references'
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
 * REQ-259, REQ-262. Ordem: habilidade (404), formato e regras (400), id novo
 * de habilidade publicada (409 `CONTENT_LOCKED`), id novo já usado (409),
 * carta que a usa e ficaria inválida (400 com `details.usedBy`). Substitui
 * inteira e mantém o status; rascunho com id novo é renomeado, a menos que
 * cartas o usem (D-215 a).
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

    const users =
      (await loadAbilityUsages(this.contentStore)).get(abilityId) ?? []
    if (users.length > 0) {
      // Renomear deixaria as cartas com o id velho (D-215 a); senão, só quem quebra.
      const broken = renamed
        ? { fields: ['id'], affected: users }
        : users.reduce(
            (acc, { usage, card }) => {
              const fields = abilityEditFields(card, ability)
              return fields.length === 0
                ? acc
                : {
                    fields: [...new Set([...acc.fields, ...fields])],
                    affected: [...acc.affected, { usage, card }],
                  }
            },
            { fields: [] as string[], affected: [] as typeof users }
          )
      if (broken.affected.length > 0) {
        return left(
          new ContentInvalidError(
            broken.fields.map((path) => ({ path, reason: 'abilityInUse' })),
            broken.affected.map(({ usage }) => usage)
          )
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
