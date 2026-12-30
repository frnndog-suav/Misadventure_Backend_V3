import type {
  TAttribute,
  TAttributeCard,
} from '@/domain/catalog/enterprise/value-objects/card'

export type TBuildEntry = Readonly<{ card: TAttributeCard; copies: number }>

export type TClassLockInput = Readonly<{
  build: readonly TBuildEntry[]
  essentialAttributes: readonly TAttribute[]
  lockOneEssential: number
  lockTwoEssentials: number
}>

export type TSpecializationLockInput = TClassLockInput &
  Readonly<{
    reinforcedAttributes: readonly TAttribute[]
    additionalAttributes: readonly TAttribute[]
    lockSpecializationAdditional: number
    lockSpecializationReinforcement: number
  }>

type TLock =
  Omit<TClassLockInput, 'build'> | Omit<TSpecializationLockInput, 'build'>

export function lockMinimumsOf(
  input: TLock
): Partial<Record<TAttribute, number>> {
  const minimums: Partial<Record<TAttribute, number>> = {}
  const base =
    input.essentialAttributes.length === 1
      ? input.lockOneEssential
      : input.lockTwoEssentials
  for (const key of input.essentialAttributes) {
    minimums[key] =
      base +
      ('reinforcedAttributes' in input &&
      input.reinforcedAttributes.includes(key)
        ? input.lockSpecializationReinforcement
        : 0)
  }
  if ('additionalAttributes' in input) {
    for (const key of input.additionalAttributes) {
      minimums[key] = Math.max(
        minimums[key] ?? 0,
        input.lockSpecializationAdditional
      )
    }
  }
  return minimums
}

function meetsLock(input: TClassLockInput | TSpecializationLockInput): boolean {
  if (!input.essentialAttributes.length) return false
  const minimums = lockMinimumsOf(input)
  return (Object.keys(minimums) as TAttribute[]).every(
    (key) =>
      input.build.reduce(
        (sum, { card, copies }) =>
          card.attributes.includes(key) ? sum + copies : sum,
        0
      ) >= (minimums[key] ?? 0)
  )
}

export function isClassActive(input: TClassLockInput): boolean {
  return meetsLock(input)
}

export function isSpecializationActive(
  input: TSpecializationLockInput
): boolean {
  return meetsLock(input)
}
