import { Controller, Get } from '@nestjs/common'
import { ListAvatarsUseCase } from '@/domain/catalog/application/use-cases/list-avatars'
import { EnvService } from '../../../env/env.service'
import {
  AvatarPresenter,
  type TAvatarOptionHttp,
} from '../../presenters/avatar-presenter'

/** REQ-209: a mesma lista de `GET /catalog/avatars`, dentro do laboratório. */
@Controller('lab/content/avatars')
export class ListEditorAvatarsController {
  constructor(
    private readonly listAvatars: ListAvatarsUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TAvatarOptionHttp[]> {
    const result = await this.listAvatars.execute()
    const publicUrl = this.env.get('PUBLIC_ASSETS_URL')
    return result.value.avatars.map((avatar) =>
      AvatarPresenter.toHTTP(avatar, publicUrl)
    )
  }
}
