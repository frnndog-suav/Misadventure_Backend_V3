import { TakePartyActionUseCase } from '@/domain/campaign/application/use-cases/take-party-action'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common'
import { PartyAdvanceService } from '../../party-advance.service'

@Controller('parties/:partyId')
export class TakePartyActionController {
  constructor(
    private readonly advance: PartyAdvanceService,
    private readonly actions: TakePartyActionUseCase
  ) {}

  @Post('combat/attack-boost-preview')
  @HttpCode(HttpStatus.OK)
  async preview(@Param('partyId') partyId: string, @Body() body: unknown) {
    const result = await this.actions.previewAttackBoost(partyId, body)
    if (result.isLeft()) throw new DomainErrorException(result.value)
    return result.value
  }

  // O corpo vai cru: toda a validação é do domínio (REQ-53, D-62).
  @Post('actions')
  @HttpCode(HttpStatus.OK)
  handle(
    @Param('partyId') partyId: string,
    @Body() body: unknown,
    @Headers('idempotency-key') key: string | undefined
  ) {
    return this.advance.takeAction(partyId, body, key)
  }
}
