import { DomainError } from '@/core/error/domain-error'

/** CONTRATO §4 `ASSET_NOT_FOUND`. */
export class AssetNotFoundError extends DomainError {
  readonly code = 'ASSET_NOT_FOUND'
  readonly message = 'Imagem não encontrada.'
}
