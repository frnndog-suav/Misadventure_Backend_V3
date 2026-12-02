const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

const STRICT =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/

const VALUES: ReadonlyMap<string, number> = new Map(
  [...ALPHABET].map((char, index) => [char, index])
)

/**
 * Base64 padrão estrito (RFC 4648): alfabeto `A-Za-z0-9+/`, `=` só no fim,
 * tamanho múltiplo de 4, sem espaços nem quebras. Devolve `null` se o texto
 * não for assim (REQ-210).
 */
export function decodeBase64(text: string): Uint8Array | null {
  if (!STRICT.test(text)) return null

  const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0
  const bytes = new Uint8Array((text.length / 4) * 3 - padding)
  let at = 0
  for (let i = 0; i < text.length; i += 4) {
    let chunk = 0
    for (let j = 0; j < 4; j += 1) {
      chunk = (chunk << 6) | (VALUES.get(text.charAt(i + j)) ?? 0)
    }
    if (at < bytes.length) bytes[at++] = (chunk >> 16) & 0xff
    if (at < bytes.length) bytes[at++] = (chunk >> 8) & 0xff
    if (at < bytes.length) bytes[at++] = chunk & 0xff
  }
  return bytes
}
