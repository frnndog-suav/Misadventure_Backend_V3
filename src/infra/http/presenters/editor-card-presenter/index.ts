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
  static toHTTP(editorCard: TEditorCard, publicUrl: string): TEditorCardHttp {
    return {
      status: editorCard.status,
      card: CardPresenter.toHTTP(editorCard.card, publicUrl),
    }
  }
}
