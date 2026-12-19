import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common'
import { DeleteAbilityUseCase } from '@/domain/catalog/application/use-cases/delete-ability'
import { DomainErrorException } from '../../errors/domain-error-exception'

@Controller('lab/content/abilities/:abilityId')
export class DeleteAbilityController {
  constructor(private readonly deleteAbility: DeleteAbilityUseCase) {}

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param('abilityId') abilityId: string): Promise<void> {
    const result = await this.deleteAbility.execute({ abilityId })
    if (result.isLeft()) {
      throw new DomainErrorException(result.value)
    }
  }
}
