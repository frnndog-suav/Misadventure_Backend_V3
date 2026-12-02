import { type Either, left, right } from '@/core/error/either'
import { AssetStorage } from '@/core/ports/asset-storage'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { CollectionNotFoundError } from '@/domain/catalog/application/use-cases/_errors/collection-not-found-error'
import type {
  TCollectionExport,
  TExportedAsset,
} from '@/domain/catalog/enterprise/value-objects/content'

export type TExportCollectionUseCaseRequest = { collectionId: string }

export type TExportCollectionUseCaseResponse = Either<
  CollectionNotFoundError,
  { file: TCollectionExport }
>

/**
 * REQ-48: todas as cartas, de todos os status, por id, e as classes da coleção
 * por `playerClass`. REQ-210: formato 2, com os assets citados pelas cartas
 * (D-178 a).
 */
export class ExportCollectionUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly assetCatalog?: AssetCatalog,
    private readonly assetStorage?: AssetStorage
  ) {}

  async execute({
    collectionId,
  }: TExportCollectionUseCaseRequest): Promise<TExportCollectionUseCaseResponse> {
    const collection = await this.contentStore.findCollection(collectionId)
    if (!collection) return left(new CollectionNotFoundError())

    const entries = await this.contentStore.listEditorCards(collectionId)

    return right({
      file: {
        formatVersion: 2,
        collection: {
          id: collection.id,
          name: collection.name,
          description: collection.description,
        },
        cards: [...entries].sort((a, b) =>
          a.card.id < b.card.id ? -1 : a.card.id > b.card.id ? 1 : 0
        ),
        classes: (await this.contentStore.listEditorClasses())
          .filter(
            ({ classDefinition }) =>
              classDefinition.collectionId === collectionId
          )
          .sort((a, b) =>
            a.classDefinition.playerClass < b.classDefinition.playerClass
              ? -1
              : a.classDefinition.playerClass > b.classDefinition.playerClass
                ? 1
                : 0
          ),
        assets: await this.citedAssets(entries),
      },
    })
  }

  private async citedAssets(
    entries: readonly { card: { artAssetId?: string | null } }[]
  ): Promise<TExportedAsset[]> {
    if (!this.assetCatalog || !this.assetStorage) return []

    const ids = [
      ...new Set(entries.flatMap(({ card }) => card.artAssetId ?? [])),
    ].sort()
    const assets: TExportedAsset[] = []
    for (const id of ids) {
      const asset = await this.assetCatalog.find(id)
      const bytes = asset ? await this.assetStorage.get(id) : null
      if (asset && bytes) {
        assets.push({ id, contentType: asset.contentType, bytes })
      }
    }
    return assets
  }
}
