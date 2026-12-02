import { describe, expect, it } from 'vitest'

import { NodeContentHasher } from './node-content-hasher'

describe('NodeContentHasher (D-174 a)', () => {
  it('REQ-206: SHA-256 em hexadecimal minúsculo', () => {
    const bytes = new TextEncoder().encode('abc')

    expect(new NodeContentHasher().sha256Hex(bytes)).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    )
  })
})
