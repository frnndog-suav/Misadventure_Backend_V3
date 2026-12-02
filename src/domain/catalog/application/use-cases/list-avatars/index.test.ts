import { describe, expect, it } from 'vitest'

import { InMemoryAvatarCatalog } from '../../../../../../test/repositories/in-memory-avatar-catalog'
import { ListAvatarsUseCase } from '.'

describe('ListAvatarsUseCase', () => {
  it('REQ-201: devolve a galeria na ordem do catálogo', async () => {
    const catalog = new InMemoryAvatarCatalog()
    catalog.items = [
      { id: 'b', name: 'Beta', assetId: null },
      { id: 'a', name: 'Alfa', assetId: 'red.png' },
    ]
    const result = await new ListAvatarsUseCase(catalog).execute()
    expect(result.isRight()).toBe(true)
    expect(result.value.avatars).toEqual(catalog.items)
  })

  it('REQ-201: galeria vazia', async () => {
    const catalog = new InMemoryAvatarCatalog()
    catalog.items = []
    const result = await new ListAvatarsUseCase(catalog).execute()
    expect(result.value.avatars).toEqual([])
  })
})
