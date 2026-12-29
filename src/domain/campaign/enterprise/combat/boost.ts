import type {
  TAttribute,
  TClassDefinition,
  TCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import type { TPlayerState } from '../entities/party-member'
import { ATTRIBUTE_NAMES } from '../effect-payment/hand-payment'

export function boostOptions(
  player: TPlayerState,
  classes: readonly TClassDefinition[],
  cards: ReadonlyMap<string, TCard>
) {
  const active = classes.filter((c) =>
    player.playerClasses.some(
      (x) => x.deckLockMet && x.playerClass === c.playerClass
    )
  )
  const main = new Set(active.flatMap((c) => c.essentialAttributes))
  const secondary = new Set(
    active.flatMap(
      (c) => c.specializations?.flatMap((s) => s.additionalAttributes) ?? []
    )
  )
  const attributes = (id: string) => {
    const card = cards.get(id)
    return card?.type === 'attribute'
      ? card.attributes.filter((a) => main.has(a) || secondary.has(a))
      : []
  }
  return {
    main,
    attributes,
    pairs: active
      .map((c) => c.essentialAttributes)
      .filter((pair) => pair.length === 2),
  }
}

type Counts = Partial<Record<TAttribute, number>>
export function boostBonus(
  options: ReturnType<typeof boostOptions>,
  selection: { cardId: string }[],
  config: TGameConfigValues
) {
  const { main, pairs, attributes } = options
  const choices = selection.map((x) => attributes(x.cardId))
  const n = choices.length
  function score(counts: Counts, primary: number) {
    const parts: { percent: number; text: string }[] = []
    const add = (percent: number, text: string) => {
      if (percent) parts.push({ percent, text })
    }
    const first = Math.min(primary, 5)
    const second = Math.min(n - primary, 5 - first)
    add(first * config.boostMainPercent, 'Cartas principais')
    add(second * config.boostSecondaryPercent, 'Cartas secundárias')
    add(
      (primary - first) * config.boostExtraMainPercent,
      'Cartas principais extras'
    )
    add(
      (n - primary - second) * config.boostExtraSecondaryPercent,
      'Cartas secundárias extras'
    )
    add(Math.min(n - 1, 4) * config.boostQuantityPercent, 'Quantidade')
    const group = [
      0,
      0,
      config.boostPairPercent,
      config.boostTriplePercent,
      config.boostQuadPercent,
      config.boostQuintPercent,
    ]
    for (const attr of Object.keys(counts) as TAttribute[]) {
      const size = counts[attr]!
      if (size >= 2)
        add(
          group[size],
          ['', '', 'Par', 'Trinca', 'Quadra', 'Quina'][size] +
            ' de ' +
            ATTRIBUTE_NAMES[attr]
        )
    }
    const used = new Set<string>()
    for (const pair of pairs) {
      const key = [...pair].sort().join(',')
      if (!used.has(key) && pair.every((a) => counts[a] === 1)) {
        used.add(key)
        add(
          config.boostMixedPairPercent,
          'Dupla mista de ' + pair.map((a) => ATTRIBUTE_NAMES[a]).join(' e ')
        )
      }
    }
    return { total: parts.reduce((sum, p) => sum + p.percent, 0), parts }
  }
  // A partir da quinta cópia só o total de principais ainda afeta o valor.
  const attrs = [...new Set(choices.flat())]
  let states = [{ counts: {} as Counts, primary: 0 }]
  for (const alternatives of choices.sort((a, b) => a.length - b.length)) {
    const next = new Map<string, (typeof states)[number]>()
    for (const state of states)
      for (const attr of alternatives) {
        const counts = {
          ...state.counts,
          [attr]: Math.min(5, (state.counts[attr] ?? 0) + 1),
        }
        const primary = state.primary + Number(main.has(attr))
        next.set(primary + ':' + attrs.map((a) => counts[a] ?? 0).join(''), {
          counts,
          primary,
        })
      }
    states = [...next.values()]
  }
  let best = score(states[0].counts, states[0].primary)
  for (const state of states.slice(1)) {
    const candidate = score(state.counts, state.primary)
    if (candidate.total > best.total) best = candidate
  }
  return {
    parts: best.parts,
    bonusPercent: Math.min(config.boostMaxPercent, best.total),
    capped: best.total > config.boostMaxPercent,
  }
}

export type TAttackBoostPreview = ReturnType<typeof boostBonus> & {
  attack: number
  boostedAttack: number
}
