import { AssetStorage } from '@/core/ports/asset-storage'

export class InMemoryAssetStorage extends AssetStorage {
  public files = new Map<string, Uint8Array>()

  async put(id: string, bytes: Uint8Array): Promise<void> {
    this.files.set(id, bytes)
  }

  async get(id: string): Promise<Uint8Array | null> {
    return this.files.get(id) ?? null
  }

  async delete(id: string): Promise<void> {
    this.files.delete(id)
  }

  async exists(id: string): Promise<boolean> {
    return this.files.has(id)
  }
}
