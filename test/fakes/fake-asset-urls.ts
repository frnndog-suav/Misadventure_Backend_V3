import type { TAssetUrls } from '@/infra/assets/asset-urls'

export const URL_BASE = 'http://localhost:8080/assets'

/**
 * URLs de mentira para os testes dos presenters: `thumbnail` aponta para
 * `thumbs/<id>.webp`, ou repete `image` quando `withThumbnails` é falso (REQ-238).
 */
export const fakeAssetUrls = (withThumbnails = true): TAssetUrls => ({
  image: (id) => `${URL_BASE}/${id}`,
  thumbnail: (id) =>
    withThumbnails ? `${URL_BASE}/thumbs/${id}.webp` : `${URL_BASE}/${id}`,
})
