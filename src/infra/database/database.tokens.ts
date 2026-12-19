import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

// Separado do módulo para os repositórios importarem sem ciclo.
export const PG_POOL = Symbol('PG_POOL')
export const DRIZZLE = Symbol('DRIZZLE')
/** Renomeações de habilidade da migração da FEAT-43 (D-209 b). */
export const ABILITY_RENAMES = Symbol('ABILITY_RENAMES')
export type Database = NodePgDatabase
