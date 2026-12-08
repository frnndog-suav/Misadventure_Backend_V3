import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { AssetUrls } from './asset-urls'

const BASE = 'http://localhost:8080/assets'
let root: string
let urls: AssetUrls

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'asset-urls-'))
  urls = new AssetUrls(BASE, root)
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('AssetUrls (REQ-237, REQ-238)', () => {
  it('REQ-237: image = URL pública + / + id', () => {
    expect(urls.image('abc.png')).toBe(`${BASE}/abc.png`)
  })

  it('REQ-237: com a miniatura gravada, thumbnail = URL pública + /thumbs/ + id + .webp', async () => {
    await mkdir(join(root, 'assets', 'thumbs'), { recursive: true })
    await writeFile(join(root, 'assets', 'thumbs', 'abc.png.webp'), 'x')

    expect(urls.thumbnail('abc.png')).toBe(`${BASE}/thumbs/abc.png.webp`)
  })

  it('REQ-238: sem a miniatura, thumbnail repete a URL da imagem', () => {
    expect(urls.thumbnail('abc.png')).toBe(`${BASE}/abc.png`)
  })

  it('REQ-238: a miniatura criada depois (script) vale na chamada seguinte, sem reiniciar', async () => {
    expect(urls.thumbnail('abc.png')).toBe(`${BASE}/abc.png`)
    await mkdir(join(root, 'assets', 'thumbs'), { recursive: true })
    await writeFile(join(root, 'assets', 'thumbs', 'abc.png.webp'), 'x')

    expect(urls.thumbnail('abc.png')).toBe(`${BASE}/thumbs/abc.png.webp`)
  })
})
