import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common'
import { RecordPlayTimeUseCase } from '@/domain/campaign/application/use-cases/record-play-time'
import { DomainErrorException } from '../../errors/domain-error-exception'

@Controller('parties/:partyId/play-time')
export class RecordPlayTimeController {
  constructor(private readonly recordPlayTime: RecordPlayTimeUseCase) {}

  // O corpo vai cru; a validação é do domínio (REQ-302).
  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(
    @Param('partyId') partyId: string,
    @Body() body: unknown
  ): Promise<void> {
    const result = await this.recordPlayTime.execute({ partyId, body })
    if (result.isLeft()) throw new DomainErrorException(result.value)
  }
}
