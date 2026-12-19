import { Controller, Get, Param } from '@nestjs/common'
import { GetEditorAbilityUseCase } from '@/domain/catalog/application/use-cases/get-editor-ability'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  EditorAbilityPresenter,
  type TEditorAbilityHttp,
} from '../../presenters/editor-ability-presenter'

@Controller('lab/content/abilities/:abilityId')
export class GetEditorAbilityController {
  constructor(private readonly getEditorAbility: GetEditorAbilityUseCase) {}

  @Get()
  async handle(
    @Param('abilityId') abilityId: string
  ): Promise<TEditorAbilityHttp> {
    const result = await this.getEditorAbility.execute({ abilityId })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return EditorAbilityPresenter.toHTTP(result.value.editorAbility)
  }
}
