import { Controller, Get } from '@nestjs/common'
import { ListCatalogAvatarsUseCase } from '@/domain/catalog/application/use-cases/list-catalog-avatars'
import { EnvService } from '../../../env/env.service'
import {
  AvatarPresenter,
  type TAvatarOptionHttp,
} from '../../presenters/avatar-presenter'

@Controller('catalog/avatars')
export class ListAvatarsController {
  constructor(
    private readonly listAvatars: ListCatalogAvatarsUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TAvatarOptionHttp[]> {
    const result = await this.listAvatars.execute()
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.avatars.map((avatar) =>
      AvatarPresenter.fromCatalog(avatar, publicUrl)
    )
  }
}
