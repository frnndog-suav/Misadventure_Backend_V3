import { Controller, Get } from '@nestjs/common'
import { ListCatalogDimensionsUseCase } from '@/domain/catalog/application/use-cases/list-catalog-dimensions'
import { EnvService } from '../../../env/env.service'
import {
  CatalogDimensionPresenter,
  type TCatalogDimensionHttp,
} from '../../presenters/catalog-dimension-presenter'

@Controller('catalog/dimensions')
export class ListCatalogDimensionsController {
  constructor(
    private readonly listDimensions: ListCatalogDimensionsUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TCatalogDimensionHttp[]> {
    const result = await this.listDimensions.execute()
    const urls = this.env.assetUrls()
    return result.value.dimensions.map((entry) =>
      CatalogDimensionPresenter.toHTTP(entry, urls)
    )
  }
}
