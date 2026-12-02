import { createHash } from 'node:crypto'

import { ContentHasher } from '@/core/ports/content-hasher'

/** SHA-256 pelo `node:crypto` (D-174 a). */
export class NodeContentHasher extends ContentHasher {
  sha256Hex(bytes: Uint8Array): string {
    return createHash('sha256').update(bytes).digest('hex')
  }
}
