import { beforeEach, describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import { makeDimensionCard } from '../../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'

import { ListPartiesUseCase } from '.'

let repository: InMemoryPartiesRepository
let sut: ListPartiesUseCase

const at = (iso: string) => fixedClock(iso).now()

type TQuery = Record<string, string | string[]>

describe('ListPartiesUseCase', () => {
  beforeEach(() => {
    repository = new InMemoryPartiesRepository()
    sut = new ListPartiesUseCase(repository, new InMemoryCardCatalog())
  })

  it('REQ-18: sem saves → []', async () => {
    const result = await sut.execute()

    expect(result.isRight()).toBe(true)
    if (result.isRight()) expect(result.value.parties).toEqual([])
  })

  it('REQ-268: sem saves → página 1, pageSize 10, total 0', async () => {
    const result = await sut.execute({})

    if (!result.isRight()) throw new Error('esperava sucesso')
    expect(result.value).toEqual({
      parties: [],
      total: 0,
      page: 1,
      pageSize: 10,
    })
  })

  it('REQ-18: ordena por savedAt decrescente; empate por id crescente', async () => {
    const old = makeParty(
      { savedAt: at('2026-11-14T10:00:00.000Z') },
      new UniqueEntityID('a')
    )
    const tieB = makeParty(
      { savedAt: at('2026-11-14T12:00:00.000Z') },
      new UniqueEntityID('b')
    )
    const tieA = makeParty(
      { savedAt: at('2026-11-14T12:00:00.000Z') },
      new UniqueEntityID('B')
    )
    const newest = makeParty(
      { savedAt: at('2026-11-14T13:00:00.000Z') },
      new UniqueEntityID('c')
    )
    for (const party of [old, tieB, newest, tieA])
      await repository.create(party)

    const result = await sut.execute()

    if (!result.isRight()) throw new Error('esperava sucesso')
    expect(result.value.parties.map((p) => p.id.toString())).toEqual([
      'c',
      'B',
      'b',
      'a',
    ])
  })

  describe('aditivo FEAT-05: saves paginados (REQ-268 a REQ-270)', () => {
    const member = (name: string) =>
      PartyMember.create(
        { characterName: name, kind: 'human', player: makePlayerState() },
        new UniqueEntityID(`member-${name}`)
      )
    // A "Os Teimosos" (Lia), B "Ávidos" (João, inSession), C "os errantes" (Bia).
    const seed = async () => {
      const a = makeParty(
        {
          name: 'Os Teimosos',
          members: [member('Lia')],
          createdAt: at('2026-12-01T10:00:00.000Z'),
          savedAt: at('2026-12-01T10:00:00.000Z'),
        },
        new UniqueEntityID('A')
      )
      const b = makeParty(
        {
          name: 'Ávidos',
          members: [member('João')],
          status: 'inSession',
          createdAt: at('2026-12-01T10:00:01.000Z'),
          savedAt: at('2026-12-01T10:00:03.000Z'),
        },
        new UniqueEntityID('B')
      )
      const c = makeParty(
        {
          name: 'os errantes',
          members: [member('Bia')],
          createdAt: at('2026-12-01T10:00:02.000Z'),
          savedAt: at('2026-12-01T10:00:02.000Z'),
        },
        new UniqueEntityID('C')
      )
      for (const party of [a, b, c]) await repository.create(party)
    }
    const ids = async (query: TQuery) => {
      const result = await sut.execute(query)
      if (!result.isRight()) throw new Error('esperava sucesso')
      return result.value.parties.map((p) => p.id.toString())
    }
    const fieldsOf = async (query: TQuery) => {
      const result = await sut.execute(query)
      if (!result.isLeft()) throw new Error('esperava erro')
      expect(result.value).toMatchObject({
        code: 'PARTY_QUERY_INVALID',
        message: 'Filtro de jogos inválido.',
      })
      return result.value.details.fields
    }

    it('REQ-268: pagina com pageSize padrão 10 ou 25; página além do fim → vazia com total real', async () => {
      for (let i = 0; i < 12; i++)
        await repository.create(
          makeParty(
            {
              savedAt: at(
                `2026-12-01T10:00:${String(i).padStart(2, '0')}.000Z`
              ),
            },
            new UniqueEntityID(`p${String(i).padStart(2, '0')}`)
          )
        )

      const first = await sut.execute({})
      const second = await sut.execute({ page: '2' })
      const beyond = await sut.execute({ page: '3' })
      const big = await sut.execute({ pageSize: '25' })

      if (
        !first.isRight() ||
        !second.isRight() ||
        !beyond.isRight() ||
        !big.isRight()
      )
        throw new Error('esperava sucesso')
      expect(first.value.parties).toHaveLength(10)
      expect(first.value).toMatchObject({ total: 12, page: 1, pageSize: 10 })
      expect(second.value.parties.map((p) => p.id.toString())).toEqual([
        'p01',
        'p00',
      ])
      expect(second.value.page).toBe(2)
      expect(beyond.value).toMatchObject({ parties: [], total: 12, page: 3 })
      expect(big.value.parties).toHaveLength(12)
      expect(big.value.pageSize).toBe(25)
    })

    it('REQ-268: pageSize 50 é aceito', async () => {
      await seed()
      const result = await sut.execute({ pageSize: '50' })
      if (!result.isRight()) throw new Error('esperava sucesso')
      expect(result.value.pageSize).toBe(50)
    })

    it('REQ-269: q ignora maiúsculas, acentos e espaços das pontas; vazio = sem filtro', async () => {
      await seed()
      expect(await ids({ q: 'TEIM' })).toEqual(['A'])
      expect(await ids({ q: '  avidos ' })).toEqual(['B'])
      expect(await ids({ q: '   ' })).toEqual(['B', 'C', 'A'])
    })

    it('REQ-269: character, status e intervalo de savedAt (savedTo exclusivo)', async () => {
      await seed()
      expect(await ids({ character: 'joao' })).toEqual(['B'])
      expect(await ids({ status: 'inSession' })).toEqual(['B'])
      expect(await ids({ status: 'frozen' })).toEqual([])
      expect(await ids({ savedFrom: '2026-12-01T10:00:02.000Z' })).toEqual([
        'B',
        'C',
      ])
      expect(await ids({ savedTo: '2026-12-01T10:00:02.000Z' })).toEqual(['A'])
    })

    it('REQ-269: filtros combinam com E e total conta todos que passam', async () => {
      await seed()
      const result = await sut.execute({
        q: 'o',
        status: 'idle',
        pageSize: '10',
      })
      if (!result.isRight()) throw new Error('esperava sucesso')
      expect(result.value.parties.map((p) => p.id.toString())).toEqual([
        'C',
        'A',
      ])
      expect(result.value.total).toBe(2)
    })

    it.each([
      [{ sort: 'name' }, ['B', 'C', 'A']],
      [{ sort: 'name', order: 'desc' }, ['A', 'C', 'B']],
      [{ sort: 'status' }, ['B', 'C', 'A']],
      [{ sort: 'status', order: 'desc' }, ['C', 'A', 'B']],
      [{ sort: 'createdAt', order: 'asc' }, ['A', 'B', 'C']],
      [{ sort: 'createdAt' }, ['C', 'B', 'A']],
      [{ sort: 'savedAt', order: 'asc' }, ['A', 'C', 'B']],
    ])('REQ-269: ordena por %o', async (query, expected) => {
      await seed()
      expect(await ids(query)).toEqual(expected)
    })

    it('REQ-269: desempate por savedAt mais recente e id crescente', async () => {
      const older = at('2026-12-01T10:00:00.000Z')
      const newer = at('2026-12-01T11:00:00.000Z')
      await repository.create(
        makeParty({ name: 'X', savedAt: older }, new UniqueEntityID('z'))
      )
      await repository.create(
        makeParty({ name: 'x', savedAt: newer }, new UniqueEntityID('y'))
      )
      await repository.create(
        makeParty({ name: 'X', savedAt: newer }, new UniqueEntityID('w'))
      )

      expect(await ids({ sort: 'name' })).toEqual(['w', 'y', 'z'])
    })

    it('REQ-268: save congelado com sucessora publicada é filtrado como idle', async () => {
      const current = makeDimensionCard({ id: 'fixture.test-dimension' })
      const next = makeDimensionCard({
        id: 'next.dimension',
        collectionId: 'next',
        releaseOrder: 2,
      })
      const catalog = new InMemoryCardCatalog()
      catalog.collections.push(
        { id: 'fixture', name: 'fixture' },
        { id: 'next', name: 'next' }
      )
      catalog.cards.push(current, next)
      sut = new ListPartiesUseCase(repository, catalog)
      const base = makeParty()
      await repository.create(
        makeParty(
          {
            status: 'frozen',
            lastDimensionCompletion: {
              completedDimensionCardId: current.id,
              completedDimensionName: current.name,
              completedByMemberId: base.hostMemberId.toString(),
              finalBossDefeated: true,
              members: [],
              next: { type: 'frozen' },
              completedAt: '2026-12-01T10:00:00.000Z',
            },
          },
          new UniqueEntityID('F')
        )
      )

      expect(await ids({ status: 'idle' })).toEqual(['F'])
      expect(await ids({ status: 'frozen' })).toEqual([])
    })

    it.each([
      [{ status: 'x' }, [{ field: 'status', reason: 'invalidValue' }]],
      [{ sort: 'id' }, [{ field: 'sort', reason: 'invalidValue' }]],
      [{ order: 'up' }, [{ field: 'order', reason: 'invalidValue' }]],
      [{ page: '0' }, [{ field: 'page', reason: 'invalidValue' }]],
      [{ page: '1.5' }, [{ field: 'page', reason: 'invalidValue' }]],
      [{ page: 'a' }, [{ field: 'page', reason: 'invalidValue' }]],
      [{ pageSize: '7' }, [{ field: 'pageSize', reason: 'invalidValue' }]],
      [{ savedFrom: 'ontem' }, [{ field: 'savedFrom', reason: 'invalidDate' }]],
      [
        { savedTo: '2026-13-45T00:00:00Z' },
        [{ field: 'savedTo', reason: 'invalidDate' }],
      ],
      [
        { savedFrom: '2026-02-31T00:00:00Z' },
        [{ field: 'savedFrom', reason: 'invalidDate' }],
      ],
      [
        { savedFrom: '2026-12-01T24:00:00Z' },
        [{ field: 'savedFrom', reason: 'invalidDate' }],
      ],
      [
        { savedFrom: '2026-12-02T00:00:00Z', savedTo: '2026-12-01T00:00:00Z' },
        [{ field: 'savedTo', reason: 'rangeInverted' }],
      ],
      [
        { status: ['idle', 'frozen'] },
        [{ field: 'status', reason: 'invalidValue' }],
      ],
      [
        { page: '0', status: 'x' },
        [
          { field: 'status', reason: 'invalidValue' },
          { field: 'page', reason: 'invalidValue' },
        ],
      ],
    ])('REQ-270: consulta %o → PARTY_QUERY_INVALID', async (query, fields) => {
      await seed()
      expect(await fieldsOf(query)).toEqual(fields)
    })

    it('REQ-270: q e character repetidos usam o primeiro valor; parâmetro desconhecido é ignorado', async () => {
      await seed()
      expect(await ids({ q: ['teim', 'avidos'], extra: 'x' })).toEqual(['A'])
      expect(await ids({ character: ['bia', 'joao'] })).toEqual(['C'])
    })
  })
})
