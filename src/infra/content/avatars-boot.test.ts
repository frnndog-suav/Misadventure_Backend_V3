import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { loadContent } from './load-content'

let root: string | null = null

afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true })
  root = null
})

describe('loadContent com avatars.json na raiz (REQ-201)', () => {
  it('REQ-201: avatars.json na raiz não é arquivo desconhecido', async () => {
    root = await mkdtemp(join(tmpdir(), 'avatars-root-'))
    await cp('test/fixtures/content', root, { recursive: true })
    await writeFile(join(root, 'avatars.json'), '[]')
    const result = await loadContent(root)
    expect(result.ok).toBe(true)
  })
})
