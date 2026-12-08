import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { FileAssetStorage } from './file-asset-storage'

let root: string
let storage: FileAssetStorage

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'asset-storage-'))
  storage = new FileAssetStorage(root)
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('FileAssetStorage (REQ-206, D-168)', () => {
  it('REQ-206: grava em CONTENT_DIR/assets/<id>, criando a pasta', async () => {
    await storage.put('abc.png', Uint8Array.from([1, 2, 3]))

    expect([...(await readFile(join(root, 'assets', 'abc.png')))]).toEqual([
      1, 2, 3,
    ])
    expect(await storage.exists('abc.png')).toBe(true)
  })

  it('REQ-206: get devolve os bytes; id desconhecido devolve null', async () => {
    await storage.put('abc.png', Uint8Array.from([9, 8]))

    expect([...((await storage.get('abc.png')) ?? [])]).toEqual([9, 8])
    expect(await storage.get('nope.png')).toBeNull()
    expect(await storage.exists('nope.png')).toBe(false)
  })

  it('REQ-207: delete remove o arquivo e ignora o que não existe', async () => {
    await storage.put('abc.png', Uint8Array.from([1]))

    await storage.delete('abc.png')
    await storage.delete('abc.png')

    expect(await storage.exists('abc.png')).toBe(false)
  })

  it('REQ-236: a miniatura vai em CONTENT_DIR/assets/thumbs/<id>.webp, criando a pasta', async () => {
    await storage.put('thumbs/abc.png.webp', Uint8Array.from([7]))

    expect([
      ...(await readFile(join(root, 'assets', 'thumbs', 'abc.png.webp'))),
    ]).toEqual([7])
    expect(await storage.exists('thumbs/abc.png.webp')).toBe(true)
    expect([...((await storage.get('thumbs/abc.png.webp')) ?? [])]).toEqual([7])
    await storage.delete('thumbs/abc.png.webp')
    expect(await storage.exists('thumbs/abc.png.webp')).toBe(false)
  })

  it.each([
    'thumbs/../x.png',
    'thumbs/a/b.webp',
    'thumbs/',
    'thumbs/..',
    'other/a.webp',
  ])('REQ-236: id %j fora de thumbs/<arquivo> é recusado', async (id) => {
    await expect(storage.put(id, Uint8Array.from([1]))).rejects.toThrow()
  })

  it.each(['../x.png', 'a/b.png', 'a\\b.png', '', '..'])(
    'REQ-206: id %j (fora da pasta) é recusado',
    async (id) => {
      await expect(storage.put(id, Uint8Array.from([1]))).rejects.toThrow()
      await expect(storage.get(id)).rejects.toThrow()
      await expect(storage.exists(id)).rejects.toThrow()
      await expect(storage.delete(id)).rejects.toThrow()
    }
  )
})
