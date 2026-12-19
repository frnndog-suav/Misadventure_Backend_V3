import type { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import type {
  TClassDefinition,
  TSpecializationRef,
} from '@/domain/catalog/enterprise/value-objects/card'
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
 * `EditorAbility`: a habilidade com os `name` das especializações. `usedBy`
 * ainda é vazio: as cartas só passam a citar a lista na T-205 (D-212 a).
 */
export async function toEditorAbility(
  contentStore: Pick<ContentStore, 'listEditorClasses'>,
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
    usedBy: [],
  }
}
