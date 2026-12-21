import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type {
  TCard,
  TClassDefinition,
  TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  makeAttributeCard,
  makeClassDefinition,
  makeCombatEventCard,
  makeEquipmentCard,
  makeItemCard,
  makeRandomEventCard,
  makeUrbanZoneCard,
  makeZoneCard,
} from '../../../test/factories/make-card'

import { formatContentReport, loadContent } from './load-content'

const idsOf = (abilities: readonly { id?: string }[]): string[] =>
  abilities.flatMap(({ id }) => (id === undefined ? [] : [id]))

/** A carta como o carregador a devolve: com `abilityIds` ao lado das habilidades resolvidas (FEAT-43). */
function loaded<T extends TCard>(card: T): T {
  if (card.type === 'equipment' || card.type === 'mount') {
    return { ...card, abilityIds: idsOf(card.abilities) }
  }
  if (card.type === 'combatEvent') {
    return {
      ...card,
      enemies: card.enemies.map((enemy) => ({
        ...enemy,
        abilityIds: idsOf(enemy.abilities),
      })),
    }
  }
  return card
}

/** Carta no formato do arquivo: sem `type`, `collectionId` (D-21) e habilidades (só `abilityIds`, FEAT-43). */
function fileCard(card: TCard): Record<string, unknown> {
  const withIds: Record<string, unknown> = { ...loaded(card) }
  delete withIds.type
  delete withIds.collectionId
  if (card.type === 'equipment' || card.type === 'mount') {
    delete withIds.abilities
  }
  if (card.type === 'combatEvent') {
    withIds.enemies = (withIds.enemies as Record<string, unknown>[]).map(
      (enemy) => {
        const { abilities, ...rest } = enemy
        void abilities
        return rest
      }
    )
  }
  return withIds
}

/** REQ-240: a zona como era gravada antes do campo. */
function withoutArrowSides(card: object): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...card }
  delete copy.arrowSides
  return copy
}

let root: string

async function write(path: string, content: unknown): Promise<void> {
  const full = join(root, path)
  await mkdir(join(full, '..'), { recursive: true })
  await writeFile(
    full,
    typeof content === 'string' ? content : JSON.stringify(content)
  )
}

async function writeValidCollection(id = 'fixture'): Promise<void> {
  await write(`${id}/collection.json`, { name: 'Coleção de Teste' })
  await write(`${id}/zone.json`, [fileCard(makeZoneCard())])
  await write(`${id}/attribute.json`, [fileCard(makeAttributeCard())])
  await write(`${id}/equipment.json`, [fileCard(makeEquipmentCard())])
  await write(`${id}/item.json`, [fileCard(makeItemCard())])
  await write(`${id}/randomEvent.json`, [fileCard(makeRandomEventCard())])
  await write(`${id}/combatEvent.json`, [fileCard(makeCombatEventCard())])
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'content-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

/** Caminho como aparece no relatório (barras normais). */
function rel(path: string): string {
  return join(root, path).replaceAll('\\', '/')
}

describe('loadContent', () => {
  it.each(['draft', 'published'] as const)(
    'T-192 / D-48: carrega duração legada somente no rascunho (%s)',
    async (status) => {
      await writeValidCollection()
      const card = makeCombatEventCard({
        goodOutcome: {
          text: 'Vitória.',
          steps: [
            {
              type: 'effect',
              effect: {
                text: 'Ataque aumentado.',
                activation: [
                  {
                    kind: 'modifierFlat',
                    changes: [{ modifier: 'attack', amount: 1 }],
                  },
                ],
                duration: { kind: 'untilEventEnd' },
                mark: 'buff',
              },
            },
          ],
        },
      })
      await write('fixture/combatEvent.json', [{ ...fileCard(card), status }])

      const result = await loadContent(root)

      if (status === 'draft') {
        expect(result).toMatchObject({
          ok: true,
          content: {
            cards: expect.arrayContaining([{ card: loaded(card), status }]),
          },
        })
      } else {
        expect(result).toMatchObject({
          ok: false,
          problems: [
            { cardId: card.id, field: 'goodOutcome.steps.0.effect.duration' },
          ],
        })
      }
    }
  )

  it('REQ-10: carrega coleções e cartas, derivando type e collectionId do caminho', async () => {
    await writeValidCollection()

    const result = await loadContent(root)

    expect(result).toEqual({
      ok: true,
      content: {
        abilities: [],
        collections: [
          { id: 'fixture', name: 'Coleção de Teste', description: '' },
        ],
        cards: [
          { ...makeZoneCard(), questDeck: [] },
          makeAttributeCard(),
          loaded(makeEquipmentCard({ specializationRestriction: [] })),
          makeItemCard({ completionItem: false }),
          makeRandomEventCard(),
          loaded(makeCombatEventCard()),
        ].map((card) => ({ status: 'published', card })),
        classes: [],
      },
    })
  })

  it('REQ-230: coverAssetId do collection.json entra na coleção; ausente fica fora', async () => {
    const cover = 'a'.repeat(64) + '.png'
    await write('fixture/collection.json', {
      name: 'Coleção de Teste',
      coverAssetId: cover,
    })
    await write('other/collection.json', { name: 'Outra' })

    const result = await loadContent(root)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.content.collections).toEqual([
      {
        id: 'fixture',
        name: 'Coleção de Teste',
        description: '',
        coverAssetId: cover,
      },
      { id: 'other', name: 'Outra', description: '' },
    ])
  })

  it('REQ-41/D-47: status e description dos arquivos (ausentes = published e "")', async () => {
    await write('fixture/collection.json', {
      name: 'Coleção de Teste',
      description: 'Descrição.',
    })
    await write('fixture/attribute.json', [
      { ...fileCard(makeAttributeCard()), status: 'draft' },
    ])
    await write('fixture/item.json', [
      { ...fileCard(makeItemCard()), status: 'published' },
    ])

    const result = await loadContent(root)

    expect(result).toEqual({
      ok: true,
      content: {
        abilities: [],
        collections: [
          {
            id: 'fixture',
            name: 'Coleção de Teste',
            description: 'Descrição.',
          },
        ],
        cards: [
          { status: 'draft', card: makeAttributeCard() },
          {
            status: 'published',
            card: makeItemCard({ completionItem: false }),
          },
        ],
        classes: [],
      },
    })
  })

  it('D-48: rascunhos também passam pelo schema e pela integridade no boot', async () => {
    await write('fixture/collection.json', { name: 'Coleção de Teste' })
    await write('fixture/attribute.json', [
      {
        ...fileCard(makeAttributeCard({ attributes: ['strength', 'luck'] })),
        status: 'draft',
      },
      {
        ...fileCard(
          makeAttributeCard({ id: 'fixture.luck-basic', attributes: ['luck'] })
        ),
        status: 'rascunho',
      },
    ])

    const result = await loadContent(root)

    expect(!result.ok && result.problems.map((p) => p.field)).toEqual([
      'status',
      'attributes',
    ])
    expect(!result.ok && result.problems[1]?.message).toBe(
      'Carta básica tem exatamente 1 atributo.'
    )
  })

  it('REQ-10: arquivo de tipo ausente = nenhuma carta daquele tipo', async () => {
    await write('fixture/collection.json', { name: 'Coleção de Teste' })
    await write('fixture/item.json', [fileCard(makeItemCard())])

    const result = await loadContent(root)

    expect(result.ok && result.content.cards).toEqual([
      { status: 'published', card: makeItemCard({ completionItem: false }) },
    ])
  })

  it('REQ-10: aceita a pasta de uma coleção ou um arquivo dela (validate:content)', async () => {
    await writeValidCollection()
    await writeValidCollection('other')

    for (const path of [
      join(root, 'fixture'),
      join(root, 'fixture/item.json'),
    ]) {
      const result = await loadContent(path)
      expect(result.ok && result.content.collections).toEqual([
        { id: 'fixture', name: 'Coleção de Teste', description: '' },
      ])
    }
  })

  it('REQ-10/REQ-100: a fixture de teste carrega com as 31 cartas e as 2 classes do contrato', async () => {
    await cp('test/fixtures/content/fixture', join(root, 'fixture'), {
      recursive: true,
    })
    // Os equipamentos da fixture citam a lista global (FEAT-43).
    await cp(
      'test/fixtures/content/abilities.json',
      join(root, 'abilities.json')
    )
    const result = await loadContent(root)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.content.collections).toEqual([
      { id: 'fixture', name: 'Coleção de Teste', description: '' },
    ])
    expect(
      result.content.cards.find(
        ({ card }) => card.id === 'fixture.wounded-traveler'
      )?.card
    ).toMatchObject({
      escapeThreshold: null,
      requirements: [{ id: 'offer-potion', kind: 'offerResources' }],
    })
    expect(
      result.content.cards.find(
        ({ card }) => card.id === 'fixture.test-dimension'
      )?.card
    ).toMatchObject({
      eventDecks: [
        {
          zoneType: 'urban',
          cards: [
            { cardId: 'fixture.wounded-traveler', copies: 1 },
            { cardId: 'fixture.howling-wolves', copies: 1 },
          ],
        },
      ],
    })
    expect(result.content.cards.every((e) => e.status === 'published')).toBe(
      true
    )
    expect(
      result.content.cards.map(({ card: { id, type } }) => [id, type]).sort()
    ).toEqual([
      ['fixture.arcane-wand', 'equipment'],
      ['fixture.arrows', 'item'],
      ['fixture.blade-of-dusk', 'equipment'],
      ['fixture.booster', 'item'],
      ['fixture.dexterity-basic', 'attribute'],
      ['fixture.ember-shard', 'item'],
      ['fixture.endurance-basic', 'attribute'],
      ['fixture.fishing-rod', 'item'],
      ['fixture.focus-amulet', 'equipment'],
      ['fixture.gray-harbor', 'zone'],
      ['fixture.guardian-armor', 'equipment'],
      ['fixture.healing-potion', 'item'],
      ['fixture.howling-wolves', 'combatEvent'],
      ['fixture.iron-helm', 'equipment'],
      ['fixture.iron-ore', 'item'],
      ['fixture.lucky-coin', 'item'],
      ['fixture.oak-shield', 'equipment'],
      ['fixture.old-mine', 'zone'],
      ['fixture.pickaxe', 'item'],
      ['fixture.plow-horse', 'mount'],
      ['fixture.rune-axe', 'equipment'],
      ['fixture.short-sword', 'equipment'],
      ['fixture.silver-fish', 'item'],
      ['fixture.stone-bend', 'zone'],
      ['fixture.strength-basic', 'attribute'],
      ['fixture.strength-tonic', 'item'],
      ['fixture.sword-blueprint', 'item'],
      ['fixture.test-dimension', 'dimension'],
      ['fixture.war-pony', 'mount'],
      ['fixture.whispering-grove', 'zone'],
      ['fixture.wounded-traveler', 'randomEvent'],
    ])
    expect(
      result.content.classes.map((e) => [
        e.status,
        e.classDefinition.playerClass,
      ])
    ).toEqual([
      ['published', 'rogue'],
      ['published', 'warrior'],
    ])
    expect(
      result.content.cards.find(
        ({ card }) => card.id === 'fixture.strength-basic'
      )?.card
    ).toEqual({
      type: 'attribute',
      id: 'fixture.strength-basic',
      collectionId: 'fixture',
      name: 'Força',
      flavorText: null,
      rarity: 'common',
      attributeKind: 'basic',
      attributes: ['strength'],
      effects: [],
      priceMultiplier: 1,
    })
  })

  it('REQ-10: o conteúdo publicado (content/) é válido', async () => {
    const result = await loadContent('content')

    expect(result.ok ? [] : result.problems).toEqual([])
  })

  describe('REQ-11: conteúdo inválido gera um problema por item', () => {
    it('JSON malformado', async () => {
      await write('fixture/collection.json', { name: 'Coleção de Teste' })
      await write('fixture/item.json', '[{ "id": ')

      const result = await loadContent(root)

      expect(result).toEqual({
        ok: false,
        problems: [
          {
            file: rel('fixture/item.json'),
            cardId: null,
            field: null,
            message: expect.stringMatching(/^JSON inválido/),
          },
        ],
      })
    })

    it('arquivo de tipo que não é array', async () => {
      await write('fixture/collection.json', { name: 'Coleção de Teste' })
      await write('fixture/item.json', fileCard(makeItemCard()))

      const result = await loadContent(root)

      expect(!result.ok && result.problems).toEqual([
        {
          file: rel('fixture/item.json'),
          cardId: null,
          field: null,
          message: 'O arquivo deve ser uma lista de cartas.',
        },
      ])
    })

    it('valor fora do enum, campo faltando e campo desconhecido (schema)', async () => {
      const withoutTags = fileCard(makeItemCard())
      delete withoutTags.tags
      await write('fixture/collection.json', { name: 'Coleção de Teste' })
      await write('fixture/item.json', [
        { ...withoutTags, itemCategory: 'weapon', color: 'red' },
      ])

      const result = await loadContent(root)

      expect(!result.ok && result.problems).toEqual([
        expect.objectContaining({
          file: rel('fixture/item.json'),
          cardId: 'fixture.healing-potion',
          field: 'itemCategory',
        }),
        expect.objectContaining({ field: 'tags' }),
        expect.objectContaining({ field: null }),
      ])
      if (!result.ok) {
        expect(result.problems[2]?.message).toMatch(/color/)
      }
    })

    it('caminho de campo aninhado e carta sem id (usa o índice)', async () => {
      const wolves = makeCombatEventCard()
      const [enemy] = fileCard(wolves).enemies as Record<string, unknown>[]
      await write('fixture/collection.json', { name: 'Coleção de Teste' })
      await write('fixture/combatEvent.json', [
        {
          ...fileCard(wolves),
          enemies: [{ ...enemy, element: 'lava' }],
        },
        { title: 'Sem id' },
      ])

      const result = await loadContent(root)

      expect(!result.ok && result.problems[0]).toEqual(
        expect.objectContaining({
          cardId: 'fixture.howling-wolves',
          field: 'enemies[0].element',
        })
      )
      expect(!result.ok && result.problems[1]).toEqual(
        expect.objectContaining({ cardId: null, field: '[1].id' })
      )
    })

    it('regra de integridade (REQ-15) com arquivo, carta, campo e motivo em pt-BR', async () => {
      await write('fixture/collection.json', { name: 'Coleção de Teste' })
      // sem arrowSides: lido com os lados legados (REQ-240), 3 lados
      const urban = withoutArrowSides(
        fileCard(makeUrbanZoneCard({ connectionArrows: 3 }))
      )
      await write('fixture/zone.json', [urban])

      const result = await loadContent(root)

      expect(!result.ok && result.problems).toEqual([
        {
          file: rel('fixture/zone.json'),
          cardId: makeUrbanZoneCard().id,
          field: 'connectionArrows',
          message: 'Zona urbana precisa de exatamente 4 setas de conexão.',
        },
        {
          file: rel('fixture/zone.json'),
          cardId: makeUrbanZoneCard().id,
          field: 'arrowSides',
          message: 'Zona Urbana tem setas nos quatro lados.',
        },
      ])
    })

    it('REQ-240: zona sem arrowSides é lida com os lados legados; REQ-239: lados gravados voltam iguais', async () => {
      await write('fixture/collection.json', { name: 'Coleção de Teste' })
      const legacy = (
        id: string,
        connectionArrows: number,
        arrowLayout: string | null
      ) => {
        return withoutArrowSides(
          fileCard(
            makeZoneCard({
              id,
              title: id,
              connectionArrows,
              arrowLayout: arrowLayout as TZoneCard['arrowLayout'],
            })
          )
        )
      }
      await write('fixture/zone.json', [
        legacy('fixture.a', 1, null),
        legacy('fixture.b', 2, 'straight'),
        legacy('fixture.c', 2, 'corner'),
        legacy('fixture.d', 3, null),
        fileCard(
          makeZoneCard({
            id: 'fixture.e',
            title: 'fixture.e',
            arrowSides: ['east', 'west'],
          })
        ),
      ])

      const result = await loadContent(root)

      expect(result.ok ? [] : result.problems).toEqual([])
      const sides = result.ok
        ? Object.fromEntries(
            result.content.cards
              .map(({ card }) => card)
              .filter((card) => card.type === 'zone')
              .map((card) => [card.id, card.arrowSides])
          )
        : {}
      expect(sides).toEqual({
        'fixture.a': ['north'],
        'fixture.b': ['north', 'south'],
        'fixture.c': ['north', 'east'],
        'fixture.d': ['north', 'east', 'west'],
        'fixture.e': ['east', 'west'],
      })
    })

    it('pasta de coleção fora de kebab-case (D-22)', async () => {
      await write('Bad.Col/collection.json', { name: 'Ruim' })

      const result = await loadContent(root)

      expect(!result.ok && result.problems).toEqual([
        {
          file: rel('Bad.Col/collection.json'),
          cardId: null,
          field: 'id',
          message:
            'Formato de id inválido (coleção em kebab-case sem ponto; carta em <coleção>.<slug-kebab>).',
        },
      ])
    })

    it('id de carta repetido em arquivos diferentes aponta os dois', async () => {
      await writeValidCollection()
      await write('fixture/randomEvent.json', [
        { ...fileCard(makeRandomEventCard()), id: makeItemCard().id },
      ])

      const result = await loadContent(root)

      expect(!result.ok && result.problems).toEqual([
        {
          file: `${rel('fixture/item.json')}, ${rel('fixture/randomEvent.json')}`,
          cardId: makeItemCard().id,
          field: 'id',
          message: 'Id repetido.',
        },
      ])
    })

    it('collection.json ausente, arquivo desconhecido e arquivo solto na raiz', async () => {
      await write('fixture/item.json', [fileCard(makeItemCard())])
      await write('fixture/monster.json', [])
      await write('notes.txt', 'oi')

      const result = await loadContent(root)

      // Ordem: raiz, depois cada coleção (arquivos desconhecidos, collection.json, tipos).
      expect(!result.ok && result.problems).toEqual([
        {
          file: rel('notes.txt'),
          cardId: null,
          field: null,
          message: 'Arquivo desconhecido (a raiz só tem pastas de coleção).',
        },
        {
          file: rel('fixture/monster.json'),
          cardId: null,
          field: null,
          message:
            'Arquivo desconhecido (esperados collection.json, class.json e zone, attribute, equipment, item, randomEvent, combatEvent, zoneQuest, dimension, mount .json).',
        },
        {
          file: rel('fixture/collection.json'),
          cardId: null,
          field: null,
          message: 'Arquivo obrigatório ausente.',
        },
      ])
    })

    it('caminho inexistente', async () => {
      const result = await loadContent(join(root, 'nope'))

      expect(!result.ok && result.problems).toEqual([
        {
          file: rel('nope'),
          cardId: null,
          field: null,
          message: 'Caminho não encontrado.',
        },
      ])
    })
  })
})

/** Classe no formato do arquivo: sem `collectionId` (D-40). */
function fileClass(
  override: Partial<TClassDefinition> = {}
): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...makeClassDefinition(override) }
  delete rest.collectionId
  return rest
}

async function writeClassCollection(classes: unknown): Promise<void> {
  await writeValidCollection()
  await write('fixture/attribute.json', [
    fileCard(makeAttributeCard()),
    fileCard(
      makeAttributeCard({
        id: 'fixture.dexterity-basic',
        name: 'Destreza',
        attributes: ['dexterity'],
      })
    ),
  ])
  await write('fixture/class.json', classes)
}

describe('loadContent — classes (class.json)', () => {
  it('REQ-10/D-40: lê as classes com collectionId do caminho e status (ausente = published)', async () => {
    await writeClassCollection([
      fileClass(),
      {
        ...fileClass({
          playerClass: 'rogue',
          name: 'Ladino',
          essentialAttributes: ['dexterity'],
          starterDeck: [{ cardId: 'fixture.dexterity-basic', copies: 60 }],
        }),
        status: 'draft',
      },
    ])

    const result = await loadContent(root)

    expect(result.ok && result.content.classes).toEqual([
      {
        status: 'published',
        classDefinition: makeClassDefinition({
          specializations: [],
          strengths: [],
          weaknesses: [],
        }),
      },
      {
        status: 'draft',
        classDefinition: makeClassDefinition({
          specializations: [],
          strengths: [],
          weaknesses: [],
          playerClass: 'rogue',
          name: 'Ladino',
          essentialAttributes: ['dexterity'],
          starterDeck: [{ cardId: 'fixture.dexterity-basic', copies: 60 }],
        }),
      },
    ])
  })

  it('REQ-11: class.json fora do schema aponta o arquivo, a classe e o campo', async () => {
    await writeClassCollection([
      { ...fileClass(), collectionId: 'fixture' },
      { name: 'Sem identificador' },
    ])

    const result = await loadContent(root)

    expect(!result.ok && result.problems).toEqual([
      {
        file: rel('fixture/class.json'),
        cardId: null,
        playerClass: 'warrior',
        field: null,
        message: expect.stringContaining('collectionId'),
      },
      ...[
        'playerClass',
        'essentialAttributes',
        'baseModifiers',
        'starterDeck',
      ].map((field) => ({
        file: rel('fixture/class.json'),
        cardId: null,
        field: `[1].${field}`,
        message: expect.any(String),
      })),
    ])
  })

  it('REQ-11/REQ-26: problema de integridade de classe aponta class.json e a classe', async () => {
    await writeClassCollection([
      fileClass({
        starterDeck: [{ cardId: 'fixture.strength-basic', copies: 59 }],
      }),
    ])

    const result = await loadContent(root)

    expect(!result.ok && result.problems).toEqual([
      {
        file: rel('fixture/class.json'),
        cardId: null,
        playerClass: 'warrior',
        field: 'starterDeck',
        message:
          'O deck pré-pronto precisa ter o tamanho mínimo do deck (padrão).',
      },
    ])
  })

  it('REQ-11: class.json que não é lista', async () => {
    await writeClassCollection(fileClass())

    const result = await loadContent(root)

    expect(!result.ok && result.problems).toEqual([
      {
        file: rel('fixture/class.json'),
        cardId: null,
        field: null,
        message: 'O arquivo deve ser uma lista de classes.',
      },
    ])
  })
})

describe('formatContentReport', () => {
  it('REQ-11: uma linha por problema com arquivo, carta, campo e motivo', () => {
    expect(
      formatContentReport([
        {
          file: 'content/base/zone.json',
          cardId: 'base.city',
          field: 'connectionArrows',
          message: 'Zona urbana precisa de exatamente 4 setas de conexão.',
        },
        {
          file: 'content/base/collection.json',
          cardId: null,
          field: null,
          message: 'Arquivo obrigatório ausente.',
        },
      ])
    ).toBe(
      [
        'Conteúdo inválido (2 problemas):',
        '- content/base/zone.json | carta base.city | campo connectionArrows: Zona urbana precisa de exatamente 4 setas de conexão.',
        '- content/base/collection.json: Arquivo obrigatório ausente.',
      ].join('\n')
    )
  })

  it('REQ-11/D-56: problema de classe mostra a classe', () => {
    expect(
      formatContentReport([
        {
          file: 'content/base/class.json',
          cardId: null,
          playerClass: 'warrior',
          field: 'starterDeck',
          message: 'Valor fora da faixa permitida.',
        },
      ])
    ).toBe(
      [
        'Conteúdo inválido (1 problema):',
        '- content/base/class.json | classe warrior | campo starterDeck: Valor fora da faixa permitida.',
      ].join('\n')
    )
  })
})
