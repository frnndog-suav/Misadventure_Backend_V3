import { DomainError } from '@/core/error/domain-error'

/** CONTRATO §4 `ASSET_INVALID`: arquivo ausente ou de tipo não aceito (REQ-206). */
export class AssetInvalidError extends DomainError {
  readonly code = 'ASSET_INVALID'
  readonly message = 'Envie uma imagem PNG, JPEG ou WebP.'
}
