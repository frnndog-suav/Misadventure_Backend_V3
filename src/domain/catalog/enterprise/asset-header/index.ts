export type TAssetContentType = 'image/png' | 'image/jpeg' | 'image/webp'

/** CONTRATO FEAT-35, `Asset` (sem a `url`, que o infra monta). */
export type TAsset = {
  id: string
  nickname: string | null
  originAlias: string | null
  originId: string | null
  contentType: TAssetContentType
  bytes: number
  width: number
  height: number
}

export type TImageHeader = {
  contentType: TAssetContentType
  width: number
  height: number
}

const EXTENSIONS: Record<TAssetContentType, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

/** Extensão do `id` do asset (D-168). */
export const assetExtension = (contentType: TAssetContentType): string =>
  EXTENSIONS[contentType]

const startsWith = (bytes: Uint8Array, offset: number, text: string): boolean =>
  bytes.length >= offset + text.length &&
  [...text].every((char, index) => bytes[offset + index] === char.charCodeAt(0))

const u16be = (bytes: Uint8Array, at: number): number =>
  (bytes[at] << 8) | bytes[at + 1]
const u32be = (bytes: Uint8Array, at: number): number =>
  ((bytes[at] << 24) |
    (bytes[at + 1] << 16) |
    (bytes[at + 2] << 8) |
    bytes[at + 3]) >>>
  0
const u16le = (bytes: Uint8Array, at: number): number =>
  bytes[at] | (bytes[at + 1] << 8)
const u24le = (bytes: Uint8Array, at: number): number =>
  bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16)

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

const readPng = (bytes: Uint8Array): TImageHeader | null => {
  if (
    bytes.length < 24 ||
    !PNG_SIGNATURE.every((value, index) => bytes[index] === value) ||
    !startsWith(bytes, 12, 'IHDR')
  ) {
    return null
  }
  return {
    contentType: 'image/png',
    width: u32be(bytes, 16),
    height: u32be(bytes, 20),
  }
}

// SOF0 a SOF15, menos DHT (C4), JPG (C8) e DAC (CC).
const isStartOfFrame = (marker: number): boolean =>
  marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)

const readJpeg = (bytes: Uint8Array): TImageHeader | null => {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  let at = 2
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) return null
    const marker = bytes[at + 1]
    if (marker === 0xff) {
      at += 1
      continue
    }
    if (isStartOfFrame(marker)) {
      if (at + 9 > bytes.length) return null
      return {
        contentType: 'image/jpeg',
        height: u16be(bytes, at + 5),
        width: u16be(bytes, at + 7),
      }
    }
    at += 2 + u16be(bytes, at + 2)
  }
  return null
}

const readWebp = (bytes: Uint8Array): TImageHeader | null => {
  if (
    bytes.length < 16 ||
    !startsWith(bytes, 0, 'RIFF') ||
    !startsWith(bytes, 8, 'WEBP')
  ) {
    return null
  }
  const dimensions = (width: number, height: number): TImageHeader => ({
    contentType: 'image/webp',
    width,
    height,
  })
  if (startsWith(bytes, 12, 'VP8 ')) {
    if (
      bytes.length < 30 ||
      bytes[23] !== 0x9d ||
      bytes[24] !== 0x01 ||
      bytes[25] !== 0x2a
    ) {
      return null
    }
    return dimensions(u16le(bytes, 26) & 0x3fff, u16le(bytes, 28) & 0x3fff)
  }
  if (startsWith(bytes, 12, 'VP8L')) {
    if (bytes.length < 25 || bytes[20] !== 0x2f) return null
    const bits = u32be(
      Uint8Array.of(bytes[24], bytes[23], bytes[22], bytes[21]),
      0
    )
    return dimensions((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1)
  }
  if (startsWith(bytes, 12, 'VP8X')) {
    if (bytes.length < 30) return null
    return dimensions(u24le(bytes, 24) + 1, u24le(bytes, 27) + 1)
  }
  return null
}

/**
 * Tipo e dimensões pelos *magic bytes* (REQ-206, D-168): PNG, JPEG e WebP.
 * Qualquer outra coisa (SVG, GIF, texto, vazio, cabeçalho truncado ou com
 * dimensão zero) → `null`.
 */
export const readImageHeader = (bytes: Uint8Array): TImageHeader | null => {
  const header = readPng(bytes) ?? readJpeg(bytes) ?? readWebp(bytes)
  if (!header || header.width < 1 || header.height < 1) return null
  return header
}
