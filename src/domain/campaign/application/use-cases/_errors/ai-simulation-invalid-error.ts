import { DomainError } from '@/core/error/domain-error'
import type { TAiSimulationIssue } from '@/domain/campaign/enterprise/ai-simulation/parse-request'

/** CONTRATO §4 `AI_SIMULATION_INVALID`; `details` = `AiSimulationInvalidDetails` (FEAT-24). */
export class AiSimulationInvalidError extends DomainError {
  readonly code = 'AI_SIMULATION_INVALID'
  readonly message = 'Simulação do laboratório inválida.'
  override readonly details: { fields: TAiSimulationIssue[] }

  constructor(fields: TAiSimulationIssue[]) {
    super()
    this.details = { fields }
  }
}
