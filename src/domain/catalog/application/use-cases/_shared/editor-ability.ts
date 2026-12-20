import { libraryAbilityIssues } from '@/domain/catalog/enterprise/library-ability'
import type { TContentIssue } from '@/domain/catalog/enterprise/value-objects/content'
import type { TContentReader } from '@/domain/catalog/application/repositories/content-store'
import type {
  TClassDefinition,
  TSpecializationRef,
} from '@/domain/catalog/enterprise/value-objects/card'
import { loadAbilityUsages } from '@/domain/catalog/application/use-cases/_shared/ability-usage'
import type {
  TEditorAbility,
  TLibraryAbility,
  TStoredAbility,
} from '@/domain/catalog/enterprise/value-objects/library-ability'

/** Com o `name` da especialização, lido da definição da classe (só na saída). */
function named(
  refs: readonly TSpecializationRef[],
  classes: readonly TClassDefinition[]
): TSpecializationRef[] {
  return refs.map(({ classId, specializationId }) => {
    const name = classes
      .find((definition) => definition.playerClass === classId)
      ?.specializations?.find(({ id }) => id === specializationId)?.name
    return name === undefined
      ? { classId, specializationId }
      : { classId, specializationId, name }
  })
}

/** O que se grava: as referências a especializações sem `name`. */
export function withoutSpecializationNames(
  ability: TLibraryAbility
): TLibraryAbility {
  const bare = (refs: readonly TSpecializationRef[]) =>
    refs.map(({ classId, specializationId }) => ({ classId, specializationId }))
  return {
    ...ability,
    specializationRestriction: bare(ability.specializationRestriction ?? []),
    equipmentRestriction: {
      ...ability.equipmentRestriction,
      specializations: bare(ability.equipmentRestriction.specializations),
    },
  }
}

/**
 * `EditorAbility`: a habilidade com os `name` das especializações e o
 * `usedBy` real (REQ-262).
 */
export async function toEditorAbility(
  contentStore: TContentReader,
  { ability, status, updatedAt }: TStoredAbility
): Promise<TEditorAbility> {
  const classes = (await contentStore.listEditorClasses()).map(
    ({ classDefinition }) => classDefinition
  )
  return {
    ability: {
      ...ability,
      specializationRestriction: named(
        ability.specializationRestriction ?? [],
        classes
      ),
      equipmentRestriction: {
        ...ability.equipmentRestriction,
        specializations: named(
          ability.equipmentRestriction.specializations,
          classes
        ),
      },
    },
    status,
    updatedAt,
    usedBy:
      (await loadAbilityUsages(contentStore))
        .get(ability.id)
        ?.map(({ usage }) => usage) ?? [],
  }
}

export async function abilityDurationIssues(
  ability: TLibraryAbility,
  exists: (id: string) => Promise<boolean>
): Promise<TContentIssue[]> {
  const issues: TContentIssue[] = []
  for (const [path, effects] of [
    ['effects', ability.effects],
    ['amplify.effectsPerUnit', ability.amplify?.effectsPerUnit ?? []],
  ] as const) {
    for (const [index, { duration }] of effects.entries()) {
      if (
        duration.kind === 'whileAbilityActive' &&
        duration.cardId !== null &&
        !(await exists(duration.cardId))
      )
        issues.push({
          path: path + '.' + index + '.duration.cardId',
          reason: 'unknownCard',
        })
    }
  }
  return issues
}

export async function editorAbilityIssues(
  store: TContentReader,
  ability: TLibraryAbility
) {
  const classes = (await store.listEditorClasses()).map(
    ({ classDefinition }) => classDefinition
  )
  return [
    ...libraryAbilityIssues(ability, classes),
    ...(await abilityDurationIssues(
      ability,
      async (id) => !!(await store.findEditorCard(id))
    )),
  ]
}
