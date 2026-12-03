import { Controller, Get, Param, Query } from '@nestjs/common'
import { ListEditorCardsUseCase } from '@/domain/catalog/application/use-cases/list-editor-cards'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  EditorCardPresenter,
  type TEditorCardHttp,
} from '../../presenters/editor-card-presenter'

@Controller('lab/content/collections/:collectionId/cards')
export class ListEditorCardsController {
  constructor(
    private readonly listEditorCards: ListEditorCardsUseCase,
    private readonly env: EnvService
  ) {}

  // Filtros crus (repetido chega como lista): a validação é do caso de uso (REQ-46, REQ-213, D-179 b).
  @Get()
  async handle(
    @Param('collectionId') collectionId: string,
    @Query('type') type: unknown,
    @Query('status') status: unknown,
    @Query('q') q: unknown,
    @Query('rarity') rarity: unknown,
    @Query('hasArt') hasArt: unknown,
    @Query('zoneType') zoneType: unknown,
    @Query('slot') slot: unknown,
    @Query('itemCategory') itemCategory: unknown,
    @Query('enemyType') enemyType: unknown,
    @Query('enemyCategory') enemyCategory: unknown,
    @Query('classRestriction') classRestriction: unknown
  ): Promise<TEditorCardHttp[]> {
    const result = await this.listEditorCards.execute({
      collectionId,
      type,
      status,
      q,
      rarity,
      hasArt,
      zoneType,
      slot,
      itemCategory,
      enemyType,
      enemyCategory,
      classRestriction,
    })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.cards.map((card) =>
      EditorCardPresenter.toHTTP(card, publicUrl)
    )
  }
}
