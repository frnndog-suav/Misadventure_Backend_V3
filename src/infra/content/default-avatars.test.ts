import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { thumbnailId } from '@/core/ports/asset-storage'
import { loadAssets } from '../assets/file-asset-catalog'
import { loadAvatars } from './file-avatar-catalog'

it('REQ-273/274: galeria real ordenada, com imagens e sem fixtures', async () => {
  const gallery = await loadAvatars('content')
  const catalog = await loadAssets('content')
  if (!gallery.ok || !catalog.ok) throw new Error('Catálogo inválido')

  const defaults = gallery.avatars.slice(0, 12)
  expect(defaults.map(({ id, name }) => [id, name])).toEqual([
    ['alquimista', 'Alquimista'],
    ['artifice', 'Artífice'],
    ['bardo', 'Bardo'],
    ['bruxo', 'Bruxo'],
    ['clerigo', 'Clérigo'],
    ['druida', 'Druida'],
    ['feiticeira', 'Feiticeira'],
    ['guerreiro', 'Guerreiro'],
    ['ladino', 'Ladino'],
    ['mago', 'Mago'],
    ['monge', 'Monge'],
    ['patrulheiro', 'Patrulheiro'],
  ])
  expect(gallery.avatars.some(({ id }) => id.startsWith('test-'))).toBe(false)
  expect(new Set(defaults.map(({ assetId }) => assetId)).size).toBe(12)
  for (const { id, assetId } of defaults) {
    if (!assetId) throw new Error(id)
    const bytes = await readFile(join('content/assets', assetId))
    expect(assetId).toBe(
      createHash('sha256').update(bytes).digest('hex') + '.webp'
    )
    expect(catalog.assets).toContainEqual(
      expect.objectContaining({ id: assetId, bytes: bytes.length })
    )
    const thumb = await readFile(join('content/assets', thumbnailId(assetId)))
    expect(thumb.length).toBeGreaterThan(0)
  }
})
