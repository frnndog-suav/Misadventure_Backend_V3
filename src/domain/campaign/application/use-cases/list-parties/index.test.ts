import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import { makeDimensionCard } from '../../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import {
  FEAT_49_COLLECTIONS,
  FEAT_49_DIMENSIONS,
  FEAT_49_ORDERS,
  makeFeat49Saves,
} from '../../../../../../test/feat-49-saves'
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
      [{ pageSize: '11' }, [{ field: 'pageSize', reason: 'invalidValue' }]],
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

  describe('FEAT-49: novas ordens e tamanhos de página', () => {
    let catalog: InMemoryCardCatalog

    beforeEach(async () => {
      catalog = new InMemoryCardCatalog()
      catalog.collections.push(...FEAT_49_COLLECTIONS)
      catalog.cards.push(
        ...FEAT_49_DIMENSIONS.map((card) => makeDimensionCard(card))
      )
      sut = new ListPartiesUseCase(repository, catalog)
      for (const party of makeFeat49Saves()) await repository.create(party)
    })

    const run = async (query: TQuery) => {
      const result = await sut.execute(query)
      if (!result.isRight()) throw new Error('esperava sucesso')
      return result.value
    }

    it.each(FEAT_49_ORDERS)(
      'REQ-306: sort=%s order=%s → %j em três páginas',
      async (sort, order, expected) => {
        const all = expected.map((n) => `Ordem ${n}`)
        for (const page of [1, 2, 3]) {
          const result = await run({
            q: 'ordem',
            pageSize: '2',
            page: String(page),
            sort,
            ...(order && { order }),
          })
          expect(result).toMatchObject({ total: 5, page, pageSize: 2 })
          expect(result.parties.map(({ name }) => name)).toEqual(
            all.slice((page - 1) * 2, page * 2)
          )
        }
      }
    )

    it.each(['dimension', 'round', 'playTimeSeconds'])(
      'REQ-306: sort=%s deixa por último a sucessora por preparar e a carta ou coleção ausente',
      async (sort) => {
        const [base] = makeFeat49Saves()
        const extra = (
          name: string,
          minute: number,
          override: Parameters<typeof makeParty>[0]
        ) =>
          repository.create(
            makeParty(
              {
                name,
                savedAt: at(`2026-12-27T11:0${minute}:00.000Z`),
                ...override,
              },
              new UniqueEntityID(name)
            )
          )
        catalog.cards.push(
          makeDimensionCard({
            id: 'arctic.next',
            collectionId: 'arctic',
            releaseOrder: 2,
          }),
          makeDimensionCard({ id: 'lost.dimension', collectionId: 'lost' })
        )
        await extra('sucessora', 3, {
          status: 'frozen',
          dimension: base.dimension,
          lastDimensionCompletion: {
            completedDimensionCardId: 'arctic.valley',
            completedDimensionName: 'Vale',
            completedByMemberId: base.hostMemberId.toString(),
            finalBossDefeated: true,
            members: [],
            next: { type: 'frozen' },
            completedAt: '2026-12-01T10:00:00.000Z',
          },
        })
        await extra('sem carta', 2, {
          dimension: { ...base.dimension, dimensionCardId: 'gone' },
        })
        await extra('sem coleção', 1, {
          dimension: { ...base.dimension, dimensionCardId: 'lost.dimension' },
        })

        for (const order of ['asc', 'desc']) {
          const { parties } = await run({ sort, order })
          expect(parties.slice(4).map(({ name }) => name)).toEqual([
            'sucessora',
            'sem carta',
            'sem coleção',
            'Ordem 4',
            'Ordem 5',
          ])
          expect(parties[4].status).toBe('idle')
        }
      }
    )

    it('REQ-306 (D-231 c): só as ordens da dimensão consultam o catálogo, uma vez por dimensão dos saves filtrados', async () => {
      const findCard = vi.spyOn(catalog, 'findCard')

      for (const sort of [
        'savedAt',
        'createdAt',
        'name',
        'status',
        'members',
        'completedDimensionCount',
      ])
        await run({ sort })
      expect(findCard).not.toHaveBeenCalled()

      await run({ sort: 'dimension', character: 'bia' })
      expect(findCard.mock.calls.flat().sort()).toEqual([
        'arctic-peak.peak',
        'arctic.valley',
      ])
      findCard.mockClear()
      await run({ sort: 'round' })
      expect(findCard).toHaveBeenCalledTimes(3)
    })

    it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 25, 50])(
      'REQ-307: pageSize=%i é aceito e limita os itens',
      async (pageSize) => {
        const result = await run({ pageSize: String(pageSize) })
        expect(result).toMatchObject({ total: 6, page: 1, pageSize })
        expect(result.parties).toHaveLength(Math.min(6, pageSize))
      }
    )

    it.each([
      { pageSize: '0' },
      { pageSize: '11' },
      { pageSize: '07' },
      { pageSize: '' },
      { pageSize: '-1' },
      { pageSize: '1.5' },
      { pageSize: ' 5' },
      { pageSize: '24' },
      { pageSize: ['5', '5'] },
      { sort: 'collection' },
    ])('REQ-307: consulta %o → invalidValue', async (query) => {
      const result = await sut.execute(query)
      if (!result.isLeft()) throw new Error('esperava erro')
      expect(result.value.details.fields).toEqual([
        { field: Object.keys(query)[0], reason: 'invalidValue' },
      ])
    })
  })
})
