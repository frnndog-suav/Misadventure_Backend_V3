import { type Either, left } from '@/core/error/either'
import type { TAiSimulationReport } from '@/domain/campaign/enterprise/ai-simulation'
import { parseAiSimulationRequest } from '@/domain/campaign/enterprise/ai-simulation/parse-request'
import type { CardNotFoundError } from '@/domain/catalog/application/use-cases/_errors/card-not-found-error'
import type { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'

import { AiSimulationInvalidError } from '../_errors/ai-simulation-invalid-error'
import type { DimensionInvalidError } from '../_errors/dimension-invalid-error'
import type { SimulateAiCampaignsUseCase } from '../simulate-ai-campaigns'

export interface TRunAiSimulationUseCaseRequest {
  /** Corpo cru de `POST /lab/ai-simulations`; a validação é daqui (REQ-200). */
  body: unknown
}

export type TRunAiSimulationUseCaseResponse = Either<
  AiSimulationInvalidError | CardNotFoundError | DimensionInvalidError,
  { report: TAiSimulationReport }
>

/**
 * `POST /lab/ai-simulations` (REQ-196, REQ-197, REQ-200): valida o corpo com
 * as faixas vigentes da configuração e roda a simulação com o teto de rodadas
 * e as metas vigentes.
 */
export class RunAiSimulationUseCase {
  constructor(
    private readonly getGameConfig: GetGameConfigUseCase,
    private readonly simulate: SimulateAiCampaignsUseCase
  ) {}

  async execute({
    body,
  }: TRunAiSimulationUseCaseRequest): Promise<TRunAiSimulationUseCaseResponse> {
    const { config } = (await this.getGameConfig.execute()).value
    const values = config.values

    const request = parseAiSimulationRequest(body, {
      maxPlayers: values.maxPlayers,
      maxRuns: values.aiSimulationMaxRuns,
    })
    if (request.isLeft())
      return left(new AiSimulationInvalidError(request.value))

    return this.simulate.execute({
      ...request.value,
      settings: {
        maxRounds: values.aiSimulationMaxRounds,
        targetMaxKnockoutsPer100Rounds: values.aiTargetMaxKnockoutsPer100Rounds,
        targetMaxRoundsToComplete: values.aiTargetMaxRoundsToComplete,
      },
    })
  }
}
