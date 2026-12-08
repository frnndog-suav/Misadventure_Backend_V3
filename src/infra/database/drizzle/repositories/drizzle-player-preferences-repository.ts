import { Inject, Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import {
  PlayerPreferencesRepository,
  type TPlayerPreferences,
} from '@/domain/catalog/application/repositories/player-preferences-repository'
import { type Database, DRIZZLE } from '../../database.tokens'
import { playerPreferences } from '../schema'

/** Linha do jogador local (D-194), até a FEAT-25 trazer donos. */
const LOCAL_ROW_ID = 'local'

@Injectable()
export class DrizzlePlayerPreferencesRepository extends PlayerPreferencesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {
    super()
  }

  async get(): Promise<TPlayerPreferences> {
    const [row] = await this.db
      .select({ mapBackgroundId: playerPreferences.mapBackgroundId })
      .from(playerPreferences)
      .where(eq(playerPreferences.id, LOCAL_ROW_ID))
    return { mapBackgroundId: row?.mapBackgroundId ?? null }
  }

  async save({ mapBackgroundId }: TPlayerPreferences): Promise<void> {
    await this.db
      .insert(playerPreferences)
      .values({ id: LOCAL_ROW_ID, ownerId: null, mapBackgroundId })
      .onConflictDoUpdate({
        target: playerPreferences.id,
        set: { mapBackgroundId },
      })
  }
}
