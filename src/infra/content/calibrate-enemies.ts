import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { formatContentJson } from './format-content-json'
import {
  ENEMY_CALIBRATION_FILE,
  formatContentReport,
  loadContent,
} from './load-content'

const collection = '123-123-123'
const offsets = { common: [12, 4], elite: [17, 6], boss: [35, 8] } as const
type Enemy = {
  name: string
  enemyCategory: keyof typeof offsets
  health: number
  modifiers: { accuracy: number; evasion: number; defense: number }
}
function values({ health, modifiers: { accuracy, evasion, defense } }: Enemy) {
  return { health, accuracy, evasion, defense }
}
function adjust(cardId: string, enemies: Enemy[], finalBoss = false) {
  return enemies.map((enemy, blockIndex) => {
    const category = finalBoss ? 'boss' : enemy.enemyCategory
    const before = values(enemy)
    const [accuracy, evasion] = offsets[category]
    enemy.modifiers.accuracy = accuracy + 5 * before.accuracy
    enemy.modifiers.evasion = evasion + 3 * before.evasion
    if (category === 'common') {
      enemy.modifiers.defense = Math.min(
        3,
        Math.max(1, Math.round(before.defense * 0.6))
      )
      enemy.health = Math.round(before.health * 0.8)
    }
    return {
      cardId,
      blockIndex,
      name: enemy.name,
      category,
      before,
      after: values(enemy),
    }
  })
}

async function validate(root: string) {
  const result = await loadContent(root)
  if (!result.ok) throw new Error(formatContentReport(result.problems))
}

/** D-241. Valida a cópia antes e depois, mantendo os campos opcionais do JSON original. */
export async function calibrateEnemies(
  root: string,
  appliedAt: string
): Promise<string> {
  const report = join(root, ENEMY_CALIBRATION_FILE)
  const existing = await readFile(report, 'utf8').catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
      return null
    }
  )
  if (existing !== null) {
    const previous = JSON.parse(existing) as { appliedAt: string }
    if (!previous?.appliedAt)
      throw new Error('Registro de calibragem inválido.')
    return `Calibragem já aplicada em ${previous.appliedAt}.`
  }
  const stage = await mkdtemp(join(tmpdir(), 'enemy-calibration-'))
  try {
    await cp(root, stage, {
      recursive: true,
      filter: (path) => basename(path) !== 'assets',
    })
    await validate(stage)
    const combat = join(collection, 'combatEvent.json')
    const dimension = join(collection, 'dimension.json')
    const originalCombat = await readFile(join(stage, combat), 'utf8')
    const originalDimension = await readFile(join(stage, dimension), 'utf8')
    const events: { id: string; enemies: Enemy[] }[] =
      JSON.parse(originalCombat)
    const dimensions: {
      id: string
      completion?: { finalBoss?: { enemies: Enemy[] } }
    }[] = JSON.parse(originalDimension)
    const entries = events.flatMap((card) => adjust(card.id, card.enemies))
    for (const card of dimensions) {
      const boss = card.completion?.finalBoss
      if (boss) entries.push(...adjust(card.id, boss.enemies, true))
    }
    const updatedCombat = formatContentJson(events)
    const updatedDimension = formatContentJson(dimensions)
    await writeFile(join(stage, combat), updatedCombat)
    await writeFile(join(stage, dimension), updatedDimension)
    await validate(stage)
    // A criação exclusiva impede que duas execuções apliquem o fator em sequência.
    await writeFile(
      report,
      formatContentJson({ appliedAt, collectionId: collection, entries }),
      { flag: 'wx' }
    )
    try {
      await writeFile(join(root, combat), updatedCombat)
      await writeFile(join(root, dimension), updatedDimension)
    } catch (error) {
      await writeFile(join(root, combat), originalCombat)
      await writeFile(join(root, dimension), originalDimension)
      await rm(report)
      throw error
    }
    return `Calibragem aplicada em ${appliedAt} a ${entries.length} inimigos.`
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}
