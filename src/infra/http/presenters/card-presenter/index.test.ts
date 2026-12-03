import { describe, expect, it } from 'vitest'

import { makeAttributeCard } from '../../../../../test/factories/make-card'
import { EditorCardPresenter } from '../editor-card-presenter'
import { CardPresenter } from '.'

const URL_BASE = 'http://localhost:8080/assets'
const ART = `${'a'.repeat(64)}.png`

describe('CardPresenter (REQ-208)', () => {
  it('REQ-208: carta com arte → artAssetId e imageUrl = URL pública + / + id', () => {
    const http = CardPresenter.toHTTP(
      makeAttributeCard({ artAssetId: ART }),
      URL_BASE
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
      expect(CardPresenter.toHTTP(card, URL_BASE)).toMatchObject({
        artAssetId: null,
        imageUrl: null,
      })
    }
  })

  it('REQ-208: o editor devolve a carta com imageUrl', () => {
    const http = EditorCardPresenter.toHTTP(
      { status: 'draft', card: makeAttributeCard({ artAssetId: ART }) },
      URL_BASE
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
      expect(CardPresenter.toHTTP(card, URL_BASE)).toMatchObject({
        id: card.id,
        attributeArt,
        artAssetId,
        imageUrl: artAssetId === null ? null : `${URL_BASE}/${artAssetId}`,
      })
    }
  )

  it('REQ-219: mantém o vínculo e a classificação quando a URL pública está ausente', () => {
    expect(
      CardPresenter.toHTTP(makeAttributeCard({ artAssetId: ART }), '')
    ).toMatchObject({
      attributeArt: 'exclusive',
      artAssetId: ART,
      imageUrl: null,
    })
  })
})
