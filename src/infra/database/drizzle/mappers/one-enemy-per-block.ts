import {
  enemySources,
  expandEnemyBlocks,
} from '@/domain/catalog/enterprise/enemy-blocks'

/**
 * REQ-297, D-228 (c): saves até a v13 guardam `count` nas cartas de combate e
 * `copyIndex` nos combatentes. Converte o JSON cru, antes da validação: cada
 * combatente mantém tudo, e só `blockIndex` passa a apontar o bloco dele.
 */

type TRecord = Record<string, unknown>

function isRecord(value: unknown): value is TRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function toOneEnemyPerBlock(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toOneEnemyPerBlock)
  if (!isRecord(node)) return node

  const copy: TRecord = Object.fromEntries(
    Object.entries(node).map(([key, value]) => [key, toOneEnemyPerBlock(value)])
  )
  // O combate em andamento: a carta original diz onde começa cada bloco.
  if (
    isRecord(node.card) &&
    Array.isArray(node.card.enemies) &&
    Array.isArray(copy.enemies)
  ) {
    const sources = enemySources(node.card.enemies)
    copy.enemies = copy.enemies.map((enemy: unknown) => {
      if (!isRecord(enemy) || typeof enemy.copyIndex !== 'number') return enemy
      const { copyIndex, ...combatant } = enemy
      return {
        ...combatant,
        blockIndex: sources.indexOf(Number(enemy.blockIndex)) + copyIndex,
      }
    })
  }
  return copy.type === 'combatEvent' && Array.isArray(copy.enemies)
    ? expandEnemyBlocks(copy)
    : copy
}
