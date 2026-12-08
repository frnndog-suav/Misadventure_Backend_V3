import { Controller, Get } from '@nestjs/common'
import { ListClassesUseCase } from '@/domain/catalog/application/use-cases/list-classes'
import { EnvService } from '../../../env/env.service'
import {
  ClassPresenter,
  type TClassDefinitionHttp,
} from '../../presenters/class-presenter'

@Controller('catalog/classes')
export class ListClassesController {
  constructor(
    private readonly listClasses: ListClassesUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TClassDefinitionHttp[]> {
    const result = await this.listClasses.execute()
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.classes.map((classDefinition) =>
      ClassPresenter.toHTTP(classDefinition, publicUrl)
    )
  }
}
