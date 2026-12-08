import { Test } from '@nestjs/testing'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PlayerUploadsRepository } from '@/domain/catalog/application/repositories/player-uploads-repository'
import { DatabaseModule } from '@/infra/database/database.module'
import { type Database, DRIZZLE } from '@/infra/database/database.tokens'
import { EnvModule } from '@/infra/env/env.module'
import type { TestingModule } from '@nestjs/testing'

const upload = (id: string, kind: 'avatar' | 'mapBackground') => ({
  id,
  kind,
  assetId: `${id}.png`,
  ownerId: null,
  createdAt: new Date('2026-12-08T12:00:00.000Z'),
})

describe('DrizzlePlayerUploadsRepository (e2e)', () => {
  let moduleRef: TestingModule
  let repository: PlayerUploadsRepository
  let db: Database

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [EnvModule, DatabaseModule],
    }).compile()
    await moduleRef.init()
    repository = moduleRef.get(PlayerUploadsRepository)
    db = moduleRef.get(DRIZZLE)
  })

  beforeEach(async () => {
    await db.execute(sql`delete from player_uploads`)
  })

  afterAll(async () => {
    await moduleRef.close()
  })

  it('REQ-233: sem envios, a lista é vazia', async () => {
    expect(await repository.list()).toEqual([])
  })

  it('REQ-233: grava e lista em ordem de envio, mesmo com o mesmo createdAt', async () => {
    await repository.add(upload('upload-z', 'avatar'))
    await repository.add(upload('upload-a', 'mapBackground'))
    await repository.add(upload('upload-m', 'avatar'))

    expect((await repository.list()).map(({ id }) => id)).toEqual([
      'upload-z',
      'upload-a',
      'upload-m',
    ])
    expect(await repository.list('avatar')).toEqual([
      upload('upload-z', 'avatar'),
      upload('upload-m', 'avatar'),
    ])
    expect(await repository.list('mapBackground')).toEqual([
      upload('upload-a', 'mapBackground'),
    ])
  })
})
