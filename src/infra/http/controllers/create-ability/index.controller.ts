import { Body, Controller, Post } from '@nestjs/common'
import { CreateAbilityUseCase } from '@/domain/catalog/application/use-cases/create-ability'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  EditorAbilityPresenter,
  type TEditorAbilityHttp,
} from '../../presenters/editor-ability-presenter'

@Controller('lab/content/abilities')
export class CreateAbilityController {
  constructor(private readonly createAbility: CreateAbilityUseCase) {}

  // O corpo vai cru: toda a validação é do domínio (REQ-259).
  @Post()
  async handle(@Body() body: unknown): Promise<TEditorAbilityHttp> {
    const result = await this.createAbility.execute({ body })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
    return EditorAbilityPresenter.toHTTP(result.value.editorAbility)
  }
}
