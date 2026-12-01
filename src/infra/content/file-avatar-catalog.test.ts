import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { loadAvatars } from './file-avatar-catalog'

let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'avatars-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

async function write(content: string): Promise<void> {
  await writeFile(join(root, 'avatars.json'), content)
}

describe('loadAvatars (REQ-201, D-166 a)', () => {
  it('REQ-201: sem o arquivo, a galeria é vazia', async () => {
    expect(await loadAvatars(root)).toEqual({ ok: true, avatars: [] })
  })

  it('REQ-201: lê a lista na ordem do arquivo', async () => {
    await write(
      JSON.stringify([
        { id: 'b', name: 'Beta' },
        { id: 'a', name: 'Alfa' },
      ])
    )
    expect(await loadAvatars(root)).toEqual({
      ok: true,
      avatars: [
        { id: 'b', name: 'Beta' },
        { id: 'a', name: 'Alfa' },
      ],
    })
  })

  it('REQ-201: lista vazia é válida', async () => {
    await write('[]')
    expect(await loadAvatars(root)).toEqual({ ok: true, avatars: [] })
  })

  it.each([
    ['JSON malformado', '{ nope'],
    ['arquivo que não é lista', '{"id":"a","name":"A"}'],
    ['item sem id', '[{"name":"A"}]'],
    ['id vazio', '[{"id":"","name":"A"}]'],
    ['id que não é texto', '[{"id":1,"name":"A"}]'],
    ['item sem name', '[{"id":"a"}]'],
    ['name vazio', '[{"id":"a","name":""}]'],
    ['id repetido', '[{"id":"a","name":"A"},{"id":"a","name":"B"}]'],
  ])('REQ-201: %s → conteúdo inválido', async (_label, content) => {
    await write(content)
    const result = await loadAvatars(root)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.problems).toHaveLength(1)
      expect(result.problems[0]?.file).toBe(
        join(root, 'avatars.json').replaceAll(String.fromCharCode(92), '/')
      )
    }
  })
})
