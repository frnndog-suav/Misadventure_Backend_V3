/**
 * REQ-266, D-209 b: saves gravados antes da FEAT-43 trazem os ids antigos das
 * habilidades; a migração do conteúdo renomeou alguns (`corte` → `corte-2`)
 * quando o mesmo id tinha conteúdo diferente em cartas diferentes. Esta
 * função troca o id antigo pelo novo **da mesma carta** (`cardId`), no JSON
 * cru do save, antes da validação.
 */

export type TAbilityRename = Readonly<{
  cardId: string
  oldId: string
  newId: string
}>

type TRecord = Record<string, unknown>

function isRecord(value: unknown): value is TRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function applyAbilityRenames(
  state: unknown,
  renames: readonly TAbilityRename[]
): unknown {
  if (renames.length === 0) return state
  const byCard = new Map<string, Map<string, string>>()
  for (const { cardId, oldId, newId } of renames) {
    const ids = byCard.get(cardId) ?? new Map<string, string>()
    ids.set(oldId, newId)
    byCard.set(cardId, ids)
  }
  const renamed = (cardId: unknown, abilityId: unknown): string | undefined =>
    typeof cardId === 'string' && typeof abilityId === 'string'
      ? byCard.get(cardId)?.get(abilityId)
      : undefined

  /** `slot:cardId:abilityId` → o mesmo com o id novo (a origem de um efeito disparado). */
  const renameSourceKey = (key: string): string => {
    const [slot, cardId, abilityId, ...rest] = key.split(':')
    const next = renamed(cardId, abilityId)
    return next === undefined ? key : [slot, cardId, next, ...rest].join(':')
  }

  const renameEnemy = (cardId: unknown, enemy: unknown): unknown => {
    if (!isRecord(enemy)) return enemy
    const ids = new Map<string, string>()
    const map = (id: unknown): unknown => {
      const next = renamed(cardId, id)
      if (next !== undefined && typeof id === 'string') ids.set(id, next)
      return next ?? id
    }
    const abilities = Array.isArray(enemy.abilities)
      ? enemy.abilities.map((ability) =>
          isRecord(ability) && ability.id !== undefined
            ? { ...ability, id: map(ability.id) }
            : ability
        )
      : enemy.abilities
    const abilityIds = Array.isArray(enemy.abilityIds)
      ? enemy.abilityIds.map(map)
      : enemy.abilityIds
    const combatRules = isRecord(enemy.combatRules)
      ? {
          ...enemy.combatRules,
          ...(Array.isArray(enemy.combatRules.preferredAbilityIds)
            ? {
                preferredAbilityIds:
                  enemy.combatRules.preferredAbilityIds.map(map),
              }
            : {}),
        }
      : enemy.combatRules
    return {
      ...enemy,
      ...(abilities === undefined ? {} : { abilities }),
      ...(abilityIds === undefined ? {} : { abilityIds }),
      ...(combatRules === undefined ? {} : { combatRules }),
    }
  }

  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk)
    if (!isRecord(node)) return node

    const copy: TRecord = Object.fromEntries(
      Object.entries(node).map(([key, value]) => [key, walk(value)])
    )

    // A cópia do evento de combate guardada no combate em andamento.
    if (copy.type === 'combatEvent' && Array.isArray(copy.enemies)) {
      copy.enemies = copy.enemies.map((enemy) => renameEnemy(copy.id, enemy))
    }
    // Uso de habilidade no combate: carta de origem + habilidade.
    const usage = renamed(copy.sourceCardId, copy.abilityId)
    if (usage !== undefined) copy.abilityId = usage
    // Origem de um efeito de habilidade (equipamento ou montaria).
    if (
      (copy.type === 'equipmentAbility' || copy.type === 'mountAbility') &&
      renamed(copy.cardId, copy.abilityId) !== undefined
    ) {
      copy.abilityId = renamed(copy.cardId, copy.abilityId)
    }
    // Efeito disparado: a carta está na chave de origem.
    if (typeof copy.sourceKey === 'string') {
      const oldKey = copy.sourceKey
      const newKey = renameSourceKey(oldKey)
      if (newKey !== oldKey) {
        copy.sourceKey = newKey
        if (typeof copy.effectId === 'string') {
          copy.effectId = copy.effectId.replace(oldKey, newKey)
        }
        if (isRecord(copy.usedAbility)) {
          const [, cardId, abilityId] = oldKey.split(':')
          const next = renamed(cardId, abilityId)
          if (next !== undefined && copy.usedAbility.abilityId === abilityId) {
            copy.usedAbility = { ...copy.usedAbility, abilityId: next }
          }
        }
      }
    }
    // `abilityUsage` do jogador na aventura: chave `["slot","cardId","abilityId"]`.
    if (isRecord(copy.abilityUsage)) {
      copy.abilityUsage = Object.fromEntries(
        Object.entries(copy.abilityUsage).map(([key, value]) => {
          try {
            const parsed: unknown = JSON.parse(key)
            if (Array.isArray(parsed) && parsed.length === 3) {
              const next = renamed(parsed[1], parsed[2])
              if (next !== undefined) {
                return [JSON.stringify([parsed[0], parsed[1], next]), value]
              }
            }
          } catch {
            // chave que não é JSON: fica como está
          }
          return [key, value]
        })
      )
    }
    return copy
  }

  return walk(state)
}
