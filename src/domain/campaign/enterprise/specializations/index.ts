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

/** A mesma chave dos gatilhos da especialização no combate. */
export const specializationKey = (
  { classId, specializationId }: TSpecializationSource,
  effectIndex: number
) => `specialization:${classId}:${specializationId}:${effectIndex}`

type TTurnUsage = readonly Readonly<{ key: string; uses: number }>[]

/** O primeiro efeito desse tipo, com limite por vez, que ainda tem uso (REQ-393). */
export function turnEffectKey(
  specializations: readonly TGrantedSpecialization[] | undefined,
  usage: TTurnUsage = [],
  kind: TActivation['kind']
): string | null {
  for (const { source, effects } of activeSpecializations(specializations))
    for (const [index, { limit, activation }] of effects.entries()) {
      if (limit?.per !== 'turn') continue
      if (!activation.some((entry) => entry.kind === kind)) continue
      const key = specializationKey(source, index)
      const uses = usage.find((entry) => entry.key === key)?.uses ?? 0
      if (uses < limit.uses) return key
    }
  return null
}

export function registerTurnUse(
  usage: TTurnUsage = [],
  key: string
): TTurnUsage {
  const uses = usage.find((entry) => entry.key === key)?.uses ?? 0
  return [
    ...usage.filter((entry) => entry.key !== key),
    { key, uses: uses + 1 },
  ]
}

export function artistBonus(roll: number): TActivation[] {
  const flat = (
    modifier: 'attack' | 'defense' | 'celerity' | 'evasion',
    amount: number
  ): TActivation => ({ kind: 'modifierFlat', changes: [{ modifier, amount }] })
  if (roll <= 5) return [flat('defense', 4)]
  if (roll <= 10) return [flat('evasion', 16)]
  if (roll <= 15) return [flat('celerity', 8)]
  return roll === 20
    ? [flat('attack', 5), flat('defense', 4)]
    : [flat('attack', 5)]
}
