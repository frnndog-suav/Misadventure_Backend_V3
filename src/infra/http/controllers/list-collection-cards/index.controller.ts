import { Controller, Get, Param, Query } from '@nestjs/common'
import { ListCollectionCardsUseCase } from '@/domain/catalog/application/use-cases/list-collection-cards'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import { CardPresenter, type TCardHttp } from '../../presenters/card-presenter'

@Controller('catalog/collections/:collectionId/cards')
export class ListCollectionCardsController {
  constructor(
    private readonly listCollectionCards: ListCollectionCardsUseCase,
    private readonly env: EnvService
  ) {}

  // O filtro vai cru: a validação é do caso de uso (REQ-13, D-23).
  @Get()
  async handle(
    @Param('collectionId') collectionId: string,
    @Query('type') type: unknown
  ): Promise<TCardHttp[]> {
    const result = await this.listCollectionCards.execute({
      collectionId,
      type,
    })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.cards.map((card) =>
      CardPresenter.toHTTP(card, publicUrl)
    )
  }
}
