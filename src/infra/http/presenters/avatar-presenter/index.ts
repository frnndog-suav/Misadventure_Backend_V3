import type { TAvatarOption } from '@/domain/catalog/application/repositories/avatar-catalog'

/** CONTRATO FEAT-34, tipo `AvatarOption`. */
export type TAvatarOptionHttp = { id: string; name: string }

export class AvatarPresenter {
  static toHTTP({ id, name }: TAvatarOption): TAvatarOptionHttp {
    return { id, name }
  }
}
