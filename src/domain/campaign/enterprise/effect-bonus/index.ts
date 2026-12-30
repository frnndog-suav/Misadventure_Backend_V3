import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import type { TActivation } from '@/domain/catalog/enterprise/value-objects/effect'

type TKind<K extends TActivation['kind']> = Extract<TActivation, { kind: K }>

const ofKind = <K extends TActivation['kind']>(
  passives: readonly TActivation[],
  kind: K
) => passives.filter((entry): entry is TKind<K> => entry.kind === kind)

const isConsumable = (card: TCard | null | undefined) =>
  card?.type === 'item' && card.itemCategory === 'consumable'

/** Os bônus de consumível que valem para esta carta (REQ-388). */
function consumableBonusesFor(
  card: TCard | null | undefined,
  passives: readonly TActivation[]
) {
  if (card?.type !== 'item' || !isConsumable(card)) return []
  const owned = card.tags.map((tag) => tag.toLowerCase())
  return ofKind(passives, 'consumableBonus').filter(({ tags }) =>
    tags.some((tag) => owned.includes(tag.toLowerCase()))
  )
}

/** O consumível pode ir para um aliado (REQ-389). */
export const servesAllies = (
  card: TCard | null | undefined,
  passives: readonly TActivation[]
): boolean => consumableBonusesFor(card, passives).some(({ allies }) => allies)

/** O consumível de dano atinge todos os inimigos (REQ-390). */
export const hitsAllEnemies = (
  card: TCard | null | undefined,
  effect: Readonly<{ activation: readonly TActivation[] }>,
  passives: readonly TActivation[]
): boolean =>
  isConsumable(card) &&
  effect.activation.some(({ kind }) => kind === 'effectDamage') &&
  ofKind(passives, 'damageConsumableBonus').some(({ allEnemies }) => allEnemies)

/**
 * O efeito com os bônus de quem o causa (REQ-387, REQ-388, REQ-390; D-266).
 * `card`: a fonte; só o consumível tem bônus próprio. Os percentuais do mesmo
 * valor se somam e o resultado arredonda para baixo.
 */
export function boostedEffect<
  T extends Readonly<{ activation: readonly TActivation[] }>,
>(
  effect: T,
  card: TCard | null | undefined,
  passives: readonly TActivation[]
): T {
  const total = (entries: readonly Readonly<{ percent: number }>[]) =>
    entries.reduce((sum, { percent }) => sum + percent, 0)
  const matching = consumableBonusesFor(card, passives)
  const consumable = total(matching)
  const modifiers = total(matching.filter((entry) => entry.modifiers))
  const healing = total(ofKind(passives, 'healingBonus')) + consumable
  const damage = isConsumable(card)
    ? total(ofKind(passives, 'damageConsumableBonus'))
    : 0
  if (!healing && !consumable && !damage) return effect
  const raise = (amount: number, percent: number) =>
    Math.floor((amount * (100 + percent)) / 100)
  return {
    ...effect,
    activation: effect.activation.map((entry): TActivation => {
      switch (entry.kind) {
        case 'heal':
          return { ...entry, amount: raise(entry.amount, healing) }
        case 'restoreVigor':
          return { ...entry, amount: raise(entry.amount, consumable) }
        case 'effectDamage':
          return { ...entry, amount: raise(entry.amount, damage) }
        case 'modifierFlat':
          return {
            ...entry,
            changes: entry.changes.map((change) =>
              change.amount > 0
                ? { ...change, amount: raise(change.amount, modifiers) }
                : change
            ),
          }
        default:
          return entry
      }
    }),
  }
}
