import { Controller, Get } from '@nestjs/common'
import { ListCollectionsUseCase } from '@/domain/catalog/application/use-cases/list-collections'
import { EnvService } from '../../../env/env.service'
import {
  CollectionPresenter,
  type TCollectionSummaryHttp,
} from '../../presenters/collection-presenter'

@Controller('catalog/collections')
export class ListCollectionsController {
  constructor(
    private readonly listCollections: ListCollectionsUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TCollectionSummaryHttp[]> {
    const result = await this.listCollections.execute()
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.collections.map((summary) =>
      CollectionPresenter.toHTTP(summary, publicUrl)
    )
  }
}
