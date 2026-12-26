import { readFile } from 'node:fs/promises'
import { Test } from '@nestjs/testing'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { SeededRng } from '@/core/rng/seeded-rng'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import type { TDimensionCompletionResult } from '@/domain/campaign/enterprise/entities/party'
import { DatabaseModule } from '@/infra/database/database.module'
import type { DrizzlePartiesRepository } from '@/infra/database/drizzle/repositories/drizzle-parties-repository'
import { type Database, DRIZZLE } from '@/infra/database/database.tokens'
import { EnvModule } from '@/infra/env/env.module'
import { makeParty } from '../../../../../test/factories/make-party'
import type { TestingModule } from '@nestjs/testing'

const ID_1 = '00000000-0000-4000-8000-000000000001'
const ID_2 = '00000000-0000-4000-8000-000000000002'
const ID_3 = '00000000-0000-4000-8000-000000000003'

describe('DrizzlePartiesRepository (e2e)', () => {
  let moduleRef: TestingModule
  let repository: PartiesRepository
  let db: Database

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [EnvModule, DatabaseModule],
    }).compile()
    await moduleRef.init()
    repository = moduleRef.get(PartiesRepository)
    db = moduleRef.get(DRIZZLE)
  })

  beforeEach(async () => {
    await db.execute(sql`delete from parties`)
  })

  afterAll(async () => {
    await moduleRef.close()
  })

  it('REQ-22: cria, salva e lê de volta igual, com o próximo sorteio idêntico', async () => {
    const rng = SeededRng.fromSeed(123)
    const party = makeParty({ rngState: rng.state() }, new UniqueEntityID(ID_1))
    await repository.create(party)

    for (let i = 0; i < 10; i++) rng.nextInt(1, 6)
    const changed = makeParty(
      {
        status: 'inSession',
        rngState: rng.state(),
        savedAt: new Date('2026-11-15T10:00:00.000Z'),
      },
      new UniqueEntityID(ID_1)
    )
    await repository.save(changed)

    const read = await repository.findById(ID_1)

    expect(read).not.toBeNull()
    expect(read?.name).toBe(changed.name)
    expect(read?.status).toBe('inSession')
    expect(read?.members.map((m) => m.characterName)).toEqual(['Lia'])
    expect(read?.hostMemberId.toString()).toBe('member-1')
    expect(read?.config).toEqual(changed.config)
    expect(read?.rngState).toEqual(changed.rngState)
    expect(read?.createdAt).toEqual(changed.createdAt)
    expect(read?.savedAt).toEqual(changed.savedAt)
    const readRng = SeededRng.fromState(read!.rngState)
    expect(readRng.nextInt(1, 6)).toBe(rng.nextInt(1, 6))
  })

  it('REQ-22: id inexistente devolve null', async () => {
    expect(await repository.findById(ID_2)).toBeNull()
  })

  it('REQ-19: id que não é uuid devolve null (sem erro do banco)', async () => {
    expect(await repository.findById('nao-existe')).toBeNull()
  })

  it('REQ-22: save de grupo inexistente lança e não grava nada', async () => {
    await expect(
      repository.save(makeParty({}, new UniqueEntityID(ID_2)))
    ).rejects.toThrow()
    expect(await repository.findAll()).toEqual([])
  })

  it('REQ-18: findAll devolve todos os saves (a ordem é do caso de uso)', async () => {
    await repository.create(makeParty({ name: 'A' }, new UniqueEntityID(ID_1)))
    await repository.create(makeParty({ name: 'B' }, new UniqueEntityID(ID_2)))

    const all = await repository.findAll()

    expect(all.map((p) => p.name).sort()).toEqual(['A', 'B'])
  })

  it('REQ-24: delete apaga só o save pedido', async () => {
    const keep = makeParty({}, new UniqueEntityID(ID_1))
    const gone = makeParty({}, new UniqueEntityID(ID_3))
    await repository.create(keep)
    await repository.create(gone)

    await repository.delete(gone)

    expect(await repository.findById(ID_3)).toBeNull()
    expect(await repository.findById(ID_1)).not.toBeNull()
  })

  it('D-31: grava uma linha com colunas consultáveis e state jsonb', async () => {
    await repository.create(makeParty({}, new UniqueEntityID(ID_1)))

    const rows = await db.execute(
      sql`select id, name, status, state->>'schemaVersion' as v from parties`
    )

    expect(rows.rows).toEqual([
      { id: ID_1, name: 'Os Teimosos', status: 'idle', v: '14' },
    ])
  })

  it('REQ-37: mapa, ordem, estado do jogador (com a ordem do deck) e RNG voltam iguais', async () => {
    const original = makeParty(
      { rngState: SeededRng.fromSeed(9).state() },
      new UniqueEntityID(ID_1)
    )
    await repository.create(original)

    const read = await repository.findById(ID_1)

    expect(read?.dimension).toEqual(original.dimension)
    expect(read?.turnOrder.map((id) => id.toString())).toEqual(
      original.turnOrder.map((id) => id.toString())
    )
    expect(read?.members[0]?.player).toEqual(original.members[0]?.player)
    expect(read?.members[0]?.player.deck).toEqual(
      original.members[0]?.player.deck
    )
    expect(read?.rngState).toEqual(original.rngState)
  })

  it('REQ-138/REQ-139: mercados, pool e expansões no jsonb voltam iguais e contam como conteúdo em uso', async () => {
    const markets = [
      {
        zoneId: 'fixture.gray-harbor',
        factorPercent: 104,
        singles: true,
        stock: [{ cardId: 'fixture.a-card', copies: 3 }],
        showcase: ['fixture.a-card', null],
      },
    ]
    const marketPool = [
      { cardId: 'fixture.a-card', departed: 2 },
      { cardId: 'fixture.b-card', departed: 0 },
    ]
    await repository.create(
      makeParty({ markets, marketPool }, new UniqueEntityID(ID_1))
    )

    const read = await repository.findById(ID_1)

    expect(read?.markets).toEqual(markets)
    expect(read?.marketPool).toEqual(marketPool)
    expect(read?.members[0]?.player.expansions).toEqual({
      vaultSlots: 0,
      deckSlots: 0,
      tcgFolder: 0,
      purse: 0,
      vaultGold: 0,
    })
    const { cardIds } = await repository.findContentInUse()
    expect(cardIds.has('fixture.a-card')).toBe(true)
    expect(cardIds.has('fixture.b-card')).toBe(true)
  })

  it('D-43: a migração 0002 apaga os saves v1', async () => {
    await db.execute(
      sql`insert into parties (id, name, status, state, created_at, saved_at)
          values (${ID_2}, 'Antigo', 'idle', '{"schemaVersion":1}'::jsonb, now(), now())`
    )
    const migration = await readFile(
      './src/infra/database/drizzle/migrations/0002_parties_v2.sql',
      'utf-8'
    )
    for (const statement of migration.split('--> statement-breakpoint')) {
      if (statement.trim()) await db.execute(sql.raw(statement))
    }

    expect(await repository.findAll()).toEqual([])
  })

  describe('tempo da partida (FEAT-48, D-229)', () => {
    const KEY_1 = '00000000-0000-4000-8000-0000000000a1'
    const KEY_2 = '00000000-0000-4000-8000-0000000000a2'
    const KEY_3 = '00000000-0000-4000-8000-0000000000a3'
    const AT = new Date('2026-12-26T12:00:00.000Z')
    const after = (seconds: number) => new Date(AT.getTime() + seconds * 1000)

    function completion(
      override: Partial<TDimensionCompletionResult> = {}
    ): TDimensionCompletionResult {
      return {
        completedDimensionCardId: 'fixture.test-dimension',
        completedDimensionName: 'Dimensão de Teste',
        completedByMemberId: 'member-1',
        finalBossDefeated: false,
        members: [],
        next: { type: 'frozen' },
        completedAt: '2026-12-26T12:00:00.000Z',
        playTimeSeconds: 40,
        ...override,
      }
    }

    const partyWith = (
      override: Parameters<typeof makeParty>[0] = {},
      id = ID_1
    ) => makeParty(override, new UniqueEntityID(id))

    type TRun = Parameters<DrizzlePartiesRepository['withLockedParty']>[1]
    type TLocked = Parameters<TRun>

    /** O grupo sempre existe nestes testes; os recibos só o repositório Drizzle entrega. */
    function locked<T>(
      id: string,
      run: (
        party: NonNullable<TLocked[0]>,
        save: TLocked[1],
        receipts: TLocked[2]
      ) => Promise<T>
    ) {
      return (repository as DrizzlePartiesRepository).withLockedParty(
        id,
        (party, save, receipts) => run(party!, save, receipts)
      )
    }

    function saveReceipt(
      id: string,
      route: 'action' | 'session' | 'advance',
      key: string,
      response: Record<string, unknown> | null
    ) {
      return locked(id, (_party, _save, receipts) =>
        receipts.save({
          route,
          key,
          action: null,
          combatUpdates: [],
          domainEvents: [],
          response: response as never,
        })
      )
    }

    function responseOf(
      id: string,
      route: 'action' | 'session' | 'advance',
      key: string
    ) {
      return locked(
        id,
        async (_party, _save, receipts) =>
          (await receipts.find(route, key))?.response as unknown
      )
    }

    async function revisionOf(id = ID_1) {
      return (await repository.findById(id))?.revision
    }

    it('REQ-305: os dois POSTs gravam o tempo sem subir a revision nem mudar o savedAt', async () => {
      await repository.create(
        partyWith({
          status: 'inSession',
          savedAt: AT,
          lastDimensionCompletion: completion(),
        })
      )

      for (const [state, at] of [
        ['active', after(0)],
        ['active', after(30)],
        ['paused', after(40)],
      ] as const) {
        await locked(ID_1, async (party, save) => {
          party.recordPlayTime(state, at)
          await save(party)
          expect(party.revision).toBe(1)
        })
      }
      await locked(ID_1, async (party, save) => {
        party.acknowledgeDimensionCompletion()
        await save(party)
      })

      const read = await repository.findById(ID_1)
      expect(read?.playTime).toEqual({ elapsedMs: 40_000, markedAt: null })
      expect(read?.lastDimensionCompletion?.playTimeSeconds).toBeNull()
      expect(read?.revision).toBe(1)
      expect(read?.savedAt).toEqual(AT)
    })

    it('REQ-305: outra mudança junto com o tempo sobe a revision', async () => {
      await repository.create(partyWith())

      await repository.save(
        partyWith({
          status: 'inSession',
          playTime: { elapsedMs: 1000, markedAt: null },
        })
      )

      expect(await revisionOf()).toBe(2)
    })

    it('REQ-305: só o tempo, depois de outra gravação na mesma transação, não volta a revision', async () => {
      await repository.create(partyWith({ status: 'inSession' }))

      await locked(ID_1, async (_party, save) => {
        await save(partyWith({ status: 'inSession', name: 'Outro nome' }))
        await save(
          partyWith({
            status: 'inSession',
            name: 'Outro nome',
            playTime: { elapsedMs: 1000, markedAt: null },
          })
        )
      })

      expect(await revisionOf()).toBe(2)
    })

    it('REQ-304: o resumo visto apaga o tempo de todos os recibos do grupo, e só dele', async () => {
      const summary = completion()
      const response = { name: 'x', lastDimensionCompletion: summary }
      const seen = {
        name: 'x',
        lastDimensionCompletion: { ...summary, playTimeSeconds: null },
      }
      await repository.create(partyWith({ lastDimensionCompletion: summary }))
      await repository.create(
        partyWith({ lastDimensionCompletion: summary }, ID_2)
      )
      await saveReceipt(ID_1, 'action', KEY_1, response)
      await saveReceipt(ID_1, 'session', KEY_2, response)
      await saveReceipt(ID_1, 'advance', KEY_3, null)
      await saveReceipt(ID_2, 'action', KEY_1, response)

      await locked(ID_1, async (party, save) => {
        party.acknowledgeDimensionCompletion()
        await save(party)
      })

      expect(await responseOf(ID_1, 'action', KEY_1)).toEqual(seen)
      expect(await responseOf(ID_1, 'session', KEY_2)).toEqual(seen)
      expect(await responseOf(ID_1, 'advance', KEY_3)).toBeNull()
      expect(await responseOf(ID_2, 'action', KEY_1)).toEqual(response)
    })

    it('REQ-304: nova conclusão apaga o tempo da anterior nos recibos e mantém o do recibo novo', async () => {
      const first = completion()
      const second = completion({
        completedDimensionCardId: 'fixture-next.next-dimension',
        completedAt: '2026-12-26T13:00:00.000Z',
        playTimeSeconds: 7,
      })
      await repository.create(partyWith({ lastDimensionCompletion: first }))
      await saveReceipt(ID_1, 'action', KEY_1, {
        lastDimensionCompletion: first,
      })
      await saveReceipt(ID_1, 'session', KEY_3, {
        lastDimensionCompletion: null,
      })

      await locked(ID_1, async (_party, save, receipts) => {
        await save(partyWith({ lastDimensionCompletion: second }))
        await receipts.save({
          route: 'action',
          key: KEY_2,
          action: null,
          combatUpdates: [],
          domainEvents: [],
          response: { lastDimensionCompletion: second } as never,
        })
      })

      expect(await responseOf(ID_1, 'action', KEY_1)).toEqual({
        lastDimensionCompletion: { ...first, playTimeSeconds: null },
      })
      expect(await responseOf(ID_1, 'action', KEY_2)).toEqual({
        lastDimensionCompletion: second,
      })
      expect(await responseOf(ID_1, 'session', KEY_3)).toEqual({
        lastDimensionCompletion: null,
      })
    })

    it('REQ-303: descongelar (mesma conclusão) mantém o tempo nos recibos', async () => {
      const summary = completion()
      await repository.create(partyWith({ lastDimensionCompletion: summary }))
      await saveReceipt(ID_1, 'action', KEY_1, {
        lastDimensionCompletion: summary,
      })

      await repository.save(
        partyWith({
          lastDimensionCompletion: {
            ...summary,
            next: {
              type: 'nextDimension',
              dimensionCardId: 'fixture-next.next-dimension',
              name: 'Segunda Dimensão',
            },
          },
        })
      )

      expect(await responseOf(ID_1, 'action', KEY_1)).toEqual({
        lastDimensionCompletion: summary,
      })
    })

    it('REQ-300 (D-230): findAll recupera o histórico legado dos recibos, por save', async () => {
      const last = completion()
      const earlier = completion({
        completedDimensionCardId: 'fixture.old-dimension',
        completedDimensionName: 'Antiga',
        completedAt: '2026-12-01T12:00:00.000Z',
      })
      for (const id of [ID_1, ID_2]) {
        await repository.create(
          partyWith({ lastDimensionCompletion: last }, id)
        )
      }
      await repository.create(partyWith({}, ID_3))
      await saveReceipt(ID_1, 'action', KEY_1, {
        lastDimensionCompletion: earlier,
      })
      await saveReceipt(ID_1, 'session', KEY_2, {
        lastDimensionCompletion: earlier,
      })
      await db.execute(
        sql`update parties set state = state - 'completedDimensions'`
      )

      const counts = new Map(
        (await repository.findAll()).map((party) => [
          party.id.toString(),
          party.completedDimensions.length,
        ])
      )

      expect(counts).toEqual(
        new Map([
          [ID_1, 2],
          [ID_2, 1],
          [ID_3, 0],
        ])
      )
    })
  })
})
