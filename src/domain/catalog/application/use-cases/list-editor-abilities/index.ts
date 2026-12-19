import { type Either, left, right } from '@/core/error/either'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { loadAbilityUsages } from '@/domain/catalog/application/use-cases/_shared/ability-usage'
import { normalizeText } from '@/domain/catalog/application/use-cases/_shared/normalize-text'
import { satisfiesEquipmentRestriction } from '@/domain/catalog/enterprise/library-ability'
import {
  ABILITY_FORMS,
  ELEMENTS,
  EQUIPMENT_SLOTS,
  PLAYER_CLASSES,
  RARITIES,
  type TPlayerClass,
  type TSpecializationRef,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  CONTENT_STATUSES,
  type TContentIssue,
} from '@/domain/catalog/enterprise/value-objects/content'
import {
  ABILITY_HOLDERS,
  ABILITY_PAGE_SIZES,
  type TAbilityPage,
  type TAbilityPageSize,
  type TStoredAbility,
} from '@/domain/catalog/enterprise/value-objects/library-ability'

/** Filtros crus vindos do pedido; ausente = sem filtro (repetido chega como lista). */
export type TListEditorAbilitiesUseCaseRequest = Record<string, unknown>

export type TListEditorAbilitiesUseCaseResponse = Either<
  ContentInvalidError,
  { page: TAbilityPage }
>

const TIMINGS = ['combat', 'outsideCombat', 'both'] as const
const FIT_HOLDERS = ['player', 'enemy'] as const

/** Lê um parâmetro de valor único e livre; repetido vira problema. */
function single(
  request: TListEditorAbilitiesUseCaseRequest,
  name: string,
  issues: TContentIssue[]
): string | undefined {
  const value = request[name]
  if (value === undefined) return undefined
  if (typeof value !== 'string') {
    issues.push({ path: name, reason: 'repeatedParam' })
    return undefined
  }
  return value
}

/** Lê um parâmetro de valor único dentro de uma lista; fora dela vira problema. */
function oneOf<T extends string>(
  request: TListEditorAbilitiesUseCaseRequest,
  name: string,
  allowed: readonly T[],
  issues: TContentIssue[]
): T | undefined {
  const value = single(request, name, issues)
  if (value === undefined) return undefined
  const found = allowed.find((item) => item === value)
  if (found === undefined) {
    issues.push({ path: name, reason: 'unknownFilterValue' })
  }
  return found
}

/** Lê um parâmetro repetível (um valor ou uma lista). */
function many(
  request: TListEditorAbilitiesUseCaseRequest,
  name: string,
  allowed: ((value: string) => boolean) | null,
  issues: TContentIssue[]
): string[] | undefined {
  const value = request[name]
  if (value === undefined) return undefined
  const list = Array.isArray(value) ? value : [value]
  if (
    list.some(
      (item) => typeof item !== 'string' || (allowed !== null && !allowed(item))
    )
  ) {
    issues.push({ path: name, reason: 'unknownFilterValue' })
    return undefined
  }
  return list as string[]
}

function toRef(value: string): TSpecializationRef | null {
  const [classId, specializationId, ...rest] = value.split(':')
  if (
    rest.length > 0 ||
    !specializationId ||
    !(PLAYER_CLASSES as readonly string[]).includes(classId)
  ) {
    return null
  }
  return { classId: classId as TPlayerClass, specializationId }
}

function isRef(value: string): boolean {
  return toRef(value) !== null
}

function sameRef(a: TSpecializationRef, b: TSpecializationRef): boolean {
  return a.classId === b.classId && a.specializationId === b.specializationId
}

/** `page` e `pageSize`: inteiro em texto, na faixa permitida. */
function paging(
  request: TListEditorAbilitiesUseCaseRequest,
  issues: TContentIssue[]
): { page: number; pageSize: TAbilityPageSize } {
  let page = 1
  let pageSize: TAbilityPageSize = 25
  const rawPage = request.page
  if (rawPage !== undefined) {
    const n = typeof rawPage === 'string' ? Number(rawPage) : Number.NaN
    if (Number.isInteger(n) && n >= 1) page = n
    else issues.push({ path: 'page', reason: 'outOfRange' })
  }
  const rawSize = request.pageSize
  if (rawSize !== undefined) {
    const n = typeof rawSize === 'string' ? Number(rawSize) : Number.NaN
    const size = ABILITY_PAGE_SIZES.find((allowed) => allowed === n)
    if (size !== undefined) pageSize = size
    else issues.push({ path: 'pageSize', reason: 'outOfRange' })
  }
  return { page, pageSize }
}

function compareByName(a: TStoredAbility, b: TStoredAbility): number {
  const byName = normalizeText(a.ability.name).localeCompare(
    normalizeText(b.ability.name)
  )
  if (byName !== 0) return byName
  return a.ability.id < b.ability.id ? -1 : a.ability.id > b.ability.id ? 1 : 0
}

/**
 * REQ-260. Filtros conferidos antes da leitura; `classId`, `specialization`,
 * `slot`, `tag` e `rarity` casam com as restrições da própria habilidade
 * (D-211 b); `fit*` descreve o equipamento ou o inimigo que vai recebê-la.
 */
export class ListEditorAbilitiesUseCase {
  constructor(private readonly contentStore: ContentStore) {}

  async execute(
    request: TListEditorAbilitiesUseCaseRequest
  ): Promise<TListEditorAbilitiesUseCaseResponse> {
    const issues: TContentIssue[] = []
    const q = single(request, 'q', issues)
    const status = oneOf(request, 'status', CONTENT_STATUSES, issues)
    const form = oneOf(request, 'form', ABILITY_FORMS, issues)
    const element = oneOf(
      request,
      'element',
      [...ELEMENTS, 'none'] as const,
      issues
    )
    const timing = oneOf(request, 'timing', TIMINGS, issues)
    const holder = oneOf(request, 'holder', ABILITY_HOLDERS, issues)
    const classId = oneOf(request, 'classId', PLAYER_CLASSES, issues)
    const specializationRaw = single(request, 'specialization', issues)
    const specialization =
      specializationRaw === undefined ? null : toRef(specializationRaw)
    if (specializationRaw !== undefined && specialization === null) {
      issues.push({ path: 'specialization', reason: 'unknownFilterValue' })
    }
    const slot = oneOf(request, 'slot', EQUIPMENT_SLOTS, issues)
    const tag = single(request, 'tag', issues)
    const rarity = oneOf(request, 'rarity', RARITIES, issues)
    const inUse = oneOf(request, 'inUse', ['true', 'false'] as const, issues)
    const { page, pageSize } = paging(request, issues)

    const fitHolder = oneOf(request, 'fitHolder', FIT_HOLDERS, issues)
    const fitSlot = oneOf(request, 'fitSlot', EQUIPMENT_SLOTS, issues)
    const fitTag = many(request, 'fitTag', null, issues)
    const fitRarity = oneOf(request, 'fitRarity', RARITIES, issues)
    const fitClass = many(
      request,
      'fitClass',
      (value) => (PLAYER_CLASSES as readonly string[]).includes(value),
      issues
    )
    const fitSpecialization = many(request, 'fitSpecialization', isRef, issues)
    if (issues.length > 0) return left(new ContentInvalidError(issues))

    const fits = [
      fitHolder,
      fitSlot,
      fitTag,
      fitRarity,
      fitClass,
      fitSpecialization,
    ].some((value) => value !== undefined)
    const search = q === undefined ? '' : normalizeText(q)
    const usages = await loadAbilityUsages(this.contentStore)
    const countOf = (id: string) => usages.get(id)?.length ?? 0

    const filtered = (await this.contentStore.listAbilities())
      .filter(({ ability, status: current }) => {
        if (
          search !== '' &&
          !normalizeText(ability.name).includes(search) &&
          !normalizeText(ability.id).includes(search)
        ) {
          return false
        }
        if (status !== undefined && current !== status) return false
        if (form !== undefined && ability.form !== form) return false
        if (
          element !== undefined &&
          (element === 'none'
            ? ability.element !== null
            : ability.element !== element)
        ) {
          return false
        }
        if (timing !== undefined && ability.timing !== timing) return false
        if (holder !== undefined && ability.holder !== holder) return false
        if (
          classId !== undefined &&
          !ability.classRestriction.includes(classId)
        ) {
          return false
        }
        if (
          specialization !== null &&
          !(ability.specializationRestriction ?? []).some((ref) =>
            sameRef(ref, specialization)
          )
        ) {
          return false
        }
        const restriction = ability.equipmentRestriction
        if (slot !== undefined && !restriction.slots.includes(slot)) {
          return false
        }
        if (
          tag !== undefined &&
          !restriction.tags.some(
            (own) => normalizeText(own) === normalizeText(tag)
          )
        ) {
          return false
        }
        if (rarity !== undefined && !restriction.rarities.includes(rarity)) {
          return false
        }
        // REQ-262
        if (
          inUse !== undefined &&
          countOf(ability.id) > 0 !== (inUse === 'true')
        ) {
          return false
        }
        if (!fits) return true
        if (fitHolder === 'enemy') return ability.holder !== 'player'
        return (
          ability.holder !== 'enemy' &&
          satisfiesEquipmentRestriction(restriction, {
            slot: fitSlot ?? null,
            tags: fitTag ?? [],
            rarity: fitRarity ?? null,
            classes: (fitClass ?? []) as TPlayerClass[],
            specializations: (fitSpecialization ?? []).flatMap((value) => {
              const ref = toRef(value)
              return ref === null ? [] : [ref]
            }),
          })
        )
      })
      .sort(compareByName)

    const start = (page - 1) * pageSize
    return right({
      page: {
        items: filtered
          .slice(start, start + pageSize)
          .map(({ ability, status: current }) => ({
            id: ability.id,
            name: ability.name,
            status: current,
            holder: ability.holder,
            form: ability.form,
            element: ability.element,
            timing: ability.timing,
            usedByCount: countOf(ability.id),
          })),
        total: filtered.length,
        page,
        pageSize,
      },
    })
  }
}
