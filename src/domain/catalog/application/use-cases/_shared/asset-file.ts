import { decodeBase64 } from '@/core/encoding/base64'
import { MAX_ASSET_BYTES } from '@/domain/catalog/application/use-cases/upload-asset'
import {
  assetExtension,
  readImageHeader,
  type TAsset,
  type TAssetContentType,
} from '@/domain/catalog/enterprise/asset-header'

/** `thumbnail` (REQ-236) é preenchida pelo import quando o asset ainda falta no servidor. */
export type TParsedAssetFile = {
  asset: TAsset
  bytes: Uint8Array
  thumbnail?: Uint8Array
}

const isAssetContentType = (value: unknown): value is TAssetContentType =>
  value === 'image/png' || value === 'image/jpeg' || value === 'image/webp'

/**
 * `AssetFile` de um import v2 (REQ-210, D-178 b): base64 estrito, até 2 MB,
 * tipo declarado igual ao dos *magic bytes* e `id` = SHA-256 do conteúdo +
 * extensão. `null` = imagem inválida ou corrompida.
 */
export function parseAssetFile(
  raw: Readonly<Record<string, unknown>>,
  sha256Hex: (bytes: Uint8Array) => string
): TParsedAssetFile | null {
  const { id, contentType, base64 } = raw
  if (
    typeof id !== 'string' ||
    typeof base64 !== 'string' ||
    !isAssetContentType(contentType)
  ) {
    return null
  }

  // Recusa antes de decodificar o que certamente passa de 2 MB.
  if (base64.length > Math.ceil(MAX_ASSET_BYTES / 3) * 4) return null
  const bytes = decodeBase64(base64)
  if (!bytes || bytes.length > MAX_ASSET_BYTES) return null

  const header = readImageHeader(bytes)
  if (!header || header.contentType !== contentType) return null
  if (id !== `${sha256Hex(bytes)}.${assetExtension(contentType)}`) return null

  return {
    asset: {
      id,
      nickname: null,
      originAlias: null,
      originId: null,
      contentType,
      bytes: bytes.length,
      width: header.width,
      height: header.height,
    },
    bytes,
  }
}
