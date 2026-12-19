import { Controller, Param, Post } from '@nestjs/common'
import { DuplicateAbilityUseCase } from '@/domain/catalog/application/use-cases/duplicate-ability'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  EditorAbilityPresenter,
  type TEditorAbilityHttp,
} from '../../presenters/editor-ability-presenter'

@Controller('lab/content/abilities/:abilityId/duplicate')
export class DuplicateAbilityController {
  constructor(private readonly duplicateAbility: DuplicateAbilityUseCase) {}

  @Post()
  async handle(
    @Param('abilityId') abilityId: string
  ): Promise<TEditorAbilityHttp> {
    const result = await this.duplicateAbility.execute({ abilityId })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return EditorAbilityPresenter.toHTTP(result.value.editorAbility)
  }
}
