import { abilityRuleIssues } from '@/domain/catalog/enterprise/catalog-integrity'
import type {
  TClassDefinition,
  TEquipmentSlot,
  TPlayerClass,
  TRarity,
  TSpecializationRef,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TContentIssue } from '@/domain/catalog/enterprise/value-objects/content'
import type {
  TAbilityEquipmentRestriction,
  TLibraryAbility,
} from '@/domain/catalog/enterprise/value-objects/library-ability'

/** Minúsculas e sem acentos (etiquetas): `Espada` casa com `espada`. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function specializationExists(
  ref: TSpecializationRef,
  classes: readonly TClassDefinition[]
): boolean {
  return classes.some(
    (definition) =>
      definition.playerClass === ref.classId &&
      (definition.specializations ?? []).some(
        ({ id }) => id === ref.specializationId
      )
  )
}

/**
 * REQ-259: regras da habilidade da lista que o formato não expressa. `classes`
 * são as classes do conteúdo (todas as coleções, rascunhos inclusive).
 * O caminho dos problemas parte da raiz da habilidade (`amplify.maxUnits`).
 */
export function libraryAbilityIssues(
  ability: TLibraryAbility,
  classes: readonly TClassDefinition[]
): TContentIssue[] {
  const issues: TContentIssue[] = abilityRuleIssues(
    ability,
    ability.holder === 'enemy'
  ).map(({ field, reason }) => ({
    path: field.replace(/\[(\d+)\]/g, '.$1'),
    reason,
  }))

  const restriction = ability.specializationRestriction ?? []
  if (ability.holder === 'enemy') {
    if (ability.classRestriction.length > 0) {
      issues.push({
        path: 'classRestriction',
        reason: 'enemyAbilityRestricted',
      })
    }
    if (restriction.length > 0) {
      issues.push({
        path: 'specializationRestriction',
        reason: 'enemyAbilityRestricted',
      })
    }
  }

  if (
    ability.telegraphed &&
    (ability.holder !== 'enemy' ||
      ability.form === 'passive' ||
      ability.form === 'channeled')
  ) {
    issues.push({ path: 'telegraphed', reason: 'telegraphNotAllowed' })
  }

  restriction.forEach((ref, index) => {
    if (!specializationExists(ref, classes)) {
      issues.push({
        path: `specializationRestriction.${index}`,
        reason: 'unknownSpecialization',
      })
    }
  })
  ability.equipmentRestriction.specializations.forEach((ref, index) => {
    if (!specializationExists(ref, classes)) {
      issues.push({
        path: `equipmentRestriction.specializations.${index}`,
        reason: 'unknownSpecialization',
      })
    }
  })
  return issues
}

/** O equipamento (real ou descrito num filtro) contra a restrição (README 17.3 forma 3). */
export type TEquipmentDescription = Readonly<{
  slot: TEquipmentSlot | null
  tags: readonly string[]
  rarity: TRarity | null
  classes: readonly TPlayerClass[]
  specializations: readonly TSpecializationRef[]
}>

function sameRef(a: TSpecializationRef, b: TSpecializationRef): boolean {
  return a.classId === b.classId && a.specializationId === b.specializationId
}

/**
 * REQ-260: "E" entre critérios preenchidos, "ou" dentro de cada um; vazio não
 * restringe (D-211 a). O critério de classe junta `classes` e `specializations`:
 * cumpre quando a restrição do equipamento inclui ao menos uma classe ou
 * especialização listada.
 */
export function satisfiesEquipmentRestriction(
  restriction: TAbilityEquipmentRestriction,
  equipment: TEquipmentDescription
): boolean {
  if (
    restriction.slots.length > 0 &&
    !(equipment.slot !== null && restriction.slots.includes(equipment.slot))
  ) {
    return false
  }
  if (restriction.tags.length > 0) {
    const wanted = new Set(restriction.tags.map(normalize))
    if (!equipment.tags.some((tag) => wanted.has(normalize(tag)))) return false
  }
  if (
    restriction.rarities.length > 0 &&
    !(
      equipment.rarity !== null &&
      restriction.rarities.includes(equipment.rarity)
    )
  ) {
    return false
  }
  if (
    restriction.classes.length > 0 ||
    restriction.specializations.length > 0
  ) {
    const byClass = equipment.classes.some((id) =>
      restriction.classes.includes(id)
    )
    const bySpecialization = equipment.specializations.some((ref) =>
      restriction.specializations.some((listed) => sameRef(listed, ref))
    )
    if (!byClass && !bySpecialization) return false
  }
  return true
}
