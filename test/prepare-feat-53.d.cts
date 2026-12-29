export type TTechniqueScenario =
  | 'ready'
  | 'encounter'
  | 'combat'
  | 'noVigor'
  | 'shortHand'
  | 'locked'
  | 'noBasic'

export type TRawTechniqueState = {
  members: { player: Record<string, unknown> }[]
  config: Record<string, unknown>
} & Record<string, unknown>

export function prepareTechniqueState(
  state: TRawTechniqueState,
  scenario: TTechniqueScenario
): TRawTechniqueState
