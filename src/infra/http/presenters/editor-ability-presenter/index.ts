import type {
  TAbilityPage,
  TAbilityUsage,
  TEditorAbility,
  TEditorAbilitySummary,
  TLibraryAbility,
} from '@/domain/catalog/enterprise/value-objects/library-ability'
import type { TContentStatus } from '@/domain/catalog/enterprise/value-objects/content'

/** CONTRATO FEAT-43, tipo `EditorAbility`. */
export interface TEditorAbilityHttp {
  ability: TLibraryAbility
  status: TContentStatus
  usedBy: TAbilityUsage[]
  updatedAt: string
}

/** CONTRATO FEAT-43, tipo `AbilityPage`. */
export interface TAbilityPageHttp {
  items: TEditorAbilitySummary[]
  total: number
  page: number
  pageSize: number
}

export class EditorAbilityPresenter {
  static toHTTP(editorAbility: TEditorAbility): TEditorAbilityHttp {
    return {
      ability: editorAbility.ability,
      status: editorAbility.status,
      usedBy: [...editorAbility.usedBy],
      updatedAt: editorAbility.updatedAt,
    }
  }

  static pageToHTTP(page: TAbilityPage): TAbilityPageHttp {
    return {
      items: [...page.items],
      total: page.total,
      page: page.page,
      pageSize: page.pageSize,
    }
  }
}
