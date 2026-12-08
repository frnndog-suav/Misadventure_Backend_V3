import { Inject, Injectable } from '@nestjs/common'
import { asc, eq } from 'drizzle-orm'
import {
  PlayerUploadsRepository,
  type TPlayerUpload,
  type TPlayerUploadKind,
} from '@/domain/catalog/application/repositories/player-uploads-repository'
import { type Database, DRIZZLE } from '../../database.tokens'
import { playerUploads } from '../schema'

@Injectable()
export class DrizzlePlayerUploadsRepository extends PlayerUploadsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {
    super()
  }

  async add(upload: TPlayerUpload): Promise<void> {
    await this.db.insert(playerUploads).values(upload)
  }

  async list(kind?: TPlayerUploadKind): Promise<TPlayerUpload[]> {
    const query = this.db
      .select({
        id: playerUploads.id,
        kind: playerUploads.kind,
        assetId: playerUploads.assetId,
        ownerId: playerUploads.ownerId,
        createdAt: playerUploads.createdAt,
      })
      .from(playerUploads)
    const rows = await (
      kind === undefined ? query : query.where(eq(playerUploads.kind, kind))
    ).orderBy(asc(playerUploads.seq))
    return rows.map((row) => ({ ...row, kind: row.kind as TPlayerUploadKind }))
  }
}
