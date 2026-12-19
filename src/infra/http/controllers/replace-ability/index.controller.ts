import { Body, Controller, Param, Put } from '@nestjs/common'
import { ReplaceAbilityUseCase } from '@/domain/catalog/application/use-cases/replace-ability'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  EditorAbilityPresenter,
  type TEditorAbilityHttp,
} from '../../presenters/editor-ability-presenter'

@Controller('lab/content/abilities/:abilityId')
export class ReplaceAbilityController {
  constructor(private readonly replaceAbility: ReplaceAbilityUseCase) {}

  // O corpo vai cru: toda a validação é do domínio (REQ-259).
  @Put()
  async handle(
    @Param('abilityId') abilityId: string,
    @Body() body: unknown
  ): Promise<TEditorAbilityHttp> {
    const result = await this.replaceAbility.execute({ abilityId, body })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return EditorAbilityPresenter.toHTTP(result.value.editorAbility)
  }
}
