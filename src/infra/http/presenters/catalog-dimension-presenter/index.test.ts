import { expect, it } from 'vitest'

import { makeDimensionCard } from '../../../../../test/factories/make-card'
import {
  fakeAssetUrls,
  URL_BASE,
} from '../../../../../test/fakes/fake-asset-urls'

import { CatalogDimensionPresenter } from '.'

it('REQ-299: dimensão com arte traz a imagem e a miniatura', () => {
  const dimension = { ...makeDimensionCard(), artAssetId: 'arte' }

  expect(
    CatalogDimensionPresenter.toHTTP(
      { dimension, collectionName: 'X' },
      fakeAssetUrls()
    )
  ).toMatchObject({
    imageUrl: `${URL_BASE}/arte`,
    thumbnailUrl: `${URL_BASE}/thumbs/arte.webp`,
  })
})
