import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import { AcknowledgeDimensionCompletionUseCase } from '@/domain/campaign/application/use-cases/acknowledge-dimension-completion'
import { DomainErrorException } from '../../errors/domain-error-exception'

@Controller('parties/:partyId/dimension-completion/acknowledge')
export class AcknowledgeDimensionCompletionController {
  constructor(
    private readonly acknowledge: AcknowledgeDimensionCompletionUseCase
  ) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param('partyId') partyId: string): Promise<void> {
    const result = await this.acknowledge.execute({ partyId })
    if (result.isLeft()) throw new DomainErrorException(result.value)
  }
}
