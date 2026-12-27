import { Controller, Get, Query } from '@nestjs/common'
import { findSummaryDimensions } from '@/domain/campaign/application/current-dimension'
import {
  ListPartiesUseCase,
  type TListPartiesQuery,
} from '@/domain/campaign/application/use-cases/list-parties'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  PartyPagePresenter,
  type TPartyPageHttp,
} from '../../presenters/party-summary-presenter'

@Controller('parties')
export class ListPartiesController {
  constructor(
    private readonly listParties: ListPartiesUseCase,
    private readonly cardCatalog: CardCatalog
  ) {}

  // A query vai crua; toda a validação é do domínio (REQ-270, D-216).
  @Get()
  async handle(@Query() query: TListPartiesQuery): Promise<TPartyPageHttp> {
    const result = await this.listParties.execute(query)
    if (result.isLeft()) throw new DomainErrorException(result.value)
    return PartyPagePresenter.toHTTP(
      result.value,
      await findSummaryDimensions(this.cardCatalog, result.value.parties)
    )
  }
}
