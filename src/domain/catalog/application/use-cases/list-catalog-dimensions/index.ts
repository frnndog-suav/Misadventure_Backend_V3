import { type Either, right } from '@/core/error/either'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import type {
  TCardArt,
  TDimensionCard,
} from '@/domain/catalog/enterprise/value-objects/card'

export type TListCatalogDimensionsUseCaseResponse = Either<
  never,
  {
    dimensions: {
      dimension: TDimensionCard & TCardArt
      collectionName: string
    }[]
  }
>

/** REQ-299: as dimensões publicadas, em `releaseOrder` crescente (ordem da campanha). */
export class ListCatalogDimensionsUseCase {
  constructor(private readonly cardCatalog: CardCatalog) {}

  async execute(): Promise<TListCatalogDimensionsUseCaseResponse> {
    const dimensions: {
      dimension: TDimensionCard & TCardArt
      collectionName: string
    }[] = []
    for (const { id, name } of await this.cardCatalog.listCollections()) {
      for (const card of await this.cardCatalog.listCards(id)) {
        if (card.type === 'dimension')
          dimensions.push({ dimension: card, collectionName: name })
      }
    }
    return right({
      dimensions: dimensions.sort(
        (a, b) => a.dimension.releaseOrder - b.dimension.releaseOrder
      ),
    })
  }
}
