import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import { DeleteAvatarUseCase } from '@/domain/catalog/application/use-cases/delete-avatar'
import { DomainErrorException } from '../../errors/domain-error-exception'

@Controller('lab/content/avatars/:avatarId')
export class DeleteAvatarController {
  constructor(private readonly deleteAvatar: DeleteAvatarUseCase) {}

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param('avatarId') avatarId: string): Promise<void> {
    const result = await this.deleteAvatar.execute({ avatarId })
    if (result.isLeft()) throw new DomainErrorException(result.value)
  }
}
