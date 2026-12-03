import { type Either, left, right } from '@/core/error/either'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { CollectionNotFoundError } from '@/domain/catalog/application/use-cases/_errors/collection-not-found-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import {
  ENEMY_CATEGORIES,
  ENEMY_TYPES,
  EQUIPMENT_SLOTS,
  ITEM_CATEGORIES,
  isCardType,
  PLAYER_CLASSES,
  RARITIES,
  type TCard,
  ZONE_TYPES,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  isContentStatus,
  type TContentIssue,
  type TEditorCard,
} from '@/domain/catalog/enterprise/value-objects/content'

import { normalizeText } from '../_shared/normalize-text'
import { sortById } from '../_shared/sort-by-id'

export type TListEditorCardsUseCaseRequest = {
  collectionId: string
  /** Filtros crus vindos do pedido; ausente = sem filtro (D-179 b). */
  type?: unknown
  status?: unknown
  q?: unknown
  rarity?: unknown
  hasArt?: unknown
  zoneType?: unknown
  slot?: unknown
  itemCategory?: unknown
  enemyType?: unknown
  enemyCategory?: unknown
  classRestriction?: unknown
}

export type TListEditorCardsUseCaseResponse = Either<
  ContentInvalidError | CollectionNotFoundError,
  { cards: TEditorCard[] }
>

type TCardFilter = (card: TCard, value: string) => boolean

/** REQ-213: os 8 filtros novos, na ordem de `details.fields`. */
const MESA_FILTERS: readonly (readonly [
  keyof TListEditorCardsUseCaseRequest,
  readonly string[],
  TCardFilter,
])[] = [
  ['rarity', RARITIES, (card, v) => 'rarity' in card && card.rarity === v],
  [
    'hasArt',
    ['true', 'false'],
    (card, v) => (card.artAssetId != null) === (v === 'true'),
  ],
  [
    'zoneType',
    ZONE_TYPES,
    (card, v) => card.type === 'zone' && card.zoneType === v,
  ],
  [
    'slot',
    EQUIPMENT_SLOTS,
    (card, v) => card.type === 'equipment' && card.slot === v,
  ],
  [
    'itemCategory',
    ITEM_CATEGORIES,
    (card, v) => card.type === 'item' && card.itemCategory === v,
  ],
  [
    'enemyType',
    ENEMY_TYPES,
    (card, v) =>
      card.type === 'combatEvent' &&
      card.enemies.some((enemy) =>
        (enemy.enemyTypes as readonly string[]).includes(v)
      ),
  ],
  [
    'enemyCategory',
    ENEMY_CATEGORIES,
    (card, v) =>
      card.type === 'combatEvent' &&
      card.enemies.some((enemy) => enemy.enemyCategory === v),
  ],
  [
    'classRestriction',
    PLAYER_CLASSES,
    (card, v) =>
      'classRestriction' in card &&
      (card.classRestriction as readonly string[]).includes(v),
  ],
]

/** REQ-46, REQ-212, REQ-213. Os filtros são conferidos antes da coleção (D-54 c). */
export class ListEditorCardsUseCase {
  constructor(private readonly contentStore: ContentStore) {}

  async execute(
    request: TListEditorCardsUseCaseRequest
  ): Promise<TListEditorCardsUseCaseResponse> {
    const { collectionId, type, status, q } = request
    const issues: TContentIssue[] = []
    if (type !== undefined && !isCardType(type)) {
      issues.push({ path: 'type', reason: 'unknownCardType' })
    }
    if (status !== undefined && !isContentStatus(status)) {
      issues.push({ path: 'status', reason: 'unknownStatus' })
    }
    if (q !== undefined && typeof q !== 'string') {
      issues.push({ path: 'q', reason: 'repeatedParam' })
    }
    const active: (readonly [TCardFilter, string])[] = []
    for (const [name, allowed, matches] of MESA_FILTERS) {
      const value = request[name]
      if (value === undefined) continue
      if (typeof value === 'string' && allowed.includes(value)) {
        active.push([matches, value])
      } else {
        issues.push({ path: name, reason: 'unknownFilterValue' })
      }
    }
    if (issues.length > 0) return left(new ContentInvalidError(issues))

    if (!(await this.contentStore.findCollection(collectionId))) {
      return left(new CollectionNotFoundError())
    }

    const search = typeof q === 'string' ? normalizeText(q) : ''
    const cards = (await this.contentStore.listEditorCards(collectionId))
      .filter(
        ({ status: cardStatus, card }) =>
          (type === undefined || card.type === type) &&
          (status === undefined || cardStatus === status) &&
          normalizeText('name' in card ? card.name : card.title).includes(
            search
          ) &&
          active.every(([matches, value]) => matches(card, value))
      )
      .map((editorCard) => ({ id: editorCard.card.id, editorCard }))

    return right({
      cards: sortById(cards).map(({ editorCard }) => editorCard),
    })
  }
}
