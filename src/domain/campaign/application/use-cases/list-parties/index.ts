import { type Either, left, right } from '@/core/error/either'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import type {
  Party,
  TPartyStatus,
} from '@/domain/campaign/enterprise/entities/party'
import type { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import {
  findSummaryDimensions,
  summaryDimensionOf,
  type TSummaryDimensions,
} from '../../current-dimension'
import { findFrozenDimensionSuccessor } from '../find-dimension-successor'
import {
  PartyQueryInvalidError,
  type TPartyQueryIssue,
} from '../_errors/party-query-invalid-error'

/** Query crua de `GET /parties`: valor repetido chega como lista (D-216). */
export type TListPartiesQuery = Record<string, string | string[] | undefined>

const PAGE_SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 25, 50] as const
export type TPartyPageSize = (typeof PAGE_SIZES)[number]

export type TListPartiesUseCaseResponse = Either<
  PartyQueryInvalidError,
  { parties: Party[]; total: number; page: number; pageSize: TPartyPageSize }
>

const STATUSES: readonly TPartyStatus[] = ['idle', 'inSession', 'frozen']
// `status` em `asc`: inSession, idle, frozen (REQ-269).
const STATUS_RANK: Record<TPartyStatus, number> = {
  inSession: 0,
  idle: 1,
  frozen: 2,
}
const SORTS = [
  'savedAt',
  'createdAt',
  'name',
  'status',
  'dimension',
  'members',
  'round',
  'playTimeSeconds',
  'completedDimensionCount',
] as const
type TSort = (typeof SORTS)[number]
/** Ordens que dependem de `currentDimension` (REQ-306). */
const DIMENSION_SORTS: readonly TSort[] = [
  'dimension',
  'round',
  'playTimeSeconds',
]
const ISO_INSTANT =
  /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

/** Data de calendário existente (o parser nativo aceita 31 de fevereiro). */
function isRealDate(year: number, month: number, day: number): boolean {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]
}

/** Sem diferenciar maiúsculas e acentos (D-216). */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Lista global de saves (REQ-18, REQ-268 a REQ-270, REQ-306, REQ-307, D-28,
 * D-216, D-231): projeta os congelados com sucessora como `idle`, filtra,
 * ordena e pagina em memória.
 * Ordem padrão: `savedAt` mais recente; desempate sempre `savedAt` mais recente
 * e `id` crescente (comparação por código de caractere, como D-23).
 */
export class ListPartiesUseCase {
  constructor(
    private readonly partiesRepository: PartiesRepository,
    private readonly catalog: CardCatalog
  ) {}

  async execute(
    query: TListPartiesQuery = {}
  ): Promise<TListPartiesUseCaseResponse> {
    const issues: TPartyQueryIssue[] = []
    const single = (key: string): string | null | 'invalid' => {
      const value = query[key]
      if (value === undefined) return null
      return Array.isArray(value) ? 'invalid' : value
    }
    const first = (key: string): string => {
      const value = query[key]
      return (Array.isArray(value) ? value[0] : value) ?? ''
    }

    const q = fold(first('q').trim())
    const character = fold(first('character').trim())

    const statusRaw = single('status')
    let status: TPartyStatus | null = null
    if (statusRaw !== null) {
      const found = STATUSES.find((entry) => entry === statusRaw)
      if (found) status = found
      else issues.push({ field: 'status', reason: 'invalidValue' })
    }

    const parseInstant = (field: 'savedFrom' | 'savedTo'): number | null => {
      const raw = single(field)
      if (raw === null) return null
      if (raw === 'invalid') {
        issues.push({ field, reason: 'invalidValue' })
        return null
      }
      const match = ISO_INSTANT.exec(raw)
      const time =
        match && isRealDate(+match[1], +match[2], +match[3])
          ? Date.parse(raw)
          : Number.NaN
      if (Number.isNaN(time)) {
        issues.push({ field, reason: 'invalidDate' })
        return null
      }
      return time
    }
    const savedFrom = parseInstant('savedFrom')
    const savedTo = parseInstant('savedTo')
    if (savedFrom !== null && savedTo !== null && savedFrom > savedTo)
      issues.push({ field: 'savedTo', reason: 'rangeInverted' })

    const sortRaw = single('sort')
    let sort: TSort = 'savedAt'
    if (sortRaw !== null) {
      const found = SORTS.find((entry) => entry === sortRaw)
      if (found) sort = found
      else issues.push({ field: 'sort', reason: 'invalidValue' })
    }

    const orderRaw = single('order')
    let order: 'asc' | 'desc' =
      sort === 'savedAt' || sort === 'createdAt' ? 'desc' : 'asc'
    if (orderRaw !== null) {
      if (orderRaw === 'asc' || orderRaw === 'desc') order = orderRaw
      else issues.push({ field: 'order', reason: 'invalidValue' })
    }

    const pageRaw = single('page')
    let page = 1
    if (pageRaw !== null) {
      const value =
        pageRaw === 'invalid' || !/^\d+$/.test(pageRaw) ? 0 : +pageRaw
      if (Number.isSafeInteger(value) && value >= 1) page = value
      else issues.push({ field: 'page', reason: 'invalidValue' })
    }

    const pageSizeRaw = single('pageSize')
    let pageSize: TPartyPageSize = 10
    if (pageSizeRaw !== null) {
      const found = PAGE_SIZES.find((entry) => String(entry) === pageSizeRaw)
      if (found) pageSize = found
      else issues.push({ field: 'pageSize', reason: 'invalidValue' })
    }

    if (issues.length > 0) {
      const fieldOrder = [
        'status',
        'savedFrom',
        'savedTo',
        'sort',
        'order',
        'page',
        'pageSize',
      ]
      issues.sort(
        (a, b) => fieldOrder.indexOf(a.field) - fieldOrder.indexOf(b.field)
      )
      return left(new PartyQueryInvalidError(issues))
    }

    const all = await this.partiesRepository.findAll()
    const projected = await Promise.all(
      all.map(async (party) =>
        (await findFrozenDimensionSuccessor(this.catalog, party))
          ? party.projectFrozenAsIdle()
          : party
      )
    )

    const matching = projected.filter(
      (party) =>
        (q === '' || fold(party.name).includes(q)) &&
        (character === '' ||
          party.members.some((member) =>
            fold(member.characterName).includes(character)
          )) &&
        (status === null || party.status === status) &&
        (savedFrom === null || party.savedAt.getTime() >= savedFrom) &&
        (savedTo === null || party.savedAt.getTime() < savedTo)
    )

    const byDimension = DIMENSION_SORTS.includes(sort)
    const dimensions: TSummaryDimensions = byDimension
      ? await findSummaryDimensions(this.catalog, matching)
      : new Map()
    const membersOf = (party: Party) =>
      fold(party.members.map((member) => member.characterName).join(', '))

    const direction = order === 'asc' ? 1 : -1
    const primary = (a: Party, b: Party): number => {
      switch (sort) {
        case 'savedAt':
          return a.savedAt.getTime() - b.savedAt.getTime()
        case 'createdAt':
          return a.createdAt.getTime() - b.createdAt.getTime()
        case 'name':
          return compareText(fold(a.name), fold(b.name))
        case 'status':
          return STATUS_RANK[a.status] - STATUS_RANK[b.status]
        case 'dimension': {
          const dimensionA = summaryDimensionOf(a, dimensions)
          const dimensionB = summaryDimensionOf(b, dimensions)
          if (!dimensionA || !dimensionB) return 0
          return (
            compareText(
              fold(dimensionA.collectionName),
              fold(dimensionB.collectionName)
            ) ||
            compareText(fold(dimensionA.card.name), fold(dimensionB.card.name))
          )
        }
        case 'members':
          return compareText(membersOf(a), membersOf(b))
        case 'round':
          return a.turn.round - b.turn.round
        case 'playTimeSeconds':
          return a.playTimeSeconds - b.playTimeSeconds
        case 'completedDimensionCount':
          return a.completedDimensions.length - b.completedDimensions.length
        default: {
          const _exhaustive: never = sort
          return _exhaustive
        }
      }
    }
    // Sem `currentDimension`: por último nos dois sentidos (REQ-306).
    const missingLast = (party: Party): number =>
      byDimension && !summaryDimensionOf(party, dimensions) ? 1 : 0
    const sorted = [...matching].sort((a, b) => {
      const missing = missingLast(a) - missingLast(b)
      if (missing !== 0) return missing
      const byPrimary = missingLast(a) ? 0 : primary(a, b) * direction
      if (byPrimary !== 0) return byPrimary
      const bySavedAt = b.savedAt.getTime() - a.savedAt.getTime()
      if (bySavedAt !== 0) return bySavedAt
      return compareText(a.id.toString(), b.id.toString())
    })

    const start = (page - 1) * pageSize
    return right({
      parties: sorted.slice(start, start + pageSize),
      total: sorted.length,
      page,
      pageSize,
    })
  }
}
