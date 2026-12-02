/** Porta de hash de conteúdo (o domínio não importa `node:crypto`, Constituição 3). */
export abstract class ContentHasher {
  /** SHA-256 em hexadecimal minúsculo (64 caracteres). */
  abstract sha256Hex(bytes: Uint8Array): string
}
