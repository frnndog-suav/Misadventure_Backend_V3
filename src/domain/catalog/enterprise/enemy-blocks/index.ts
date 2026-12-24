/**
 * REQ-296 (README B.31 AE1, D-228): cada bloco de `enemies` é um inimigo. A
 * entrada antiga traz `count`; aqui o bloco vira `count` blocos iguais, e o
 * caminho de um problema volta ao índice do corpo enviado.
 */

type TRecord = Readonly<Record<string, unknown>>

function isRecord(value: unknown): value is TRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function copiesOf(block: unknown): number {
  return isRecord(block) && typeof block.count === 'number' ? block.count : 1
}

/** Para cada bloco já expandido, o índice do bloco de origem. */
export function enemySources(enemies: readonly unknown[]): number[] {
  return enemies.flatMap((block, index) =>
    Array.from({ length: copiesOf(block) }, () => index)
  )
}

function expandList(enemies: unknown): unknown {
  if (!Array.isArray(enemies)) return enemies
  return enemies.flatMap((block: unknown) => {
    if (!isRecord(block)) return [block]
    const { count: _count, ...enemy } = block
    void _count
    return Array.from({ length: copiesOf(block) }, () => enemy)
  })
}

function expandIn(owner: unknown): unknown {
  return isRecord(owner) && 'enemies' in owner
    ? { ...owner, enemies: expandList(owner.enemies) }
    : owner
}

/** Evento de combate, etapas de missão e chefe final, sem `count`. */
export function expandEnemyBlocks<T extends object>(card: T): T {
  const next: Record<string, unknown> = {
    ...(expandIn(card) as TRecord),
  }
  if (Array.isArray(next.stages)) {
    next.stages = next.stages.map((stage: unknown) =>
      isRecord(stage) && 'combat' in stage
        ? { ...stage, combat: expandIn(stage.combat) }
        : stage
    )
  }
  if (isRecord(next.completion) && 'finalBoss' in next.completion) {
    next.completion = {
      ...next.completion,
      finalBoss: expandIn(next.completion.finalBoss),
    }
  }
  return next as T
}

/** `enemies.3.health` ou `enemies[3].health`, com o prefixo da missão ou do chefe. */
const ENEMY_PATH = /^(.*?\.)?enemies(?:\.(\d+)|\[(\d+)\])(.*)$/

function listAt(card: object, prefix: string): unknown {
  let node: unknown = card
  for (const key of prefix.split(/[.[\]]+/).filter(Boolean))
    node = (node as TRecord | undefined)?.[key]
  return (node as TRecord | undefined)?.enemies
}

/**
 * Troca o índice expandido pelo índice da carta como foi enviada (`inputOf`).
 * As cópias de um bloco repetem o problema: só o primeiro fica.
 */
export function inputEnemyPaths<T extends object>(
  inputOf: (issue: T) => object,
  issues: readonly T[],
  key: keyof T
): T[] {
  const seen = new Set<string>()
  return issues.flatMap((issue) => {
    const path = issue[key]
    const match = typeof path === 'string' ? ENEMY_PATH.exec(path) : null
    if (!match) return [issue]
    const [, prefix = '', dotted, bracketed, rest] = match
    const enemies = listAt(inputOf(issue), prefix)
    const source = Array.isArray(enemies)
      ? enemySources(enemies)[Number(dotted ?? bracketed)]
      : undefined
    if (source === undefined) return [issue]
    const translated = {
      ...issue,
      [key]:
        dotted === undefined
          ? `${prefix}enemies[${source}]${rest}`
          : `${prefix}enemies.${source}${rest}`,
    }
    const id = JSON.stringify(translated)
    if (seen.has(id)) return []
    seen.add(id)
    return [translated]
  })
}
