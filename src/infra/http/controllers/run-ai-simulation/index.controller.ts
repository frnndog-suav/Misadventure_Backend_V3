import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import { RunAiSimulationUseCase } from '@/domain/campaign/application/use-cases/run-ai-simulation'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  AiSimulationPresenter,
  type TAiSimulationReportHttp,
} from '../../presenters/ai-simulation-presenter'

// Simulação de IA do laboratório (REQ-197, D-161). Só existe com LAB_ENABLED (D-14).
@Controller('lab/ai-simulations')
export class RunAiSimulationController {
  constructor(private readonly runAiSimulation: RunAiSimulationUseCase) {}

  // O corpo vai cru: toda a validação é do domínio (REQ-200).
  @Post()
  @HttpCode(HttpStatus.OK)
  async handle(@Body() body: unknown): Promise<TAiSimulationReportHttp> {
    const result = await this.runAiSimulation.execute({ body })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return AiSimulationPresenter.toHTTP(result.value.report)
  }
}
