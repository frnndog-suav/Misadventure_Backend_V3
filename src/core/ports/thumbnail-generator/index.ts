/**
 * Porta da miniatura (FEAT-40, D-188 a). Recebe os bytes de uma imagem
 * (PNG, JPEG ou WebP) e devolve a miniatura em WebP; `null` quando não
 * consegue ler a imagem. O adaptador `sharp` fica em `src/infra/`.
 */
export abstract class ThumbnailGenerator {
  abstract generate(bytes: Uint8Array): Promise<Uint8Array | null>
}
