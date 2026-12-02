import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import {
  AssetUsage,
  type TAssetReferences,
} from '@/domain/catalog/application/repositories/asset-usage'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { loadAllCards } from '@/domain/catalog/application/use-cases/_shared/all-cards'

/**
 * Onde um asset é citado (REQ-207, D-174 b): cartas de qualquer status e
 * coleção (`inContent`); carta citada que está em uso por algum save
 * (`inSave`). Galeria de avatares e avatares de membros entram na T-148.
 */
export class ContentAssetUsage extends AssetUsage {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly partiesRepository: PartiesRepository
  ) {
    super()
  }

  async findReferences(assetId: string): Promise<TAssetReferences> {
    const citing = (await loadAllCards(this.contentStore)).filter(
      ({ card }) => card.artAssetId === assetId
    )
    if (citing.length === 0) return { inSave: false, inContent: false }

    const { cardIds } = await this.partiesRepository.findContentInUse()
    return {
      inSave: citing.some(({ card }) => cardIds.has(card.id)),
      inContent: true,
    }
  }
}
