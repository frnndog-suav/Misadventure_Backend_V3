import type { TAiPlayerPriority } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import type { Candidate } from '.'

const DEPTH = 3
const WIDTH = 4
const LIMIT = 200

type Path = { first: Candidate; last: Candidate; score: Candidate }

export function compareCandidates(
  order: readonly TAiPlayerPriority[],
  percent: number
) {
  // 1 - 0.95 excede 0.05 por arredondamento. Zero mantém a comparação exata.
  const tolerance = percent === 0 ? 0 : percent / 100 + Number.EPSILON
  return function compare(a: Candidate, b: Candidate) {
    for (const key of order) {
      const diff = (b.scores?.[key] ?? 0) - (a.scores?.[key] ?? 0)
      if (Math.abs(diff) > tolerance) return diff
    }
    return (
      Number(!!b.alliedFocus) - Number(!!a.alliedFocus) ||
      (a.vigorCost ?? 0) - (b.vigorCost ?? 0)
    )
  }
}

export function rankSequences(
  choices: Candidate[],
  order: readonly TAiPlayerPriority[],
  expand: (last: Candidate, remaining: number) => Candidate[],
  percent = 0
) {
  const compare = compareCandidates(order, percent)
  const best = new Map<Candidate, Candidate>()
  let evaluations = 0
  let beam: Path[] = []
  function evaluate(options: Candidate[], parent?: Path) {
    for (const last of options) {
      if (evaluations >= LIMIT) break
      evaluations++
      const first = parent?.first ?? last
      let score = last
      if (parent) {
        const scores = { ...parent.score.scores }
        for (const key of order) {
          const gain = last.scores?.[key] ?? 0
          const previous = scores[key] ?? 0
          scores[key] =
            key === 'gold' ? previous + gain : Math.max(previous, gain)
        }
        score = {
          action: first.action,
          scores,
          vigorCost: (parent.score.vigorCost ?? 0) + (last.vigorCost ?? 0),
        }
      }
      const old = best.get(first)
      if (!old || compare(score, old) < 0) best.set(first, score)
      beam.push({ first, last, score })
    }
  }
  evaluate(choices)
  for (
    let depth = 1;
    depth < DEPTH && beam.length && evaluations < LIMIT;
    depth++
  ) {
    const parents = beam
      .sort((a, b) => compare(a.score, b.score))
      .slice(0, WIDTH)
    beam = []
    for (const parent of parents) {
      if (evaluations >= LIMIT) break
      evaluate(expand(parent.last, LIMIT - evaluations), parent)
    }
  }
  const ranked = [...best.keys()].sort(
    (a, b) => compare(best.get(a)!, best.get(b)!) || compare(a, b)
  )
  return { ranked: ranked.concat(choices.slice(LIMIT)), evaluations }
}
