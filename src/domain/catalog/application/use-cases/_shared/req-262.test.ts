import { beforeEach, describe, expect, it } from 'vitest'

import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import type { TContentStatus } from '@/domain/catalog/enterprise/value-objects/content'
import {
  makeCollection,
  makeCombatEventCard,
  makeEnemy,
  makeEquipmentCard,
  makeMountCard,
  makeZoneCard,
} from '../../../../../../test/factories/make-card'
import {
  makeLibraryAbility,
  makeStoredAbility,
} from '../../../../../../test/factories/make-library-ability'
import { FakeAbilityInputParser } from '../../../../../../test/fakes/fake-ability-input-parser'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { DeleteAbilityUseCase } from '../delete-ability'
import { GetEditorAbilityUseCase } from '../get-editor-ability'
import { ListEditorAbilitiesUseCase } from '../list-editor-abilities'
import { ReplaceAbilityUseCase } from '../replace-ability'

const H = 'fixture.flame-cut'
const R = 'fixture.sword-only'

let store: InMemoryContentStore

function addCard(card: TCard, status: TContentStatus = 'published'): void {
  store.cards.push({ card, status })
}

/** Espada que usa `H` e `R`, montaria que usa `H`, inimigo que usa `H` e ferreiro que usa `H`. */
function seed(): void {
  store = new InMemoryContentStore()
  store.collections = [{ ...makeCollection(), description: '' }]
  store.abilities = [
    // `both`: o equipamento e o inimigo da semente usam `H`
    makeStoredAbility({ holder: 'both' }, 'published'),
    makeStoredAbility(
      {
        id: R,
        name: 'Só Espada',
        equipmentRestriction: {
          slots: ['weapon'],
          tags: ['Espada'],
          classes: [],
          specializations: [],
          rarities: [],
        },
      },
      'published'
    ),
    makeStoredAbility({ id: 'fixture.unused', name: 'Sem Uso' }, 'draft'),
  ]
  addCard(makeEquipmentCard({ abilityIds: [H, R] }))
  addCard(
    makeMountCard({ id: 'fixture.war-pony', name: 'Pônei', abilityIds: [H] })
  )
  addCard(
    makeCombatEventCard({
      enemies: [makeEnemy({ abilityIds: [H] })],
    })
  )
  addCard(
    makeZoneCard({
      zoneActions: ['visitBlacksmith'],
      blacksmith: {
        enchantments: [
          {
            id: 'flame-sword',
            name: 'Chama na Lâmina',
            kind: 'ability',
            abilityId: H,
            materials: [],
          },
          {
            id: 'plain-glow',
            name: 'Brilho',
            kind: 'ability',
            abilityId: 'fixture.unused',
            materials: [],
          },
        ],
      },
    })
  )
}

describe('REQ-262: uso da habilidade', () => {
  beforeEach(seed)

  it('REQ-262: usedBy lista cartas (equipamento, montaria, evento de combate) e encantamentos do ferreiro', async () => {
    const result = await new GetEditorAbilityUseCase(store).execute({
      abilityId: H,
    })

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.editorAbility.usedBy).toEqual([
      {
        kind: 'card',
        collectionId: 'fixture',
        cardId: 'fixture.blade-of-dusk',
        name: 'Lâmina do Crepúsculo',
      },
      {
        kind: 'card',
        collectionId: 'fixture',
        cardId: 'fixture.howling-wolves',
        name: 'Lobos Uivantes',
      },
      {
        kind: 'card',
        collectionId: 'fixture',
        cardId: 'fixture.war-pony',
        name: 'Pônei',
      },
      {
        kind: 'blacksmithEnchantment',
        collectionId: 'fixture',
        cardId: 'fixture.whispering-grove',
        name: 'Chama na Lâmina',
        enchantmentId: 'flame-sword',
      },
    ])
  })

  it('REQ-262: sem uso, usedBy é vazio', async () => {
    store.cards = []

    const result = await new GetEditorAbilityUseCase(store).execute({
      abilityId: H,
    })

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.editorAbility.usedBy).toEqual([])
  })

  it('REQ-262: a listagem traz usedByCount real e o filtro inUse', async () => {
    const list = new ListEditorAbilitiesUseCase(store)

    const all = await list.execute({})
    const used = await list.execute({ inUse: 'true' })
    const free = await list.execute({ inUse: 'false' })

    if (all.isLeft() || used.isLeft() || free.isLeft())
      throw new Error('falhou')
    expect(
      Object.fromEntries(
        all.value.page.items.map((item) => [item.id, item.usedByCount])
      )
    ).toEqual({ [H]: 4, [R]: 1, 'fixture.unused': 1 })
    expect(used.value.page.items.map((item) => item.id)).toEqual([
      H,
      'fixture.unused',
      R,
    ])
    expect(free.value.page.items).toEqual([])
  })
})

describe('REQ-262: remoção', () => {
  beforeEach(seed)

  it('REQ-262: DELETE em uso → CONTENT_IN_USE com details.usedBy, nada muda', async () => {
    const result = await new DeleteAbilityUseCase(store).execute({
      abilityId: R,
    })

    if (result.isRight()) throw new Error('esperava recusa')
    expect(result.value.code).toBe('CONTENT_IN_USE')
    expect(result.value.details).toEqual({
      usedBy: [
        {
          kind: 'card',
          collectionId: 'fixture',
          cardId: 'fixture.blade-of-dusk',
          name: 'Lâmina do Crepúsculo',
        },
      ],
    })
    expect(store.abilities).toHaveLength(3)
  })

  it('REQ-262: DELETE usada só por encantamento do ferreiro também recusa', async () => {
    const result = await new DeleteAbilityUseCase(store).execute({
      abilityId: 'fixture.unused',
    })

    if (result.isRight()) throw new Error('esperava recusa')
    expect(result.value.code).toBe('CONTENT_IN_USE')
    expect(result.value.details).toEqual({
      usedBy: [
        {
          kind: 'blacksmithEnchantment',
          collectionId: 'fixture',
          cardId: 'fixture.whispering-grove',
          name: 'Brilho',
          enchantmentId: 'plain-glow',
        },
      ],
    })
  })

  it('REQ-262: DELETE sem uso → remove', async () => {
    store.cards = []

    const result = await new DeleteAbilityUseCase(store).execute({
      abilityId: R,
    })

    expect(result.isRight()).toBe(true)
    expect(store.abilities.map(({ ability }) => ability.id)).toEqual([
      H,
      'fixture.unused',
    ])
  })
})

describe('REQ-262: edição viva', () => {
  let sut: ReplaceAbilityUseCase
  const put = (
    abilityId: string,
    override: Parameters<typeof makeLibraryAbility>[0]
  ) =>
    sut.execute({
      abilityId,
      body: makeLibraryAbility({ id: abilityId, ...override }),
    })

  beforeEach(() => {
    seed()
    sut = new ReplaceAbilityUseCase(
      store,
      new FakeAbilityInputParser(),
      fixedClock('2026-12-19T11:00:00.000Z')
    )
  })

  it('REQ-262: mudar power de habilidade em uso → 200 e usedBy preenchido', async () => {
    const result = await put(H, { power: 9, holder: 'both' })

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.editorAbility.ability.power).toBe(9)
    expect(result.value.editorAbility.usedBy).toHaveLength(4)
    expect(store.abilities[0].ability.power).toBe(9)
  })

  it('REQ-262: PUT que tira o equipamento da restrição → CONTENT_INVALID em equipmentRestriction com usedBy, nada muda', async () => {
    const before = structuredClone(store.abilities)

    const result = await put(R, {
      name: 'Só Espada',
      equipmentRestriction: {
        slots: ['torso'],
        tags: [],
        classes: [],
        specializations: [],
        rarities: [],
      },
    })

    if (result.isRight()) throw new Error('esperava recusa')
    expect(result.value).toBeInstanceOf(ContentInvalidError)
    const error = result.value as ContentInvalidError
    expect(error.details.fields).toEqual([
      { path: 'equipmentRestriction', reason: 'abilityInUse' },
    ])
    expect(error.details.usedBy).toEqual([
      {
        kind: 'card',
        collectionId: 'fixture',
        cardId: 'fixture.blade-of-dusk',
        name: 'Lâmina do Crepúsculo',
      },
    ])
    expect(store.abilities).toEqual(before)
  })

  it('REQ-262: PUT para holder enemy com equipamento usando → CONTENT_INVALID em holder', async () => {
    const result = await put(H, { holder: 'enemy' })

    if (result.isRight()) throw new Error('esperava recusa')
    const error = result.value as ContentInvalidError
    expect(error.details.fields).toEqual([
      { path: 'holder', reason: 'abilityInUse' },
    ])
    // equipamento, montaria e ferreiro recusam; o evento de combate aceita enemy
    expect(error.details.usedBy?.map(({ cardId }) => cardId)).toEqual([
      'fixture.blade-of-dusk',
      'fixture.war-pony',
      'fixture.whispering-grove',
    ])
  })

  it('REQ-262: PUT para holder player com inimigo usando → CONTENT_INVALID em holder, só o inimigo em usedBy', async () => {
    store.cards = []
    addCard(makeCombatEventCard({ enemies: [makeEnemy({ abilityIds: [H] })] }))
    const result = await put(H, { holder: 'player' })

    if (result.isRight()) throw new Error('esperava recusa')
    const error = result.value as ContentInvalidError
    expect(error.details.fields).toEqual([
      { path: 'holder', reason: 'abilityInUse' },
    ])
    expect(error.details.usedBy?.map(({ cardId }) => cardId)).toEqual([
      'fixture.howling-wolves',
    ])
  })

  it('REQ-262: Amplificar numa habilidade `both` usada por inimigo → CONTENT_INVALID em amplify, só o inimigo em usedBy', async () => {
    const result = await put(H, {
      holder: 'both',
      amplify: {
        maxUnits: 2,
        unitCost: [{ kind: 'payGold', amount: 1 }],
        powerPerUnit: 1,
        effectsPerUnit: [],
        text: 'Mais fogo.',
      },
    })

    if (result.isRight()) throw new Error('esperava recusa')
    const error = result.value as ContentInvalidError
    expect(error.details.fields).toEqual([
      { path: 'amplify', reason: 'abilityInUse' },
    ])
    expect(error.details.usedBy?.map(({ cardId }) => cardId)).toEqual([
      'fixture.howling-wolves',
    ])
  })

  it('REQ-262: renomear rascunho que cartas usam → CONTENT_INVALID em id, nada muda', async () => {
    const result = await put('fixture.unused', { id: 'fixture.renamed' })

    if (result.isRight()) throw new Error('esperava recusa')
    const error = result.value as ContentInvalidError
    expect(error.details.fields).toEqual([
      { path: 'id', reason: 'abilityInUse' },
    ])
    expect(error.details.usedBy?.map(({ cardId }) => cardId)).toEqual([
      'fixture.whispering-grove',
    ])
    expect(store.abilities.map(({ ability }) => ability.id)).toContain(
      'fixture.unused'
    )
  })
})
