import { describe, expect, it } from 'vitest'

import { AvatarCatalog } from '../../repositories/avatar-catalog'
import { ListAvatarsUseCase } from '.'

class InMemoryAvatarCatalog extends AvatarCatalog {
  constructor(private readonly items: { id: string; name: string }[]) {
    super()
  }
  async list() {
    return this.items
  }
}

describe('ListAvatarsUseCase', () => {
  it('REQ-201: devolve a galeria na ordem do catálogo', async () => {
    const items = [
      { id: 'b', name: 'Beta' },
      { id: 'a', name: 'Alfa' },
    ]
    const result = await new ListAvatarsUseCase(
      new InMemoryAvatarCatalog(items)
    ).execute()
    expect(result.isRight()).toBe(true)
    expect(result.value.avatars).toEqual(items)
  })

  it('REQ-201: galeria vazia', async () => {
    const result = await new ListAvatarsUseCase(
      new InMemoryAvatarCatalog([])
    ).execute()
    expect(result.value.avatars).toEqual([])
  })
})
