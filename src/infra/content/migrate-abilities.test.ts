import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  ABILITY_MIGRATION_REPORT_FILE,
  ABILITY_RENAMES_FILE,
} from './abilities-file'
import { migrateAbilities } from './migrate-abilities'

const NOW = '2026-12-19T12:00:00.000Z'

function ability(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    name: `Habilidade ${id}`,
    text: 'Texto.',
    form: 'targeted',
    element: null,
    cost: [],
    power: 3,
    effects: [],
    cooldown: 0,
    timing: 'combat',
    classRestriction: [],
    usesPerTurn: 1,
    target: 'opponent',
    duration: null,
    channel: null,
    ...overrides,
  }
}

let root: string

async function write(path: string, value: unknown) {
  await mkdir(join(root, path, '..'), { recursive: true })
  await writeFile(join(root, path), JSON.stringify(value), 'utf8')
}

/** JSON de teste: os campos lidos aqui são conferidos pelas asserções. */
type Json = {
  [key: string]: Json
} & Json[] & {
    abilityIds: string[]
    ability: { id: string; holder: string }
    status: string
    id: string
    kind: string
    abilityId: string
  }

async function read(path: string): Promise<Json> {
  return JSON.parse(await readFile(join(root, path), 'utf8'))
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'migrate-abilities-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('migrateAbilities', () => {
  it('REQ-266: une as iguais numa só habilidade da lista e troca por abilityIds', async () => {
    await write('col-a/equipment.json', [
      { id: 'col-a.sword', name: 'Espada', abilities: [ability('corte')] },
      { id: 'col-a.axe', name: 'Machado', abilities: [ability('corte')] },
    ])

    const report = await migrateAbilities(root, NOW)

    const list = await read('abilities.json')
    expect(list).toHaveLength(1)
    expect(list[0].ability.id).toBe('corte')
    expect(list[0].updatedAt).toBe(NOW)
    const cards = await read('col-a/equipment.json')
    expect(cards.map((c: Json) => c.abilityIds)).toEqual([['corte'], ['corte']])
    expect(cards[0]).not.toHaveProperty('abilities')
    expect(report.renamed).toEqual([])
  })

  it('REQ-266: mesmo id com conteúdo diferente ganha sufixo -2, -3 e vai ao relatório com a carta', async () => {
    await write('col-a/equipment.json', [
      { id: 'col-a.a', abilities: [ability('corte', { power: 3 })] },
      { id: 'col-a.b', abilities: [ability('corte', { power: 5 })] },
      { id: 'col-a.c', abilities: [ability('corte', { power: 7 })] },
      { id: 'col-a.d', abilities: [ability('corte', { power: 5 })] },
    ])

    const report = await migrateAbilities(root, NOW)

    const cards = await read('col-a/equipment.json')
    expect(cards.map((c: Json) => c.abilityIds)).toEqual([
      ['corte'],
      ['corte-2'],
      ['corte-3'],
      ['corte-2'],
    ])
    expect(report.renamed).toEqual([
      {
        collectionId: 'col-a',
        cardId: 'col-a.b',
        oldId: 'corte',
        newId: 'corte-2',
      },
      {
        collectionId: 'col-a',
        cardId: 'col-a.c',
        oldId: 'corte',
        newId: 'corte-3',
      },
      {
        collectionId: 'col-a',
        cardId: 'col-a.d',
        oldId: 'corte',
        newId: 'corte-2',
      },
    ])
    expect(await read(ABILITY_RENAMES_FILE)).toEqual([
      { cardId: 'col-a.b', oldId: 'corte', newId: 'corte-2' },
      { cardId: 'col-a.c', oldId: 'corte', newId: 'corte-3' },
      { cardId: 'col-a.d', oldId: 'corte', newId: 'corte-2' },
    ])
  })

  it('REQ-266: holder player só em equipamento e montaria, enemy só em inimigo, both nos dois', async () => {
    await write('col-a/equipment.json', [
      {
        id: 'col-a.sword',
        abilities: [ability('so-jogador'), ability('ambos')],
      },
    ])
    await write('col-a/mount.json', [
      { id: 'col-a.horse', abilities: [ability('da-montaria')] },
    ])
    await write('col-a/combatEvent.json', [
      {
        id: 'col-a.fight',
        enemies: [
          {
            name: 'Lobo',
            abilities: [ability('so-inimigo'), ability('ambos')],
          },
        ],
      },
    ])

    await migrateAbilities(root, NOW)

    const holders = Object.fromEntries(
      (await read('abilities.json')).map((e: Json) => [
        e.ability.id,
        e.ability.holder,
      ])
    )
    expect(holders).toEqual({
      'so-jogador': 'player',
      'da-montaria': 'player',
      'so-inimigo': 'enemy',
      ambos: 'both',
    })
  })

  it('REQ-266: status published se alguma carta publicada a usa; senão draft', async () => {
    await write('col-a/equipment.json', [
      { id: 'col-a.pub', abilities: [ability('a'), ability('b')] },
      {
        id: 'col-a.rasc',
        status: 'draft',
        abilities: [ability('b'), ability('c')],
      },
    ])

    await migrateAbilities(root, NOW)

    const status = Object.fromEntries(
      (await read('abilities.json')).map((e: Json) => [e.ability.id, e.status])
    )
    expect(status).toEqual({ a: 'published', b: 'published', c: 'draft' })
  })

  it('REQ-266: inimigos de missão e chefe final também migram, e preferredAbilityIds acompanha o sufixo', async () => {
    await write('col-a/equipment.json', [
      { id: 'col-a.a', abilities: [ability('golpe', { power: 1 })] },
    ])
    await write('col-a/zoneQuest.json', [
      {
        id: 'col-a.quest',
        stages: [
          { type: 'interaction' },
          {
            type: 'combatEvent',
            combat: {
              enemies: [
                {
                  name: 'Capanga',
                  abilities: [ability('golpe', { power: 9 })],
                  combatRules: { preferredAbilityIds: ['golpe'] },
                },
              ],
            },
          },
        ],
      },
    ])
    await write('col-a/dimension.json', [
      {
        id: 'col-a.dim',
        completion: {
          finalBoss: {
            enemies: [{ name: 'Rei', abilities: [ability('trono')] }],
          },
        },
      },
    ])

    await migrateAbilities(root, NOW)

    const quest = await read('col-a/zoneQuest.json')
    const enemy = quest[0].stages[1].combat.enemies[0]
    expect(enemy.abilityIds).toEqual(['golpe-2'])
    expect(enemy.combatRules.preferredAbilityIds).toEqual(['golpe-2'])
    expect(enemy).not.toHaveProperty('abilities')
    const dim = await read('col-a/dimension.json')
    expect(dim[0].completion.finalBoss.enemies[0].abilityIds).toEqual(['trono'])
  })

  it('REQ-266: encantamento effect só com habilidades vira um ability por habilidade; o primeiro mantém o id', async () => {
    await write('col-a/zone.json', [
      {
        id: 'col-a.forja',
        blacksmith: {
          enchantments: [
            {
              id: 'lamina',
              name: 'Lâmina',
              kind: 'effect',
              effects: [],
              abilities: [ability('x'), ability('y')],
              materials: [{ cardId: 'col-a.ferro', quantity: 1 }],
            },
          ],
        },
      },
    ])

    const report = await migrateAbilities(root, NOW)

    const { enchantments } = (await read('col-a/zone.json'))[0].blacksmith
    expect(enchantments).toEqual([
      {
        id: 'lamina',
        name: 'Lâmina',
        kind: 'ability',
        abilityId: 'x',
        materials: [{ cardId: 'col-a.ferro', quantity: 1 }],
      },
      {
        id: 'lamina-2',
        name: 'Habilidade y',
        kind: 'ability',
        abilityId: 'y',
        materials: [{ cardId: 'col-a.ferro', quantity: 1 }],
      },
    ])
    expect(report.splitEnchantments).toEqual([
      {
        collectionId: 'col-a',
        cardId: 'col-a.forja',
        enchantmentId: 'lamina',
        kept: 'none',
        abilityEnchantmentIds: ['lamina', 'lamina-2'],
      },
    ])
  })

  it('REQ-266: encantamento effect com efeitos e habilidades fica com os efeitos e cada habilidade vira ability novo', async () => {
    const effect = { id: 'e1', activation: [], text: 'Efeito' }
    await write('col-a/zone.json', [
      {
        id: 'col-a.forja',
        blacksmith: {
          enchantments: [
            {
              id: 'mista',
              name: 'Mista',
              kind: 'effect',
              effects: [effect],
              abilities: [ability('x')],
              materials: [],
            },
            {
              id: 'mista-2',
              name: 'Outra',
              kind: 'effect',
              effects: [effect],
              abilities: [],
              materials: [],
            },
          ],
        },
      },
    ])

    await migrateAbilities(root, NOW)

    const { enchantments } = (await read('col-a/zone.json'))[0].blacksmith
    expect(
      enchantments.map((e: Json) => [
        e.id,
        e.kind,
        e.abilityId,
        'abilities' in e,
      ])
    ).toEqual([
      ['mista', 'effect', undefined, false],
      ['mista-3', 'ability', 'x', false],
      ['mista-2', 'effect', undefined, false],
    ])
  })

  it('REQ-266: habilidade legada (só name e text) não é convertida: fica na carta e vai ao relatório', async () => {
    await write('col-a/equipment.json', [
      {
        id: 'col-a.a',
        abilities: [{ name: 'Antiga', text: 'Texto.' }, ability('nova')],
      },
    ])

    const report = await migrateAbilities(root, NOW)

    const [card] = await read('col-a/equipment.json')
    expect(card.abilityIds).toEqual(['nova'])
    expect(card.abilities).toEqual([{ name: 'Antiga', text: 'Texto.' }])
    expect(report.notConverted).toEqual([
      {
        collectionId: 'col-a',
        cardId: 'col-a.a',
        index: 0,
        name: 'Antiga',
        reason: 'legacy',
      },
    ])
  })

  it('REQ-266: equipamento sem habilidades ganha abilityIds vazio', async () => {
    await write('col-a/equipment.json', [
      { id: 'col-a.a', abilities: [] },
      { id: 'col-a.b', abilities: [ability('x')] },
    ])

    await migrateAbilities(root, NOW)

    const cards = await read('col-a/equipment.json')
    expect(cards[0]).toEqual({ id: 'col-a.a', abilityIds: [] })
  })

  it('REQ-266: rodar de novo não muda nada (idempotente)', async () => {
    await write('col-a/equipment.json', [
      { id: 'col-a.a', abilities: [ability('a')] },
      { id: 'col-a.b', abilities: [ability('a', { power: 9 })] },
    ])
    await migrateAbilities(root, NOW)
    const before = await Promise.all(
      [
        'abilities.json',
        'col-a/equipment.json',
        ABILITY_RENAMES_FILE,
        ABILITY_MIGRATION_REPORT_FILE,
      ].map((file) => readFile(join(root, file), 'utf8'))
    )

    const report = await migrateAbilities(root, '2027-01-01T00:00:00.000Z')

    const after = await Promise.all(
      [
        'abilities.json',
        'col-a/equipment.json',
        ABILITY_RENAMES_FILE,
        ABILITY_MIGRATION_REPORT_FILE,
      ].map((file) => readFile(join(root, file), 'utf8'))
    )
    expect(after).toEqual(before)
    expect(report.changedFiles).toEqual([])
  })
})
