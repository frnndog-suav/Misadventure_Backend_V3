import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  createCombat,
  nextCombatTurn,
} from '@/domain/campaign/enterprise/combat'
import { effectiveModifiers } from '@/domain/campaign/enterprise/effective-modifiers'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import { calibrateEnemies } from './calibrate-enemies'
import { loadContent, formatContentReport } from './load-content'

const date = '2026-12-29T12:00:00.000Z'
const events = '123-123-123/combatEvent.json'
const dimension = '123-123-123/dimension.json'
const report = 'enemy-calibration.json'
let root: string
const read = (file: string) => readFile(join(root, file), 'utf8')

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'calibration-test-'))
  await cp('content', root, {
    recursive: true,
    filter: (path) => !['assets', report].includes(basename(path)),
  })
  // Valores conhecidos mesmo depois da aplicação definitiva.
  const cards = JSON.parse(await read(events))
  for (const [i, category] of [
    'common',
    'elite',
    'boss',
    'common',
    'common',
  ].entries()) {
    const enemy = cards[i].enemies[0]
    enemy.enemyCategory = category
    enemy.health = 24
    Object.assign(enemy.modifiers, {
      accuracy: 2,
      evasion: 1,
      defense: [2, 7, 7, 0, 7][i],
    })
  }
  await writeFile(join(root, events), JSON.stringify(cards))
})
afterEach(async () => rm(root, { recursive: true, force: true }))

async function catalog(path = root) {
  const result = await loadContent(path)
  if (!result.ok) throw new Error(formatContentReport(result.problems))
  return result.content
}

it('REQ-324/325 calibra cada bloco uma vez e preserva os demais campos e coleções', async () => {
  const before = await catalog()
  const original = JSON.parse(await read(events))
  const boss = JSON.parse(await read(dimension))
  const final = boss[0].completion.finalBoss.enemies[0].modifiers
  final.accuracy = 4
  final.evasion = 0
  await writeFile(join(root, dimension), JSON.stringify(boss))
  const other = await read('base/combatEvent.json')
  await calibrateEnemies(root, date)
  const adjusted = JSON.parse(await read(events))
  for (const [i, [accuracy, evasion, defense, health]] of [
    [22, 7, 1, 19],
    [27, 9, 7, 24],
    [45, 11, 7, 24],
    [22, 7, 1, 19],
    [22, 7, 3, 19],
  ].entries()) {
    const enemy = original[i].enemies[0]
    Object.assign(enemy.modifiers, { accuracy, evasion, defense })
    enemy.health = health
    expect(adjusted[i].enemies[0]).toEqual(enemy)
  }
  Object.assign(final, { accuracy: 55, evasion: 8 })
  expect(JSON.parse(await read(dimension))).toEqual(boss)
  expect(await read('base/combatEvent.json')).toBe(other)
  const log = JSON.parse(await read(report))
  expect(log.entries).toHaveLength(
    original.flatMap((card: { enemies: unknown[] }) => card.enemies).length + 1
  )
  expect(log.entries[0]).toMatchObject({
    cardId: original[0].id,
    blockIndex: 0,
    before: { accuracy: 2, evasion: 1, defense: 2, health: 24 },
    after: { accuracy: 22, evasion: 7, defense: 1, health: 19 },
  })
  const after = await catalog()
  expect(
    after.cards.filter((x) => x.card.collectionId !== '123-123-123')
  ).toEqual(before.cards.filter((x) => x.card.collectionId !== '123-123-123'))
  const files = [events, dimension, report]
  const saved = await Promise.all(files.map(read))
  expect(await calibrateEnemies(root, '2027-01-01T00:00:00.000Z')).toContain(
    date
  )
  expect(await Promise.all(files.map(read))).toEqual(saved)
}, 15000)

it('REQ-325 recusa carta inválida sem gravar nem o registro', async () => {
  const original = await read(events)
  await writeFile(join(root, dimension), '[{}]')
  await expect(calibrateEnemies(root, date)).rejects.toThrow()
  expect(await read(events)).toBe(original)
  expect(await read(dimension)).toBe('[{}]')
  await expect(read(report)).rejects.toMatchObject({ code: 'ENOENT' })
})

async function fight() {
  const { cards } = await catalog()
  const card = cards.find((x) => x.card.id === '123-123-123.a-capa-uiva')?.card
  if (card?.type !== 'combatEvent') throw new Error('Carta ausente')
  return createCombat(
    'fight',
    card,
    'player',
    { health: 20, modifiers: card.enemies[0].modifiers },
    GAME_CONFIG_DEFAULTS
  )
}
it('REQ-326 mantém o combate salvo e usa os novos valores no próximo', async () => {
  const ongoing = await fight()
  const saved = JSON.stringify(ongoing)
  await calibrateEnemies(root, date)
  expect(JSON.stringify(ongoing)).toBe(saved)
  const resumed = nextCombatTurn(JSON.parse(saved), [
    { id: 'player', side: 'player', health: 20, celerity: 10 },
    { id: ongoing.enemies[0].id, side: 'enemy', health: 24, celerity: 2 },
  ])
  expect(resumed.enemies[0]).toMatchObject({
    health: 24,
    effectiveModifiers: { accuracy: 2 },
  })
  expect((await fight()).enemies[0]).toMatchObject({
    health: 19,
    effectiveModifiers: { accuracy: 22 },
  })
})
it('REQ-324 todas as classes ferem comuns sem equipamento no Pico 10', async () => {
  const { cards, classes } = await catalog('content')
  const defenses = cards.flatMap(({ card }) =>
    card.collectionId === '123-123-123' && card.type === 'combatEvent'
      ? card.enemies
          .filter((e) => e.enemyCategory === 'common')
          .map((e) => {
            expect(e.modifiers.accuracy).toBeGreaterThanOrEqual(12)
            expect(e.modifiers.defense).toBeLessThanOrEqual(3)
            return e.modifiers.defense
          })
      : []
  )
  expect(defenses.length).toBeGreaterThan(0)
  expect(classes.length).toBeGreaterThanOrEqual(12)
  for (const { classDefinition } of classes) {
    const stats = effectiveModifiers({
      modifiers: classDefinition.baseModifiers,
      peak: 10,
      equipment: [],
    })
    expect(stats.attack + stats.piercing).toBeGreaterThan(Math.max(...defenses))
  }
})
