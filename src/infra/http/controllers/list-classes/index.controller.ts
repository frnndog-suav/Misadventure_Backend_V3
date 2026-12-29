import { Controller, Get } from '@nestjs/common'
import { ListClassesUseCase } from '@/domain/catalog/application/use-cases/list-classes'
import { techniquesOfClass } from '@/domain/campaign/enterprise/class-technique'
import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'
import { EnvService } from '../../../env/env.service'
import {
  ClassPresenter,
  type TClassDefinitionHttp,
} from '../../presenters/class-presenter'

/** CONTRATO FEAT-53: `techniques` só sai no catálogo (D-240 c). */
type TCatalogClassHttp = TClassDefinitionHttp & {
  techniques: ReturnType<typeof techniquesOfClass>
}

@Controller('catalog/classes')
export class ListClassesController {
  constructor(
    private readonly listClasses: ListClassesUseCase,
    private readonly env: EnvService,
    private readonly getGameConfig: GetGameConfigUseCase
  ) {}

  @Get()
  async handle(): Promise<TCatalogClassHttp[]> {
    const result = await this.listClasses.execute()
    const { config } = (await this.getGameConfig.execute()).value
    const urls = this.env.assetUrls()
    return result.value.classes.map((classDefinition) => ({
      ...ClassPresenter.toHTTP(classDefinition, urls),
      techniques: techniquesOfClass(classDefinition, config.values),
    }))
  }
}
