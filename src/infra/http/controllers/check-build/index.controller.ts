import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common'
import { CheckBuildUseCase } from '@/domain/catalog/application/use-cases/check-build'
import type { TBuildCheck } from '@/domain/catalog/enterprise/check-starting-build'
import { DomainErrorException } from '../../errors/domain-error-exception'

@Controller('catalog/classes/:playerClass/build-check')
export class CheckBuildController {
  constructor(private readonly checkBuild: CheckBuildUseCase) {}

  // O corpo vai cru: a forma é conferida pelo domínio (D-185 b). A resposta
  // do caso de uso já tem a forma do `BuildCheck` do contrato.
  @Post()
  @HttpCode(200)
  async handle(
    @Param('playerClass') playerClass: string,
    @Body() body: unknown
  ): Promise<TBuildCheck> {
    const result = await this.checkBuild.execute({ playerClass, body })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return result.value.check
  }
}
