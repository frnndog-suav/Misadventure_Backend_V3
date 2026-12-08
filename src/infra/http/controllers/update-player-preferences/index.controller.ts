import { Body, Controller, Put } from '@nestjs/common'
import { UpdatePlayerPreferencesUseCase } from '@/domain/catalog/application/use-cases/update-player-preferences'
import { EnvService } from '../../../env/env.service'
import { DomainErrorException } from '../../errors/domain-error-exception'
import {
  PlayerPreferencesPresenter,
  type TPlayerPreferencesHttp,
} from '../../presenters/player-preferences-presenter'

/** REQ-235. Não depende do laboratório. */
@Controller('player/preferences')
export class UpdatePlayerPreferencesController {
  constructor(
    private readonly updatePlayerPreferences: UpdatePlayerPreferencesUseCase,
    private readonly env: EnvService
  ) {}

  // O corpo vai cru: a forma é conferida pelo domínio (REQ-235).
  @Put()
  async handle(@Body() body: unknown): Promise<TPlayerPreferencesHttp> {
    const result = await this.updatePlayerPreferences.execute({ body })
    if (result.isLeft()) throw new DomainErrorException(result.value)

    return PlayerPreferencesPresenter.toHTTP(
      result.value,
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
