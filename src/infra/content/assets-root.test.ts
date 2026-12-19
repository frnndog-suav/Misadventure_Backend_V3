import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { loadContent } from './load-content'

let root: string | null = null

afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true })
  root = null
})

describe('loadContent com assets na raiz (REQ-206, D-168)', () => {
  it('REQ-206: a pasta assets/ e o assets.json não são coleção nem arquivo desconhecido', async () => {
    root = await mkdtemp(join(tmpdir(), 'assets-root-'))
    await cp('test/fixtures/content/fixture', join(root, 'fixture'), {
      recursive: true,
    })
    // Os equipamentos da fixture citam a lista global (FEAT-43).
    await cp(
      'test/fixtures/content/abilities.json',
      join(root, 'abilities.json')
    )
    await mkdir(join(root, 'assets'))
    await writeFile(join(root, 'assets', 'abc.png'), 'x')
    await writeFile(join(root, 'assets.json'), '[]')

    const result = await loadContent(root)

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.content.collections.map((c) => c.id)).not.toContain(
        'assets'
      )
    }
  })
})
