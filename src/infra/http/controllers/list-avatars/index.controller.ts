import { Controller, Get } from '@nestjs/common'
import { ListAvatarsUseCase } from '@/domain/catalog/application/use-cases/list-avatars'
import {
  AvatarPresenter,
  type TAvatarOptionHttp,
} from '../../presenters/avatar-presenter'

@Controller('catalog/avatars')
export class ListAvatarsController {
  constructor(private readonly listAvatars: ListAvatarsUseCase) {}

  @Get()
  async handle(): Promise<TAvatarOptionHttp[]> {
    const result = await this.listAvatars.execute()
    return result.value.avatars.map((avatar) => AvatarPresenter.toHTTP(avatar))
  }
}
