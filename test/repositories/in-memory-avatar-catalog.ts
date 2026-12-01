import {
  AvatarCatalog,
  type TAvatarOption,
} from '@/domain/catalog/application/repositories/avatar-catalog'

export class InMemoryAvatarCatalog extends AvatarCatalog {
  public items: TAvatarOption[] = [
    { id: 'test-avatar-a', name: 'Avatar A' },
    { id: 'test-avatar-b', name: 'Avatar B' },
  ]

  async list(): Promise<TAvatarOption[]> {
    return this.items
  }
}
