import { avatars } from '../../../../../test/prepare-feat-50.cjs'
import request from 'supertest'
import { expect, it, vi } from 'vitest'
import { thumbnailId } from '@/core/ports/asset-storage'
import { loadAvatars } from '@/infra/content/file-avatar-catalog'
import { createApp } from '../../../../../test/lab-app'

it('REQ-273: GET /catalog/avatars começa pelos 12 avatares reais', async () => {
  vi.stubEnv('CONTENT_DIR', 'content')
  const app = await createApp(false)
  try {
    await app.listen(0, '127.0.0.1')
    await avatars(await app.getUrl(), true)
    const gallery = await loadAvatars('content')
    if (!gallery.ok) throw new Error('Galeria inválida')
    const { body } = await request(app.getHttpServer())
      .get('/catalog/avatars')
      .expect(200)
    expect(body.length).toBeGreaterThanOrEqual(12)
    expect(gallery.avatars.length).toBeGreaterThanOrEqual(12)
    for (const [index, avatar] of gallery.avatars.slice(0, 12).entries()) {
      if (!avatar.assetId) throw new Error(avatar.id)
      expect(body[index]).toMatchObject({
        ...avatar,
        origin: 'gallery',
        imageUrl: expect.stringContaining('/' + avatar.assetId),
        thumbnailUrl: expect.stringContaining(
          '/' + thumbnailId(avatar.assetId)
        ),
      })
    }
  } finally {
    vi.unstubAllEnvs()
    await app.close()
  }
})
