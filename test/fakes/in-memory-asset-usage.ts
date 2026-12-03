import {
  AssetUsage,
  type TAssetReferences,
} from '@/domain/catalog/application/repositories/asset-usage'

export class InMemoryAssetUsage extends AssetUsage {
  public inSave = new Set<string>()
  public inContent = new Set<string>()

  async listLinkedCards() {
    return new Map()
  }

  async findReferences(assetId: string): Promise<TAssetReferences> {
    return {
      inSave: this.inSave.has(assetId),
      inContent: this.inContent.has(assetId),
    }
  }
}
