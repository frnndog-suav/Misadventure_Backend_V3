import { describe, expect, it } from 'vitest'

import { makeAttributeCard } from '../../../../../test/factories/make-card'
import {
  fakeAssetUrls,
  URL_BASE,
} from '../../../../../test/fakes/fake-asset-urls'
import { EditorCardPresenter } from '../editor-card-presenter'
import { CardPresenter } from '.'

const urls = fakeAssetUrls()
const ART = `${'a'.repeat(64)}.png`

describe('CardPresenter (REQ-208)', () => {
  it('REQ-208: carta com arte → artAssetId e imageUrl = URL pública + / + id', () => {
    const http = CardPresenter.toHTTP(
      makeAttributeCard({ artAssetId: ART }),
      urls
    )
    expect(http).toMatchObject({
      artAssetId: ART,
      imageUrl: `${URL_BASE}/${ART}`,
    })
  })

  it('REQ-208: carta sem arte (null ou ausente) → artAssetId null e imageUrl null', () => {
    for (const card of [
      makeAttributeCard({ artAssetId: null }),
      makeAttributeCard(),
    ]) {
      expect(CardPresenter.toHTTP(card, urls)).toMatchObject({
        artAssetId: null,
        imageUrl: null,
      })
    }
  })

  it('REQ-208: o editor devolve a carta com imageUrl', () => {
    const http = EditorCardPresenter.toHTTP(
      { status: 'draft', card: makeAttributeCard({ artAssetId: ART }) },
      urls
    )
    expect(http.card).toMatchObject({ imageUrl: `${URL_BASE}/${ART}` })
  })
})

describe('REQ-219 e REQ-224: classificação de arte', () => {
  it.each([
    [{}, 'standard', null],
    [{ artAssetId: ART }, 'exclusive', ART],
    [{ attributeKind: 'synergy' }, 'exclusive', null],
    [{ attributeKind: 'enhanced' }, 'exclusive', null],
    [{ attributeArt: 'exclusive' }, 'exclusive', null],
  ] as const)(
    'classifica %j independentemente da URL',
    (fields, attributeArt, artAssetId) => {
      const card = makeAttributeCard(fields)
      expect(CardPresenter.toHTTP(card, urls)).toMatchObject({
        id: card.id,
        attributeArt,
        artAssetId,
        imageUrl: artAssetId === null ? null : `${URL_BASE}/${artAssetId}`,
      })
    }
  )

  it('REQ-219: mantém o vínculo e a classificação da arte exclusiva', () => {
    expect(
      CardPresenter.toHTTP(makeAttributeCard({ artAssetId: ART }), urls)
    ).toMatchObject({ attributeArt: 'exclusive', artAssetId: ART })
  })

  it('REQ-237: carta com arte → thumbnailUrl da miniatura; sem arte → null', () => {
    const withArt = CardPresenter.toHTTP(
      makeAttributeCard({ artAssetId: ART }),
      urls
    )
    const withoutArt = CardPresenter.toHTTP(makeAttributeCard(), urls)

    expect(withArt).toMatchObject({
      thumbnailUrl: `${URL_BASE}/thumbs/${ART}.webp`,
    })
    expect(withoutArt).toMatchObject({ imageUrl: null, thumbnailUrl: null })
  })

  it('REQ-238: sem a miniatura gerada, thumbnailUrl repete imageUrl', () => {
    const http = CardPresenter.toHTTP(
      makeAttributeCard({ artAssetId: ART }),
      fakeAssetUrls(false)
    )

    expect(http.thumbnailUrl).toBe(http.imageUrl)
  })

  it('REQ-237: o editor também devolve thumbnailUrl', () => {
    const http = EditorCardPresenter.toHTTP(
      { status: 'draft', card: makeAttributeCard({ artAssetId: ART }) },
      urls
    )

    expect(http.card).toMatchObject({
      thumbnailUrl: `${URL_BASE}/thumbs/${ART}.webp`,
    })
  })
})
