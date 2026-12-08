import { Test } from '@nestjs/testing'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PlayerPreferencesRepository } from '@/domain/catalog/application/repositories/player-preferences-repository'
import { DatabaseModule } from '@/infra/database/database.module'
import { type Database, DRIZZLE } from '@/infra/database/database.tokens'
import { EnvModule } from '@/infra/env/env.module'
import type { TestingModule } from '@nestjs/testing'

describe('DrizzlePlayerPreferencesRepository (e2e)', () => {
  let moduleRef: TestingModule
  let repository: PlayerPreferencesRepository
  let db: Database

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [EnvModule, DatabaseModule],
    }).compile()
    await moduleRef.init()
    repository = moduleRef.get(PlayerPreferencesRepository)
    db = moduleRef.get(DRIZZLE)
  })

  beforeEach(async () => {
    await db.execute(sql`delete from player_preferences`)
  })

  afterAll(async () => {
    await moduleRef.close()
  })

  it('REQ-235: sem linha, a escolha é null', async () => {
    expect(await repository.get()).toEqual({ mapBackgroundId: null })
  })

  it('REQ-235: grava, regrava e volta a null', async () => {
    await repository.save({ mapBackgroundId: 'upload-a' })
    expect(await repository.get()).toEqual({ mapBackgroundId: 'upload-a' })

    await repository.save({ mapBackgroundId: 'cover-x' })
    expect(await repository.get()).toEqual({ mapBackgroundId: 'cover-x' })

    await repository.save({ mapBackgroundId: null })
    expect(await repository.get()).toEqual({ mapBackgroundId: null })
  })
})
