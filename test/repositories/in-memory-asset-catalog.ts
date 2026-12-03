import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import type { TAsset } from '@/domain/catalog/enterprise/asset-header'

export class InMemoryAssetCatalog extends AssetCatalog {
  public items: TAsset[] = []

  async list(): Promise<TAsset[]> {
    return [...this.items].sort((a, b) => a.id.localeCompare(b.id))
  }

  async find(id: string): Promise<TAsset | null> {
    return this.items.find((item) => item.id === id) ?? null
  }

  async save(asset: TAsset): Promise<TAsset> {
    const existing = this.items.find((item) => item.id === asset.id)
    if (existing) return existing
    this.items.push(asset)
    return asset
  }

  async updateNickname(
    id: string,
    nickname: string | null
  ): Promise<TAsset | null> {
    const asset = this.items.find((item) => item.id === id)
    if (!asset) return null
    const updated = { ...asset, nickname }
    this.items = this.items.map((item) => (item.id === id ? updated : item))
    return updated
  }

  async delete(id: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== id)
  }
}
