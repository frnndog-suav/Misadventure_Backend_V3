import { Controller, Get } from '@nestjs/common'
import { GetPlayerPreferencesUseCase } from '@/domain/catalog/application/use-cases/get-player-preferences'
import { EnvService } from '../../../env/env.service'
import {
  PlayerPreferencesPresenter,
  type TPlayerPreferencesHttp,
} from '../../presenters/player-preferences-presenter'

/** REQ-235. Não depende do laboratório. */
@Controller('player/preferences')
export class GetPlayerPreferencesController {
  constructor(
    private readonly getPlayerPreferences: GetPlayerPreferencesUseCase,
    private readonly env: EnvService
  ) {}

  @Get()
  async handle(): Promise<TPlayerPreferencesHttp> {
    const result = await this.getPlayerPreferences.execute()
    return PlayerPreferencesPresenter.toHTTP(
      result.value,
      this.env.get('PUBLIC_ASSETS_URL')
    )
  }
}
