import { beforeEach, describe, expect, it } from 'vitest'

import { InMemoryAssetUsage } from '../../../../../../test/fakes/in-memory-asset-usage'
import { InMemoryAssetCatalog } from '../../../../../../test/repositories/in-memory-asset-catalog'

import { ListAssetsUseCase } from '.'

describe('ListAssetsUseCase', () => {
  let catalog: InMemoryAssetCatalog
  let sut: ListAssetsUseCase

  beforeEach(() => {
    catalog = new InMemoryAssetCatalog()
    sut = new ListAssetsUseCase(catalog, new InMemoryAssetUsage())
  })

  it('REQ-207: lista todos em ordem de id', async () => {
    const base = {
      nickname: null,
      originAlias: null,
      originId: null,
      contentType: 'image/png',
      bytes: 10,
      width: 1,
      height: 1,
    } as const
    catalog.items = [
      { ...base, id: 'b.png' },
      { ...base, id: 'a.png' },
    ]

    const result = await sut.execute()

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.assets.map(({ id }) => id)).toEqual(['a.png', 'b.png'])
  })

  it('REQ-207: sem assets → lista vazia', async () => {
    const result = await sut.execute()

    if (result.isLeft()) throw new Error('esperava sucesso')
    expect(result.value.assets).toEqual([])
  })
})
