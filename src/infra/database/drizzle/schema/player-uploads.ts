import { bigint, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

// D-186 a: imagens enviadas pelo jogador (avatar ou fundo do mapa). O arquivo é
// um asset comum; aqui fica só o registro. `seq` garante a ordem de envio
// quando dois envios caem no mesmo instante (D-193 b).
export const playerUploads = pgTable('player_uploads', {
  id: text('id').primaryKey(),
  seq: bigint('seq', { mode: 'number' }).generatedAlwaysAsIdentity().notNull(),
  kind: text('kind').notNull(),
  assetId: text('asset_id').notNull(),
  ownerId: text('owner_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})
