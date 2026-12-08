import { Controller, Get } from '@nestjs/common'
import { ListMapBackgroundsUseCase } from '@/domain/catalog/application/use-cases/list-map-backgrounds'
import { EnvService } from '../../../env/env.service'
import {
  MapBackgroundPresenter,
  type TMapBackgroundHttp,
} from '../../presenters/map-background-presenter'

/** REQ-234. Não depende do laboratório. */
@Controller('player/map-backgrounds')
export class ListMapBackgroundsController {
  constructor(
    private readonly listMapBackgrounds: ListMapBackgroundsUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TMapBackgroundHttp[]> {
    const result = await this.listMapBackgrounds.execute()
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.backgrounds.map((background) =>
      MapBackgroundPresenter.toHTTP(background, publicUrl)
    )
  }
}
