import { abilityUses } from '@/domain/catalog/enterprise/ability-references'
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
 * (D-178 a). REQ-230 (D-190): a capa só sai quando existe e entra em `assets`.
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
    const cited = new Set(
      entries.flatMap(({ card }) =>
        abilityUses(card).map((use) => use.abilityId)
      )
    )
    const abilities = (await this.contentStore.listAbilities())
      .filter(({ ability }) => cited.has(ability.id))
      .map(({ ability }) => ability)
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    const classes = (await this.contentStore.listEditorClasses())
      .filter(
        ({ classDefinition }) => classDefinition.collectionId === collectionId
      )
      .sort((a, b) =>
        a.classDefinition.playerClass < b.classDefinition.playerClass
          ? -1
          : a.classDefinition.playerClass > b.classDefinition.playerClass
            ? 1
            : 0
      )

    return right({
      file: {
        formatVersion: 2,
        collection: {
          id: collection.id,
          name: collection.name,
          description: collection.description,
          ...(collection.coverAssetId
            ? { coverAssetId: collection.coverAssetId }
            : {}),
        },
        cards: [...entries].sort((a, b) =>
          a.card.id < b.card.id ? -1 : a.card.id > b.card.id ? 1 : 0
        ),
        abilities,
        classes,
        assets: await this.citedAssets([
          collection,
          ...entries.map(({ card }) => card),
          ...classes.map(({ classDefinition }) => classDefinition),
        ]),
      },
    })
  }

  private async citedAssets(
    arts: readonly {
      artAssetId?: string | null
      coverAssetId?: string | null
    }[]
  ): Promise<TExportedAsset[]> {
    if (!this.assetCatalog || !this.assetStorage) return []

    const ids = [
      ...new Set(
        arts.flatMap(({ artAssetId, coverAssetId }) =>
          [artAssetId, coverAssetId].filter((id): id is string => !!id)
        )
      ),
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
