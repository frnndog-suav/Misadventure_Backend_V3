import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import {
  AssetUsage,
  type TAssetLinkedCard,
  type TAssetReferences,
} from '@/domain/catalog/application/repositories/asset-usage'
import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { loadAllCards } from '@/domain/catalog/application/use-cases/_shared/all-cards'

/**
 * Onde um asset é citado (REQ-207, D-174 b): cartas de qualquer status e
 * coleção (`inContent`); carta citada que está em uso por algum save
 * (`inSave`). Avatar da galeria que cita a imagem conta como `inContent`; se
 * algum save escolheu esse avatar, também como `inSave` (REQ-209, D-177).
 */
export class ContentAssetUsage extends AssetUsage {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly partiesRepository: PartiesRepository,
    private readonly avatarCatalog: AvatarCatalog
  ) {
    super()
  }

  async listLinkedCards(): Promise<ReadonlyMap<string, TAssetLinkedCard[]>> {
    const cards = await loadAllCards(this.contentStore)
    const byAsset = new Map<string, TAssetLinkedCard[]>()
    for (const { card } of cards) {
      if (!card.artAssetId) continue
      const linked = byAsset.get(card.artAssetId) ?? []
      linked.push({
        cardId: card.id,
        name: 'name' in card ? card.name : card.title,
      })
      byAsset.set(card.artAssetId, linked)
    }
    for (const linked of byAsset.values()) {
      linked.sort((a, b) =>
        a.cardId < b.cardId ? -1 : a.cardId > b.cardId ? 1 : 0
      )
    }
    return byAsset
  }

  async findReferences(assetId: string): Promise<TAssetReferences> {
    const citingCards = (await loadAllCards(this.contentStore)).filter(
      ({ card }) => card.artAssetId === assetId
    )
    const citingAvatars = (await this.avatarCatalog.list()).filter(
      (avatar) => avatar.assetId === assetId
    )
    if (citingCards.length === 0 && citingAvatars.length === 0) {
      return { inSave: false, inContent: false }
    }

    const { cardIds, avatarIds } =
      await this.partiesRepository.findContentInUse()
    return {
      inSave:
        citingCards.some(({ card }) => cardIds.has(card.id)) ||
        citingAvatars.some(({ id }) => avatarIds.has(id)),
      inContent: true,
    }
  }
}
