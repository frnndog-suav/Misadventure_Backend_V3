import { isDeepStrictEqual } from 'node:util'
import { Inject, Injectable, Optional } from '@nestjs/common'
import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import type {
  Party,
  TCompletedDimension,
  TDimensionCompletionResult,
} from '@/domain/campaign/enterprise/entities/party'
import { GameConfigRepository } from '@/domain/lab/application/repositories/game-config-repository'
import { ABILITY_RENAMES, type Database, DRIZZLE } from '../../database.tokens'
import type { TAbilityRename } from '../mappers/ability-renames'
import {
  DrizzlePartyMapper,
  type TPartyRow,
} from '../mappers/drizzle-party-mapper'
import { parties, partyActionReceipts } from '../schema'

export const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type TReceipt = typeof partyActionReceipts.$inferSelect
interface TLockedReceipts {
  find(route: TReceipt['route'], key: string): Promise<TReceipt | undefined>
  findPending(): Promise<TReceipt[]>
  save(receipt: Omit<TReceipt, 'partyId'>): Promise<void>
}

type TStoredRow = ReturnType<typeof DrizzlePartyMapper.toDrizzle>

/** A linha como o `jsonb` a devolve: sem as chaves `undefined`. */
const stored = (row: TStoredRow): TStoredRow => JSON.parse(JSON.stringify(row))

/** D-229 (c): o que conta para a `revision` é tudo menos o tempo da partida. */
function withoutPlayTime({ state, ...row }: TStoredRow) {
  return {
    ...row,
    state: {
      ...state,
      playTime: undefined,
      lastDimensionCompletion: {
        ...state.lastDimensionCompletion,
        playTimeSeconds: undefined,
      },
    },
  }
}

/** D-229 (d): o resumo perdeu o tempo (visto) ou deu lugar a outra conclusão. */
function dropsReceiptTime(
  before: TDimensionCompletionResult | null | undefined,
  next: TDimensionCompletionResult | null | undefined
): boolean {
  if (!before) return false
  const sameCompletion =
    next?.completedAt === before.completedAt &&
    next.completedDimensionCardId === before.completedDimensionCardId
  return (
    !sameCompletion ||
    (typeof before.playTimeSeconds === 'number' &&
      typeof next.playTimeSeconds !== 'number')
  )
}

/** Save anterior ao histórico (REQ-294): só os recibos dizem as conclusões antigas. */
const needsReceiptHistory = ({ state }: TPartyRow): boolean =>
  typeof state === 'object' &&
  state !== null &&
  !('completedDimensions' in state) &&
  'lastDimensionCompletion' in state

/** Um save = uma linha; cada gravação é um único comando, logo atômica (D-31, REQ-22). */
@Injectable()
export class DrizzlePartiesRepository implements PartiesRepository {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly gameConfigRepository: GameConfigRepository,
    @Optional()
    @Inject(ABILITY_RENAMES)
    private readonly abilityRenames: readonly TAbilityRename[] = []
  ) {}

  async create(party: Party): Promise<void> {
    await this.db.insert(parties).values(DrizzlePartyMapper.toDrizzle(party))
  }

  async save(party: Party): Promise<void> {
    await this.withLockedParty(party.id.toString(), async (current, save) => {
      if (!current) throw new Error(`Grupo inexistente: ${party.id.toString()}`)
      await save(party)
    })
  }

  /** Uma consulta de histórico para todos os saves que precisarem (D-230). */
  private async restore(
    db: Pick<Database, 'selectDistinct'>,
    rows: readonly TPartyRow[]
  ): Promise<Party[]> {
    const ids = rows.filter(needsReceiptHistory).map(({ id }) => id)
    const histories = new Map<string, TCompletedDimension[]>()
    if (ids.length) {
      for (const { partyId, ...entry } of await this.receiptHistory(db, ids)) {
        const history = histories.get(partyId)
        if (history) history.push(entry)
        else histories.set(partyId, [entry])
      }
    }
    return rows.map((row) =>
      DrizzlePartyMapper.toDomain(
        row,
        this.abilityRenames,
        histories.get(row.id)
      )
    )
  }

  private receiptHistory(
    db: Pick<Database, 'selectDistinct'>,
    partyIds: string[]
  ) {
    const summary = sql`${partyActionReceipts.response}->'lastDimensionCompletion'`
    return db
      .selectDistinct({
        partyId: partyActionReceipts.partyId,
        dimensionCardId: sql<string>`${summary}->>'completedDimensionCardId'`,
        name: sql<string>`${summary}->>'completedDimensionName'`,
        completedAt: sql<string>`${summary}->>'completedAt'`,
      })
      .from(partyActionReceipts)
      .where(
        and(
          inArray(partyActionReceipts.partyId, partyIds),
          sql`${summary}->>'completedAt' is not null`
        )
      )
  }

  async findById(id: string): Promise<Party | null> {
    // A coluna é `uuid`: outro texto faria o Postgres lançar; não existe, logo `null`.
    if (!UUID.test(id)) return null
    const rows = await this.db.select().from(parties).where(eq(parties.id, id))
    const [party] = await this.restore(this.db, rows)
    return party ?? null
  }

  async withLockedParty<T>(
    id: string,
    run: (
      party: Party | null,
      save: (party: Party) => Promise<void>,
      receipts: TLockedReceipts
    ) => Promise<T>
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      const rows = UUID.test(id)
        ? await tx
            .select()
            .from(parties)
            .where(eq(parties.id, id))
            .for('update')
        : []
      const [current = null] = await this.restore(tx, rows)
      let revision = current?.revision ?? 1
      let before = current && stored(DrizzlePartyMapper.toDrizzle(current))
      const forParty = eq(partyActionReceipts.partyId, id)
      return run(
        current,
        async (party) => {
          const row = { ...DrizzlePartyMapper.toDrizzle(party), revision }
          const next = stored(row)
          if (before && isDeepStrictEqual(before, next)) {
            party.recordSavedRevision(revision)
            return
          }
          const onlyPlayTime =
            before &&
            isDeepStrictEqual(withoutPlayTime(before), withoutPlayTime(next))
          if (!onlyPlayTime) revision += 1
          if (!Number.isSafeInteger(revision))
            throw new Error('Revisão do save excedida')
          await tx
            .update(parties)
            .set({ ...row, revision })
            .where(eq(parties.id, id))
          if (
            dropsReceiptTime(
              before?.state.lastDimensionCompletion,
              next.state.lastDimensionCompletion
            )
          )
            await tx
              .update(partyActionReceipts)
              .set({
                response: sql`jsonb_set(${partyActionReceipts.response}, '{lastDimensionCompletion,playTimeSeconds}', 'null')`,
              })
              .where(
                and(
                  forParty,
                  sql`jsonb_typeof(${partyActionReceipts.response}->'lastDimensionCompletion'->'playTimeSeconds') = 'number'`
                )
              )
          before = { ...next, revision }
          party.recordSavedRevision(revision)
        },
        {
          find: async (route, key) => {
            const [receipt] = await tx
              .select()
              .from(partyActionReceipts)
              .where(
                and(
                  forParty,
                  eq(partyActionReceipts.route, route),
                  eq(partyActionReceipts.key, key)
                )
              )
            return receipt
          },
          findPending: async () => {
            return tx
              .select()
              .from(partyActionReceipts)
              .where(and(forParty, isNull(partyActionReceipts.response)))
          },
          save: async ({
            key,
            route,
            action,
            domainEvents,
            combatUpdates,
            response,
          }) => {
            await tx
              .insert(partyActionReceipts)
              .values({
                partyId: id,
                key,
                route,
                action,
                domainEvents,
                combatUpdates,
                response,
              })
              .onConflictDoUpdate({
                target: [
                  partyActionReceipts.partyId,
                  partyActionReceipts.route,
                  partyActionReceipts.key,
                ],
                set: { domainEvents, combatUpdates, response },
              })
          },
        }
      )
    })
  }

  async findAll(): Promise<Party[]> {
    const rows = await this.db.select().from(parties)
    return this.restore(this.db, rows)
  }

  /** REQ-39: lê todos os saves; o editor só existe em dev (II.6). */
  async findContentInUse(): Promise<{
    collectionIds: ReadonlySet<string>
    cardIds: ReadonlySet<string>
    playerClasses: ReadonlySet<string>
    avatarIds: ReadonlySet<string>
  }> {
    const cardIds = new Set<string>()
    const collectionIds = new Set<string>()
    const playerClasses = new Set<string>()
    const avatarIds = new Set<string>()
    const [savedParties, gameConfig] = await Promise.all([
      this.findAll(),
      this.gameConfigRepository.get(),
    ])
    for (const entry of gameConfig?.values.reserveDeck ?? []) {
      if (entry.type === 'card') cardIds.add(entry.cardId)
    }
    for (const party of savedParties) {
      const inUse = party.contentInUse()
      for (const id of party.dimension.commercialCollectionIds ?? [])
        collectionIds.add(id)
      for (const id of inUse.cardIds) cardIds.add(id)
      for (const playerClass of inUse.playerClasses)
        playerClasses.add(playerClass)
      for (const member of party.members) {
        if (member.avatarId !== null) avatarIds.add(member.avatarId)
      }
    }
    return { cardIds, playerClasses, collectionIds, avatarIds }
  }

  async delete(party: Party): Promise<void> {
    await this.db.delete(parties).where(eq(parties.id, party.id.toString()))
  }
}
