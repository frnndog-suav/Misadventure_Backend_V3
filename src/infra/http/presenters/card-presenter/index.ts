import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'

/**
 * CONTRATO FEAT-04, tipo `Card`, com a arte da FEAT-35 (`CardArt`). Os
 * tipos do domínio espelham o contrato campo a campo (D-23), então a carta
 * sai como está, mais `artAssetId` e `imageUrl` sempre presentes.
 */
export type TCardHttp = TCard & {
  artAssetId: string | null
  imageUrl: string | null
}

export class CardPresenter {
  /** `publicUrl` é `PUBLIC_ASSETS_URL` (sem barra final): o backend monta a URL (REQ-208). */
  static toHTTP(card: TCard, publicUrl: string): TCardHttp {
    const artAssetId = card.artAssetId ?? null
    const art = {
      artAssetId,
      imageUrl: artAssetId === null ? null : `${publicUrl}/${artAssetId}`,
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
