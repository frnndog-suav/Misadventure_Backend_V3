import { describe, expect, it } from 'vitest'

import { parseAvatarInput } from '.'

const ASSETS = new Set(['red.png'])

describe('parseAvatarInput (REQ-209)', () => {
  it('REQ-209: corpo válido → avatar com o nome sem espaços nas pontas', () => {
    const result = parseAvatarInput(
      { id: 'lia', name: '  Lia ', assetId: 'red.png' },
      ASSETS
    )
    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({
      id: 'lia',
      name: 'Lia',
      assetId: 'red.png',
    })
  })

  it('REQ-209: corpo que não é objeto → notAnObject', () => {
    for (const raw of [null, [], 'x', 3]) {
      const result = parseAvatarInput(raw, ASSETS)
      expect(result.isLeft()).toBe(true)
      expect(result.value).toEqual([{ path: '', reason: 'notAnObject' }])
    }
  })

  it('REQ-209: todos os problemas juntos, na ordem id, name, assetId', () => {
    const result = parseAvatarInput(
      { id: 'Lia Nova', name: ' ', assetId: 'nope.png' },
      ASSETS
    )
    expect(result.value).toEqual([
      { path: 'id', reason: 'invalidIdFormat' },
      { path: 'name', reason: 'required' },
      { path: 'assetId', reason: 'assetNotFound' },
    ])
  })

  it('REQ-209: campos ausentes ou de outro tipo', () => {
    const result = parseAvatarInput({ id: 3, name: 4 }, ASSETS)
    expect(result.value).toEqual([
      { path: 'id', reason: 'invalidIdFormat' },
      { path: 'name', reason: 'required' },
      { path: 'assetId', reason: 'required' },
    ])
  })

  it('REQ-209: campo desconhecido (inclusive imageUrl) → unknownField', () => {
    const result = parseAvatarInput(
      { id: 'lia', name: 'Lia', assetId: 'red.png', imageUrl: 'x' },
      ASSETS
    )
    expect(result.value).toEqual([{ path: 'imageUrl', reason: 'unknownField' }])
  })
})
