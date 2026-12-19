import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import { PublishAbilityUseCase } from '@/domain/catalog/application/use-cases/publish-ability'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  EditorAbilityPresenter,
  type TEditorAbilityHttp,
} from '../../presenters/editor-ability-presenter'

@Controller('lab/content/abilities/:abilityId/publish')
export class PublishAbilityController {
  constructor(private readonly publishAbility: PublishAbilityUseCase) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handle(
    @Param('abilityId') abilityId: string
  ): Promise<TEditorAbilityHttp> {
    const result = await this.publishAbility.execute({ abilityId })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return EditorAbilityPresenter.toHTTP(result.value.editorAbility)
  }
}
