import { type Either, left, right } from '@/core/error/either'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { CardInputParser } from '@/domain/catalog/application/repositories/card-input-parser'
import {
  ContentStore,
  type TContentReader,
} from '@/domain/catalog/application/repositories/content-store'
import {
  cardsOutside,
  loadAllCards,
} from '@/domain/catalog/application/use-cases/_shared/all-cards'
import { loadAssetIds } from '@/domain/catalog/application/use-cases/_shared/asset-ids'
import { loadRestrictionClasses } from '@/domain/catalog/application/use-cases/_shared/class-validation'
import { loadOtherDimensions } from '@/domain/catalog/application/use-cases/_shared/other-dimensions'
import { CollectionNotFoundError } from '@/domain/catalog/application/use-cases/_errors/collection-not-found-error'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import {
  resolveCardAbilities,
  toAbilityLibrary,
} from '@/domain/catalog/enterprise/ability-references'
import {
  buildCard,
  citesOtherCards,
  validateCandidate,
} from '@/domain/catalog/enterprise/card-validation'
import { inputEnemyPaths } from '@/domain/catalog/enterprise/enemy-blocks'
import type { TEditorCard } from '@/domain/catalog/enterprise/value-objects/content'

export type TCreateCardUseCaseRequest = {
  collectionId: string
  body: unknown
}

export type TCreateCardUseCaseResponse = Either<
  CollectionNotFoundError | ContentInvalidError | ContentIdTakenError,
  { editorCard: TEditorCard }
>

/**
 * REQ-43, REQ-44. Ordem: coleção (404), formato e regras da carta (400),
 * id já usado (409). A carta nasce como rascunho.
 */
export class CreateCardUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly cardInputParser: CardInputParser,
    private readonly assetCatalog?: AssetCatalog
  ) {}

  async execute(
    request: TCreateCardUseCaseRequest
  ): Promise<TCreateCardUseCaseResponse> {
    const result = await this.evaluate(request)
    if (result.isRight()) await this.save(result.value.editorCard)
    return result
  }

  async save({ card, status }: TEditorCard): Promise<void> {
    await this.contentStore.saveCard(card, status)
  }

  async evaluate(
    { collectionId, body }: TCreateCardUseCaseRequest,
    contentStore: TContentReader = this.contentStore
  ): Promise<TCreateCardUseCaseResponse> {
    const collection = await contentStore.findCollection(collectionId)
    if (!collection) return left(new CollectionNotFoundError())

    const parsed = this.cardInputParser.parse(body)
    if (parsed.isLeft()) return left(new ContentInvalidError(parsed.value))

    const abilityLibrary = toAbilityLibrary(await contentStore.listAbilities())
    const card = resolveCardAbilities(
      buildCard(parsed.value, collectionId),
      abilityLibrary
    )
    const others = (await contentStore.listEditorCards(collectionId)).map(
      (entry) => entry.card
    )

    const issues = validateCandidate(
      collection,
      others,
      card,
      undefined,
      await loadOtherDimensions(contentStore, collectionId),
      citesOtherCards(card)
        ? cardsOutside(await loadAllCards(contentStore), collectionId)
        : [],
      card.type === 'item'
        ? (await contentStore.listCollections()).map(({ id }) => id)
        : [],
      await loadAssetIds(this.assetCatalog),
      abilityLibrary,
      await loadRestrictionClasses(contentStore, card)
    )
    if (issues.length > 0)
      return left(
        new ContentInvalidError(
          inputEnemyPaths(() => parsed.value, issues, 'path')
        )
      )

    if (await contentStore.findEditorCard(card.id)) {
      return left(
        new ContentIdTakenError([{ path: 'slug', reason: 'idTaken' }])
      )
    }

    return right({ editorCard: { status: 'draft', card } })
  }
}
