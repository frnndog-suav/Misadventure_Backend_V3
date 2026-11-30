import type { TAiSimulationReport } from '@/domain/campaign/enterprise/ai-simulation'

/** CONTRATO FEAT-24, tipo `AiSimulationReport` (o domínio já devolve o formato final). */
export type TAiSimulationReportHttp = TAiSimulationReport

export class AiSimulationPresenter {
  static toHTTP(report: TAiSimulationReport): TAiSimulationReportHttp {
    return structuredClone(report)
  }
}
