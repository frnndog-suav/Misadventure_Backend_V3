import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import { CreateAvatarUseCase } from '@/domain/catalog/application/use-cases/create-avatar'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  AvatarPresenter,
  type TAvatarOptionHttp,
} from '../../presenters/avatar-presenter'

@Controller('lab/content/avatars')
export class CreateAvatarController {
  constructor(
    private readonly createAvatar: CreateAvatarUseCase,
    private readonly env: EnvService
  ) {}

  // O corpo vai cru: toda a validação é do domínio (REQ-209).
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async handle(@Body() body: unknown): Promise<TAvatarOptionHttp> {
    const result = await this.createAvatar.execute({ body })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    return AvatarPresenter.toHTTP(
      result.value.avatar,
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
