import { Controller, Get, Query } from '@nestjs/common'
import { ListEditorAbilitiesUseCase } from '@/domain/catalog/application/use-cases/list-editor-abilities'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  EditorAbilityPresenter,
  type TAbilityPageHttp,
} from '../../presenters/editor-ability-presenter'

@Controller('lab/content/abilities')
export class ListEditorAbilitiesController {
  constructor(
    private readonly listEditorAbilities: ListEditorAbilitiesUseCase
  ) {}

  // Filtros crus (repetido chega como lista): a validação é do caso de uso (REQ-260).
  @Get()
  async handle(
    @Query() query: Record<string, unknown>
  ): Promise<TAbilityPageHttp> {
    const result = await this.listEditorAbilities.execute(query)
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return EditorAbilityPresenter.pageToHTTP(result.value.page)
  }
}
