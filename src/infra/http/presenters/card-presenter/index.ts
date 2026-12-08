import type { TAssetUrls } from '@/infra/assets/asset-urls'
import {
  classifyAttributeArt,
  type TCard,
} from '@/domain/catalog/enterprise/value-objects/card'

/**
 * CONTRATO FEAT-04, tipo `Card`, com a arte da FEAT-35 (`CardArt`). Os
 * tipos do domínio espelham o contrato campo a campo (D-23), então a carta
 * sai como está, mais `artAssetId` e `imageUrl` sempre presentes.
 */
export type TCardHttp = TCard & {
  artAssetId: string | null
  imageUrl: string | null
  thumbnailUrl: string | null
}

export class CardPresenter {
  /** `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`: o backend monta a URL (REQ-208, REQ-237). */
  static toHTTP(card: TCard, urls: TAssetUrls): TCardHttp {
    if (card.type === 'attribute') {
      const attributeArt = classifyAttributeArt(card)
      if (attributeArt === 'standard')
        return {
          ...card,
          attributeArt,
          artAssetId: null,
          imageUrl: null,
          thumbnailUrl: null,
        }

      const artAssetId = card.artAssetId ?? null
      return {
        ...card,
        attributeArt,
        artAssetId,
        imageUrl: artAssetId ? urls.image(artAssetId) : null,
        thumbnailUrl: artAssetId ? urls.thumbnail(artAssetId) : null,
      }
    }
    const artAssetId = card.artAssetId ?? null
    const art = {
      artAssetId,
      imageUrl: artAssetId === null ? null : urls.image(artAssetId),
      thumbnailUrl: artAssetId === null ? null : urls.thumbnail(artAssetId),
    }
    if (card.type === 'zone')
      return { ...card, questDeck: card.questDeck ?? [], ...art }
    if (card.type === 'item')
      return { ...card, completionItem: card.completionItem ?? false, ...art }
    if (card.type === 'dimension')
      return { ...card, completion: card.completion ?? null, ...art }
    return { ...card, ...art }
  }
}
