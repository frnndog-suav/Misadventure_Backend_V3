import type { TGrantedSpecialization } from '@/domain/campaign/enterprise/zone-quests'
import type {
  TClassDefinition,
  TPlayerClass,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TActivation,
  TEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'

/** Especialização como origem de um efeito (CONTRATO FEAT-60). */
export type TSpecializationSource = Readonly<{
  classId: TPlayerClass
  specializationId: string
}>

/** Origem de um status: o id da carta ou a especialização. */
export type TStatusSource = string | TSpecializationSource

/** Campos de origem gravados no status (CONTRATO FEAT-60, `PlayerStatus`). */
export function statusSourceFields(source: TStatusSource) {
  return typeof source === 'string'
    ? { sourceCardId: source }
    : { sourceCardId: null, sourceSpecialization: source }
}

/**
 * Nome e efeitos do catálogo em cada especialização concedida (REQ-344). Só em
 * memória: o save guarda a concessão e a trava. Fora do catálogo, fica como está.
 */
export function withSpecializationContent(
  specializations: readonly TGrantedSpecialization[],
  classes: readonly TClassDefinition[]
): TGrantedSpecialization[] {
  return specializations.map((entry) => {
    const option = classes
      .find(({ playerClass }) => playerClass === entry.playerClass)
      ?.specializations?.find(({ id }) => id === entry.specializationId)
    return option
      ? { ...entry, name: option.name, effects: option.effects }
      : entry
  })
}

/** As que valem agora: trava cumprida (README 8.2). */
export function activeSpecializations(
  specializations: readonly TGrantedSpecialization[] = []
): {
  source: TSpecializationSource
  name: string
  effects: readonly TEffect[]
}[] {
  return specializations.flatMap(
    ({ playerClass, specializationId, deckLockMet, name, effects }) =>
      deckLockMet
        ? [
            {
              source: { classId: playerClass, specializationId },
              name: name ?? specializationId,
              effects: effects ?? [],
            },
          ]
        : []
  )
}

/** O que os passivos sem condição das especializações ativas fazem (D-268). */
export const specializationPassives = (
  specializations: readonly TGrantedSpecialization[] | undefined
): TActivation[] =>
  activeSpecializations(specializations)
    .flatMap(({ effects }) => effects)
    .filter(
      ({ trigger, cost, duration }) =>
        trigger === null &&
        cost.length === 0 &&
        duration.kind === 'whileSourceActive'
    )
    .flatMap(({ activation }) => activation)
