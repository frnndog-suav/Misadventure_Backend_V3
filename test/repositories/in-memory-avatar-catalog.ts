import {
  AvatarCatalog,
  type TAvatarOption,
} from '@/domain/catalog/application/repositories/avatar-catalog'

export class InMemoryAvatarCatalog extends AvatarCatalog {
  public items: TAvatarOption[] = [
    { id: 'test-avatar-a', name: 'Avatar A', assetId: null },
    { id: 'test-avatar-b', name: 'Avatar B', assetId: null },
  ]

  async list(): Promise<TAvatarOption[]> {
    return this.items.map((item) => ({ ...item }))
  }

  async find(id: string): Promise<TAvatarOption | null> {
    const item = this.items.find((avatar) => avatar.id === id)
    return item ? { ...item } : null
  }

  async add(avatar: TAvatarOption): Promise<void> {
    this.items = [...this.items, { ...avatar }]
  }

  async replace(currentId: string, avatar: TAvatarOption): Promise<void> {
    this.items = this.items.map((item) =>
      item.id === currentId ? { ...avatar } : item
    )
  }

  async delete(id: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== id)
  }
}
