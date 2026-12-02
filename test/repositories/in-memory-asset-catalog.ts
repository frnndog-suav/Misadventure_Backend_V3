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

  async save(asset: TAsset): Promise<void> {
    this.items = [...this.items.filter((item) => item.id !== asset.id), asset]
  }

  async delete(id: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== id)
  }
}
