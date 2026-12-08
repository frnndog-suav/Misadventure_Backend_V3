import { pgTable, text } from 'drizzle-orm/pg-core'

// D-186 a, D-194: uma linha por dono. Até a FEAT-25 só existe o jogador local
// (`id` = 'local', `owner_id` nulo).
export const playerPreferences = pgTable('player_preferences', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id'),
  mapBackgroundId: text('map_background_id'),
})
