import { DomainError } from '@/core/error/domain-error'

/** CONTRATO §4 `ASSET_TOO_LARGE`: imagem acima de 2 MB (REQ-206). */
export class AssetTooLargeError extends DomainError {
  readonly code = 'ASSET_TOO_LARGE'
  readonly message = 'A imagem passa de 2 MB.'
}
