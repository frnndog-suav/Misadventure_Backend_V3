import { createHash } from 'node:crypto'

import { ContentHasher } from '@/core/ports/content-hasher'

/** SHA-256 real para os testes (o domínio só conhece a porta). */
export class Sha256Hasher extends ContentHasher {
  sha256Hex(bytes: Uint8Array): string {
    return createHash('sha256').update(bytes).digest('hex')
  }
}
