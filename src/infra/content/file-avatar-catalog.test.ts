import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { FileAvatarCatalog, loadAvatars } from './file-avatar-catalog'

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
        { id: 'a', name: 'Alfa', assetId: 'red.png' },
      ])
    )
    expect(await loadAvatars(root)).toEqual({
      ok: true,
      avatars: [
        { id: 'b', name: 'Beta', assetId: null },
        { id: 'a', name: 'Alfa', assetId: 'red.png' },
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
    ['assetId vazio', '[{"id":"a","name":"A","assetId":""}]'],
    ['assetId que não é texto', '[{"id":"a","name":"A","assetId":3}]'],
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

describe('FileAvatarCatalog (REQ-209, D-177)', () => {
  const read = async (): Promise<unknown> =>
    JSON.parse(await readFile(join(root, 'avatars.json'), 'utf8'))

  it('REQ-209: add grava no fim; find e list devolvem cópias', async () => {
    const sut = new FileAvatarCatalog(root, [
      { id: 'a', name: 'Alfa', assetId: null },
    ])

    await sut.add({ id: 'lia', name: 'Lia', assetId: 'red.png' })

    expect((await sut.list()).map(({ id }) => id)).toEqual(['a', 'lia'])
    expect(await sut.find('lia')).toEqual({
      id: 'lia',
      name: 'Lia',
      assetId: 'red.png',
    })
    expect(await sut.find('nope')).toBeNull()
    expect(await read()).toEqual([
      { id: 'a', name: 'Alfa', assetId: null },
      { id: 'lia', name: 'Lia', assetId: 'red.png' },
    ])
  })

  it('REQ-209: replace mantém a posição e pode trocar o id', async () => {
    const sut = new FileAvatarCatalog(root, [
      { id: 'a', name: 'Alfa', assetId: null },
      { id: 'b', name: 'Beta', assetId: null },
    ])

    await sut.replace('a', { id: 'c', name: 'Gama', assetId: 'red.png' })

    expect((await sut.list()).map(({ id }) => id)).toEqual(['c', 'b'])
    expect(await read()).toEqual([
      { id: 'c', name: 'Gama', assetId: 'red.png' },
      { id: 'b', name: 'Beta', assetId: null },
    ])
  })

  it('REQ-209: delete remove do arquivo; o arquivo relido dá a mesma galeria', async () => {
    const sut = new FileAvatarCatalog(root, [
      { id: 'a', name: 'Alfa', assetId: null },
      { id: 'b', name: 'Beta', assetId: null },
    ])

    await sut.delete('a')

    const reloaded = await loadAvatars(root)
    expect(reloaded).toEqual({
      ok: true,
      avatars: [{ id: 'b', name: 'Beta', assetId: null }],
    })
  })

  it('REQ-209: gravações simultâneas não se perdem (fila única)', async () => {
    const sut = new FileAvatarCatalog(root, [])

    await Promise.all([
      sut.add({ id: 'a', name: 'A', assetId: null }),
      sut.add({ id: 'b', name: 'B', assetId: null }),
      sut.add({ id: 'c', name: 'C', assetId: null }),
    ])

    expect((await sut.list()).map(({ id }) => id)).toEqual(['a', 'b', 'c'])
    expect(await read()).toHaveLength(3)
  })
})
