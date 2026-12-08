import { Controller, Get } from '@nestjs/common'
import { ListEditorCollectionsUseCase } from '@/domain/catalog/application/use-cases/list-editor-collections'
import { EnvService } from '../../../env/env.service'
import {
  EditorCollectionPresenter,
  type TEditorCollectionSummaryHttp,
} from '../../presenters/editor-collection-presenter'

@Controller('lab/content/collections')
export class ListEditorCollectionsController {
  constructor(
    private readonly listEditorCollections: ListEditorCollectionsUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TEditorCollectionSummaryHttp[]> {
    const result = await this.listEditorCollections.execute()
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.collections.map((summary) =>
      EditorCollectionPresenter.toSummaryHTTP(summary, publicUrl)
    )
  }
}
