import type { Clock } from '@/core/ports/clock'
import type { AbilityInputParser } from '../../repositories/ability-input-parser'
import {
  abilityEditFields,
  abilityUses,
  type TAbilityLibrary,
} from '@/domain/catalog/enterprise/ability-references'
import { libraryAbilityIssues } from '@/domain/catalog/enterprise/library-ability'
import type { TClassDefinition } from '@/domain/catalog/enterprise/value-objects/card'
import {
  isRecord,
  type TContentIssue,
  type TEditorCard,
} from '@/domain/catalog/enterprise/value-objects/content'
import type {
  TStoredAbility,
  TAbilityUsage,
} from '@/domain/catalog/enterprise/value-objects/library-ability'
import { withoutSpecializationNames } from '../_shared/editor-ability'
import { indexAbilityUsages } from '../_shared/ability-usage'
import { ContentInvalidError } from '../_errors/content-invalid-error'

export type AbilityImportPorts = { parser: AbilityInputParser; clock: Clock }

// A ordem das propriedades JSON pode variar entre o disco e o arquivo.
function canonical(value: unknown) {
  return JSON.stringify(value, (_, v: unknown) =>
    isRecord(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((key) => [key, v[key]])
        )
      : v
  )
}

export function readAbilities(
  raw: unknown,
  ports: AbilityImportPorts | undefined,
  current: TAbilityLibrary,
  classes: readonly TClassDefinition[],
  replace: boolean,
  issues: TContentIssue[],
  taken: TContentIssue[]
) {
  const changes = new Map<string, { entry: TStoredAbility; index: number }>()
  if (raw === undefined) return changes
  if (!Array.isArray(raw) || (!ports && raw.length)) {
    issues.push({ path: 'abilities', reason: 'invalidFormat' })
    return changes
  }
  if (!ports) return changes
  const seen = new Set<string>()
  for (const [index, input] of (raw as unknown[]).entries()) {
    const base = 'abilities.' + index
    const parsed = ports.parser.parse(input)
    const problems = parsed.isLeft()
      ? parsed.value
      : libraryAbilityIssues(parsed.value, classes)
    for (const issue of problems)
      issues.push({
        ...issue,
        path: issue.path ? base + '.' + issue.path : base,
      })
    if (parsed.isLeft() || problems.length) continue
    const ability = withoutSpecializationNames(parsed.value)
    const path = base + '.id'
    if (seen.has(ability.id)) {
      issues.push({ path, reason: 'duplicateId' })
      continue
    }
    seen.add(ability.id)
    const old = current.get(ability.id)
    if (
      old &&
      canonical(withoutSpecializationNames(old.ability)) === canonical(ability)
    )
      continue
    if (old && !replace) taken.push({ path, reason: 'idTaken' })
    // O status de cada nova habilidade depende das cartas publicadas no arquivo.
    changes.set(ability.id, {
      index,
      entry: {
        ability,
        status: old?.status ?? 'published',
        updatedAt: ports.clock.now().toISOString(),
      },
    })
  }
  return changes
}

export function planAbilities(
  changes: ReturnType<typeof readAbilities>,
  current: TAbilityLibrary,
  cards: TEditorCard[],
  outside: TEditorCard[]
) {
  const result: TStoredAbility[] = []
  if (!changes.size) return result
  const published = new Set(
    cards.flatMap(({ card, status }) =>
      status === 'published'
        ? abilityUses(card).map((use) => use.abilityId)
        : []
    )
  )
  const users = indexAbilityUsages(outside)
  const fields: TContentIssue[] = []
  const usedBy = new Map<string, TAbilityUsage>()
  for (const [id, { entry, index }] of changes) {
    if (!current.has(id)) {
      result.push(published.has(id) ? entry : { ...entry, status: 'draft' })
      continue
    }
    const broken = new Set<string>()
    for (const { usage, card } of users.get(id) ?? []) {
      const paths = abilityEditFields(card, entry.ability)
      if (!paths.length) continue
      paths.forEach((path) => broken.add(path))
      usedBy.set(JSON.stringify(usage), usage)
    }
    for (const field of broken)
      fields.push({
        path: 'abilities.' + index + '.' + field,
        reason: 'abilityInUse',
      })
    result.push(entry)
  }
  return fields.length
    ? new ContentInvalidError(fields, [...usedBy.values()])
    : result
}
