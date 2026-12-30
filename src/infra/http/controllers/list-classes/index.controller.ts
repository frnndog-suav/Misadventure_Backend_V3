import { lockMinimumsOf } from '@/domain/catalog/enterprise/class-lock'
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
type TMinimums = { lockMinimums: ReturnType<typeof lockMinimumsOf> }
type TCatalogClassHttp = Omit<TClassDefinitionHttp, 'specializations'> &
  TMinimums & {
    specializations: (TClassDefinitionHttp['specializations'][number] &
      TMinimums)[]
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
    return result.value.classes.map((classDefinition) => {
      const entry = ClassPresenter.toHTTP(classDefinition, urls)
      const lock = {
        ...config.values,
        essentialAttributes: classDefinition.essentialAttributes,
      }
      return {
        ...entry,
        lockMinimums: lockMinimumsOf(lock),
        specializations: entry.specializations.map((option) => ({
          ...option,
          lockMinimums: lockMinimumsOf({
            ...lock,
            reinforcedAttributes: option.reinforcedAttributes,
            additionalAttributes: option.additionalAttributes,
          }),
        })),
        techniques: techniquesOfClass(classDefinition, config.values),
      }
    })
  }
}
