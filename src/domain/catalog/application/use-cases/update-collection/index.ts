import { type Either, left, right } from '@/core/error/either'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { CollectionNotFoundError } from '@/domain/catalog/application/use-cases/_errors/collection-not-found-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { loadAssetIds } from '@/domain/catalog/application/use-cases/_shared/asset-ids'
import { parseCollectionPatch } from '@/domain/catalog/enterprise/collection-input'
import {
  describeCollection,
  type TEditorCollection,
} from '@/domain/catalog/enterprise/editor-collection'

export type TUpdateCollectionUseCaseRequest = {
  collectionId: string
  body: unknown
}

export type TUpdateCollectionUseCaseResponse = Either<
  CollectionNotFoundError | ContentInvalidError,
  { collection: TEditorCollection }
>

/**
 * REQ-42: a coleção é conferida antes do corpo (D-54). REQ-230: a capa
 * precisa ser um asset existente (sem catálogo de assets, não confere).
 */
export class UpdateCollectionUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly assetCatalog?: AssetCatalog
  ) {}

  async execute({
    collectionId,
    body,
  }: TUpdateCollectionUseCaseRequest): Promise<TUpdateCollectionUseCaseResponse> {
    const current = await this.contentStore.findCollection(collectionId)
    if (!current) return left(new CollectionNotFoundError())

    const parsed = parseCollectionPatch(body)
    if (parsed.isLeft()) return left(new ContentInvalidError(parsed.value))

    const cover = parsed.value.coverAssetId
    const assetIds = await loadAssetIds(this.assetCatalog)
    if (assetIds && cover != null && !assetIds.has(cover)) {
      return left(
        new ContentInvalidError([
          { path: 'coverAssetId', reason: 'assetNotFound' },
        ])
      )
    }

    const collection = { ...current, ...parsed.value }
    await this.contentStore.updateCollection(collection)

    return right({
      collection: describeCollection(
        collection,
        await this.contentStore.listEditorCards(collectionId)
      ),
    })
  }
}
