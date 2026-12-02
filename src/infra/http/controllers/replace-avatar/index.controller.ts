import { Body, Controller, Param, Put } from '@nestjs/common'
import { ReplaceAvatarUseCase } from '@/domain/catalog/application/use-cases/replace-avatar'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  AvatarPresenter,
  type TAvatarOptionHttp,
} from '../../presenters/avatar-presenter'

@Controller('lab/content/avatars/:avatarId')
export class ReplaceAvatarController {
  constructor(
    private readonly replaceAvatar: ReplaceAvatarUseCase,
    private readonly env: EnvService
  ) {}

  // O corpo vai cru: toda a validação é do domínio (REQ-209).
  @Put()
  async handle(
    @Param('avatarId') avatarId: string,
    @Body() body: unknown
  ): Promise<TAvatarOptionHttp> {
    const result = await this.replaceAvatar.execute({ avatarId, body })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    return AvatarPresenter.toHTTP(
      result.value.avatar,
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
