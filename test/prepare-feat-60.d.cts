export type TSpecializationScenario = {
  key: string
  expected: Record<string, number>
}

/** Projeção pública do grupo (CONTRATO), só com o que os cenários leem. */
export type TPartyView = {
  id: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any
}

export const SCENARIOS: TSpecializationScenario[]

export function createCampaign(
  tools: {
    api: (path: string, body?: object) => Promise<TPartyView>
    change: (id: string, edit: (state: unknown) => unknown) => Promise<void>
    ids?: {
      combat: string
      sword: string
      potion: string
      enchantmentMaterial: string
    }
  },
  scenario: TSpecializationScenario
): Promise<TPartyView>

export const LOTS: Record<string, TSpecializationScenario[]>
