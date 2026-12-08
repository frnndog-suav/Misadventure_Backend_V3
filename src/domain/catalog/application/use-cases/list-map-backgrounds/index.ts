import { type Either, right } from '@/core/error/either'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { PlayerUploadsRepository } from '@/domain/catalog/application/repositories/player-uploads-repository'
import { UPLOADED_IMAGE_NAME } from '@/domain/catalog/application/use-cases/list-catalog-avatars'

/** CONTRATO FEAT-39, `MapBackgroundOption` sem a URL (o infra monta `imageUrl`). */
export type TMapBackground = {
  /** Capa: `cover-<collectionId>`; enviado: `upload-<id>`. */
  id: string
  origin: 'collectionCover' | 'uploaded'
  name: string
  assetId: string
  ownerId: string | null
}

export type TListMapBackgroundsUseCaseResponse = Either<
  never,
  { backgrounds: TMapBackground[] }
>

/**
 * REQ-234: primeiro as capas das coleções com Carta de Dimensão publicada e
 * capa, da maior para a menor `releaseOrder` (a maior da coleção); depois os
 * fundos enviados, em ordem de envio.
 */
export class ListMapBackgroundsUseCase {
  constructor(
    private readonly cardCatalog: CardCatalog,
    private readonly uploads: PlayerUploadsRepository
  ) {}

  async execute(): Promise<TListMapBackgroundsUseCaseResponse> {
    const covers: { releaseOrder: number; background: TMapBackground }[] = []
    for (const collection of await this.cardCatalog.listCollections()) {
      if (!collection.coverAssetId) continue
      const releaseOrders = (await this.cardCatalog.listCards(collection.id))
        .filter((card) => card.type === 'dimension')
        .map((card) => card.releaseOrder)
      if (releaseOrders.length === 0) continue
      covers.push({
        releaseOrder: Math.max(...releaseOrders),
        background: {
          id: `cover-${collection.id}`,
          origin: 'collectionCover',
          name: collection.name,
          assetId: collection.coverAssetId,
          ownerId: null,
        },
      })
    }
    covers.sort(
      (a, b) =>
        b.releaseOrder - a.releaseOrder ||
        (a.background.id < b.background.id ? -1 : 1)
    )

    const uploaded = (await this.uploads.list('mapBackground')).map(
      (upload): TMapBackground => ({
        id: upload.id,
        origin: 'uploaded',
        name: UPLOADED_IMAGE_NAME,
        assetId: upload.assetId,
        ownerId: upload.ownerId,
      })
    )
    return right({
      backgrounds: [...covers.map(({ background }) => background), ...uploaded],
    })
  }
}
