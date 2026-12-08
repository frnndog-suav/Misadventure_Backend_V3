import { describe, expect, it } from 'vitest'

import { parseBuild, parseBuildCheckBody } from '.'

const fields = (result: ReturnType<typeof parseBuild>) =>
  result.isLeft() ? result.value : null

describe('parseBuild', () => {
  it('REQ-231: build válida volta como veio, inclusive com copies 0', () => {
    const result = parseBuild([
      { cardId: 'fixture.strength-basic', copies: 30 },
      { cardId: 'fixture.endurance-basic', copies: 0 },
    ])

    expect(result.isRight() && result.value).toEqual([
      { cardId: 'fixture.strength-basic', copies: 30 },
      { cardId: 'fixture.endurance-basic', copies: 0 },
    ])
  })

  it('REQ-231: build vazia é válida', () => {
    expect(parseBuild([]).isRight()).toBe(true)
  })

  it('REQ-231: ausente → required em build; não lista → notArray', () => {
    expect(fields(parseBuild(undefined))).toEqual([
      { field: 'build', reason: 'required' },
    ])
    expect(fields(parseBuild(3))).toEqual([
      { field: 'build', reason: 'notArray' },
    ])
    expect(fields(parseBuild(null))).toEqual([
      { field: 'build', reason: 'notArray' },
    ])
  })

  it('REQ-231: item que não é objeto → invalidItem em build.N', () => {
    expect(fields(parseBuild(['x', null, []]))).toEqual([
      { field: 'build.0', reason: 'invalidItem' },
      { field: 'build.1', reason: 'invalidItem' },
      { field: 'build.2', reason: 'invalidItem' },
    ])
  })

  it('REQ-231: cardId ausente → required; não texto → notString (build.N.cardId)', () => {
    expect(
      fields(parseBuild([{ copies: 1 }, { cardId: 7, copies: 1 }]))
    ).toEqual([
      { field: 'build.0.cardId', reason: 'required' },
      { field: 'build.1.cardId', reason: 'notString' },
    ])
  })

  it('REQ-231: copies ausente → required; negativo, fracionário ou texto → notNonNegativeInteger', () => {
    expect(
      fields(
        parseBuild([
          { cardId: 'a' },
          { cardId: 'b', copies: -1 },
          { cardId: 'c', copies: 1.5 },
          { cardId: 'd', copies: '3' },
        ])
      )
    ).toEqual([
      { field: 'build.0.copies', reason: 'required' },
      { field: 'build.1.copies', reason: 'notNonNegativeInteger' },
      { field: 'build.2.copies', reason: 'notNonNegativeInteger' },
      { field: 'build.3.copies', reason: 'notNonNegativeInteger' },
    ])
  })

  it('REQ-231: cardId repetido → duplicateCard na repetição; chave extra → unknownKey', () => {
    expect(
      fields(
        parseBuild([
          { cardId: 'a', copies: 1 },
          { cardId: 'a', copies: 2 },
          { cardId: 'b', copies: 1, extra: true },
        ])
      )
    ).toEqual([
      { field: 'build.1.cardId', reason: 'duplicateCard' },
      { field: 'build.2.extra', reason: 'unknownKey' },
    ])
  })

  it('REQ-231: junta todos os problemas, na ordem dos itens', () => {
    expect(fields(parseBuild([{ cardId: 1, copies: -1 }, 'x']))).toEqual([
      { field: 'build.0.cardId', reason: 'notString' },
      { field: 'build.0.copies', reason: 'notNonNegativeInteger' },
      { field: 'build.1', reason: 'invalidItem' },
    ])
  })
})

describe('parseBuildCheckBody', () => {
  it('REQ-231: corpo que não é objeto → invalidBody com field null', () => {
    for (const body of [undefined, null, 'x', [], 3]) {
      const result = parseBuildCheckBody(body)
      expect(result.isLeft() && result.value).toEqual([
        { field: null, reason: 'invalidBody' },
      ])
    }
  })

  it('REQ-231: devolve a build do corpo; chave desconhecida → unknownKey no nome da chave', () => {
    expect(
      parseBuildCheckBody({ build: [{ cardId: 'a', copies: 1 }] }).isRight()
    ).toBe(true)

    const result = parseBuildCheckBody({ build: [], extra: 1 })
    expect(result.isLeft() && result.value).toEqual([
      { field: 'extra', reason: 'unknownKey' },
    ])
  })

  it('REQ-231: { build: 3 } → notArray em build', () => {
    const result = parseBuildCheckBody({ build: 3 })
    expect(result.isLeft() && result.value).toEqual([
      { field: 'build', reason: 'notArray' },
    ])
  })
})
