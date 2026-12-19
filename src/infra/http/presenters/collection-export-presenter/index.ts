import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type { TCollectionExport } from '@/domain/catalog/enterprise/value-objects/content'
import {
  EditorClassPresenter,
  type TEditorClassHttp,
} from '../editor-class-presenter'
import {
  EditorCardPresenter,
  type TEditorCardHttp,
} from '../editor-card-presenter'

/** CONTRATO FEAT-31 e FEAT-35, tipo `CollectionExport` (o export sai sempre na versão 2). */
export interface TCollectionExportHttp {
  formatVersion: 2
  collection: {
    id: string
    name: string
    description: string
    coverAssetId?: string
  }
  cards: TEditorCardHttp[]
  abilities: TCollectionExport['abilities']
  classes: TEditorClassHttp[]
  assets: TAssetFileHttp[]
}

/** CONTRATO FEAT-35, tipo `AssetFile`: conteúdo em base64 padrão, sem prefixo `data:`. */
export interface TAssetFileHttp {
  id: string
  contentType: 'image/png' | 'image/jpeg' | 'image/webp'
  base64: string
}

export class CollectionExportPresenter {
  static toHTTP(
    file: TCollectionExport,
    urls: TAssetUrls
  ): TCollectionExportHttp {
    return {
      formatVersion: file.formatVersion,
      collection: {
        id: file.collection.id,
        name: file.collection.name,
        description: file.collection.description,
        ...(file.collection.coverAssetId
          ? { coverAssetId: file.collection.coverAssetId }
          : {}),
      },
      cards: file.cards.map((entry) => EditorCardPresenter.toHTTP(entry, urls)),
      abilities: file.abilities,
      classes: file.classes.map((entry) =>
        EditorClassPresenter.toHTTP(entry, urls)
      ),
      assets: file.assets.map((asset) => ({
        id: asset.id,
        contentType: asset.contentType,
        base64: Buffer.from(asset.bytes).toString('base64'),
      })),
    }
  }
}
