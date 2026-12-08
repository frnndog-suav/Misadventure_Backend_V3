import type { TAssetUrls } from '@/infra/assets/asset-urls'
import type {
  TContentStatus,
  TEditorCard,
} from '@/domain/catalog/enterprise/value-objects/content'
import { CardPresenter, type TCardHttp } from '../card-presenter'

/** CONTRATO FEAT-31, tipo `EditorCard`. */
export interface TEditorCardHttp {
  status: TContentStatus
  card: TCardHttp
}

export class EditorCardPresenter {
  static toHTTP(editorCard: TEditorCard, urls: TAssetUrls): TEditorCardHttp {
    return {
      status: editorCard.status,
      card: CardPresenter.toHTTP(editorCard.card, urls),
    }
  }
}
