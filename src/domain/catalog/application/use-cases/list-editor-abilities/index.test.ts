import { beforeEach, describe, expect, it } from 'vitest'

import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { makeStoredAbility } from '../../../../../../test/factories/make-library-ability'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'

import { ListEditorAbilitiesUseCase } from '.'

let store: InMemoryContentStore
let sut: ListEditorAbilitiesUseCase

const none = {
  slots: [],
  tags: [],
  classes: [],
  specializations: [],
  rarities: [],
}

/** Os três do contrato: H (jogador), E (só inimigo) e R (só em arma Espada). */
function seed(): void {
  store.abilities = [
    makeStoredAbility({}, 'published'),
    makeStoredAbility(
      {
        id: 'fixture.shatter',
        name: 'Estilhaçar',
        holder: 'enemy',
        form: 'area',
        element: null,
        target: 'allOpponents',
        timing: 'both',
      },
      'draft'
    ),
    makeStoredAbility(
      {
        id: 'fixture.sword-only',
        name: 'Só Espada',
        classRestriction: ['warrior'],
        equipmentRestriction: {
          ...none,
          slots: ['weapon'],
          tags: ['Espada'],
          rarities: ['rare'],
        },
      },
      'published'
    ),
  ]
}

async function ids(query: Record<string, unknown>): Promise<string[]> {
  const result = await sut.execute(query)
  if (result.isLeft()) throw new Error('esperava sucesso')
  return result.value.page.items.map(({ id }) => id)
}

describe('ListEditorAbilitiesUseCase', () => {
  beforeEach(() => {
    store = new InMemoryContentStore()
    seed()
    sut = new ListEditorAbilitiesUseCase(store)
  })

  it('REQ-260: pageSize padrão 25, página 1, ordem por name e depois id (sem acento e maiúscula)', async () => {
    store.abilities.push(
      makeStoredAbility({ id: 'fixture.b', name: 'corte flamejante' })
    )

    const result = await sut.execute({})

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.page).toMatchObject({ total: 4, page: 1, pageSize: 25 })
    expect(result.value.page.items.map(({ id }) => id)).toEqual([
      'fixture.b',
      'fixture.flame-cut',
      'fixture.shatter',
      'fixture.sword-only',
    ])
  })

  it('REQ-260: o item é o EditorAbilitySummary, com usedByCount', async () => {
    const result = await sut.execute({ q: 'flame' })

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.page.items).toEqual([
      {
        id: 'fixture.flame-cut',
        name: 'Corte Flamejante',
        status: 'published',
        holder: 'player',
        form: 'targeted',
        element: 'fire',
        timing: 'combat',
        usedByCount: 0,
      },
    ])
  })

  it('REQ-260: paginação (page e pageSize) e total', async () => {
    const result = await sut.execute({ page: '2', pageSize: '25' })

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.page).toMatchObject({ total: 3, page: 2, items: [] })
  })

  it('REQ-260: filtros q, status, form, element, timing, holder, inUse', async () => {
    expect(await ids({ q: 'ESTILHACAR' })).toEqual(['fixture.shatter'])
    expect(await ids({ q: 'sword' })).toEqual(['fixture.sword-only'])
    expect(await ids({ status: 'draft' })).toEqual(['fixture.shatter'])
    expect(await ids({ form: 'area' })).toEqual(['fixture.shatter'])
    expect(await ids({ element: 'none' })).toEqual(['fixture.shatter'])
    expect(await ids({ element: 'fire' })).toEqual([
      'fixture.flame-cut',
      'fixture.sword-only',
    ])
    expect(await ids({ timing: 'both' })).toEqual(['fixture.shatter'])
    expect(await ids({ holder: 'enemy' })).toEqual(['fixture.shatter'])
    expect(await ids({ inUse: 'false' })).toHaveLength(3)
    expect(await ids({ inUse: 'true' })).toEqual([])
  })

  it('REQ-260: filtros classId, slot, tag, rarity (restrições da habilidade)', async () => {
    expect(await ids({ classId: 'warrior' })).toEqual(['fixture.sword-only'])
    expect(await ids({ slot: 'weapon' })).toEqual(['fixture.sword-only'])
    expect(await ids({ tag: 'espada' })).toEqual(['fixture.sword-only'])
    expect(await ids({ rarity: 'rare' })).toEqual(['fixture.sword-only'])
    expect(await ids({ rarity: 'epic' })).toEqual([])
  })

  it('REQ-260: filtro specialization usa classe:especialização', async () => {
    const ref = { classId: 'warrior' as const, specializationId: 'knight' }
    store.abilities.push(
      makeStoredAbility({
        id: 'fixture.knight',
        specializationRestriction: [ref],
      })
    )

    expect(await ids({ specialization: 'warrior:knight' })).toEqual([
      'fixture.knight',
    ])
  })

  it('REQ-260: fitHolder=player com arma Espada → H e R, não E', async () => {
    expect(
      await ids({
        fitHolder: 'player',
        fitSlot: 'weapon',
        fitTag: 'Espada',
        fitRarity: 'rare',
        fitClass: 'warrior',
      })
    ).toEqual(['fixture.flame-cut', 'fixture.sword-only'])
    expect(
      await ids({ fitHolder: 'player', fitSlot: 'weapon', fitTag: 'Espada' })
    ).toEqual(['fixture.flame-cut'])
  })

  it('REQ-260: fitSlot=torso → H, sem R nem E; fit sem fitHolder vale como player', async () => {
    expect(await ids({ fitHolder: 'player', fitSlot: 'torso' })).toEqual([
      'fixture.flame-cut',
    ])
    expect(await ids({ fitSlot: 'torso' })).toEqual(['fixture.flame-cut'])
  })

  it('REQ-260: fitHolder=enemy devolve holder diferente de player; fit* e outros filtros combinam', async () => {
    expect(await ids({ fitHolder: 'enemy' })).toEqual(['fixture.shatter'])
    expect(
      await ids({ fitHolder: 'player', status: 'published', q: 'só' })
    ).toEqual([])
    expect(
      await ids({ fitHolder: 'player', status: 'published', q: 'flame' })
    ).toEqual(['fixture.flame-cut'])
  })

  it('REQ-260: fitTag e fitClass repetíveis ("ou" dentro do critério)', async () => {
    expect(
      await ids({
        fitSlot: 'weapon',
        fitTag: ['Adaga', 'espada'],
        fitRarity: 'rare',
        fitClass: ['mage', 'warrior'],
      })
    ).toEqual(['fixture.flame-cut', 'fixture.sword-only'])
  })

  it('REQ-260: pageSize 30 → CONTENT_INVALID em pageSize; page 0 e valores desconhecidos também', async () => {
    const size = await sut.execute({ pageSize: '30' })
    const page = await sut.execute({ page: '0' })
    const unknown = await sut.execute({
      status: 'x',
      form: 'x',
      holder: 'x',
      fitHolder: 'both',
      element: 'x',
      q: ['a', 'b'],
    })

    expect(size.isLeft() && size.value).toBeInstanceOf(ContentInvalidError)
    expect((size.value as ContentInvalidError).details.fields).toEqual([
      { path: 'pageSize', reason: 'outOfRange' },
    ])
    expect((page.value as ContentInvalidError).details.fields).toEqual([
      { path: 'page', reason: 'outOfRange' },
    ])
    expect(
      (unknown.value as ContentInvalidError).details.fields.map(
        ({ path }) => path
      )
    ).toEqual(['q', 'status', 'form', 'element', 'holder', 'fitHolder'])
  })
})
