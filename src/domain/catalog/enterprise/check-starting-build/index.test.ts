import { describe, expect, it } from 'vitest'

import {
  makeAttributeCard,
  makeClassDefinition,
  makeZoneCard,
} from '../../../../../test/factories/make-card'

import { checkStartingBuild } from '.'

const config = { minDeckSize: 60, lockOneEssential: 18, lockTwoEssentials: 10 }

const strength = makeAttributeCard({ id: 'fixture.strength-basic' })
const endurance = makeAttributeCard({
  id: 'fixture.endurance-basic',
  attributes: ['endurance'],
})
const dexterity = makeAttributeCard({
  id: 'fixture.dexterity-basic',
  attributes: ['dexterity'],
})
const exclusive = makeAttributeCard({
  id: 'fixture.strength-exclusive',
  attributeArt: 'exclusive',
})
const warrior = makeClassDefinition({
  essentialAttributes: ['strength', 'endurance'],
})
const cards = [strength, endurance, dexterity, exclusive, makeZoneCard()]

const check = (
  build: { cardId: string; copies: number }[],
  override: Partial<Parameters<typeof checkStartingBuild>[0]> = {}
) =>
  checkStartingBuild({
    build,
    cards,
    classDefinition: warrior,
    config,
    ...override,
  })

describe('checkStartingBuild', () => {
  it('REQ-231: 30 + 30 básicas padrão cumprem tamanho e trava, sem issues', () => {
    const result = check([
      { cardId: 'fixture.strength-basic', copies: 30 },
      { cardId: 'fixture.endurance-basic', copies: 30 },
    ])

    expect(result).toMatchObject({
      buildSize: 60,
      minDeckSize: 60,
      deckLockMet: true,
      lockMinimums: { strength: 10, endurance: 10 },
      issues: [],
    })
  })

  it('REQ-231: classe com 1 essencial usa o mínimo de 1 essencial em lockMinimums', () => {
    const result = check([{ cardId: 'fixture.dexterity-basic', copies: 60 }], {
      classDefinition: makeClassDefinition({
        essentialAttributes: ['dexterity'],
      }),
    })

    expect(result.lockMinimums).toEqual({ dexterity: 18 })
    expect(result.deckLockMet).toBe(true)
  })

  it('REQ-231: 20 + 20 → deckTooSmall, e a trava continua cumprida', () => {
    const result = check([
      { cardId: 'fixture.strength-basic', copies: 20 },
      { cardId: 'fixture.endurance-basic', copies: 20 },
    ])

    expect(result.buildSize).toBe(40)
    expect(result.deckLockMet).toBe(true)
    expect(result.issues).toEqual([
      {
        reason: 'deckTooSmall',
        message: 'A build tem 40 cartas; o mínimo é 60.',
      },
    ])
  })

  it('REQ-231: build sem cumprir a trava → deckLockNotMet', () => {
    const result = check([
      { cardId: 'fixture.strength-basic', copies: 55 },
      { cardId: 'fixture.endurance-basic', copies: 5 },
    ])

    expect(result.deckLockMet).toBe(false)
    expect(result.issues).toEqual([
      {
        reason: 'deckLockNotMet',
        message: 'A build não cumpre a trava da classe.',
      },
    ])
  })

  it('REQ-231: carta exclusiva e carta que não é de atributo → notStandardBasic com cardId', () => {
    const result = check([
      { cardId: 'fixture.strength-basic', copies: 30 },
      { cardId: 'fixture.strength-exclusive', copies: 20 },
      { cardId: makeZoneCard().id, copies: 10 },
    ])

    expect(result.issues).toEqual([
      {
        reason: 'notStandardBasic',
        message: 'A carta fixture.strength-exclusive não é uma básica padrão.',
        cardId: 'fixture.strength-exclusive',
      },
      {
        reason: 'notStandardBasic',
        message: `A carta ${makeZoneCard().id} não é uma básica padrão.`,
        cardId: makeZoneCard().id,
      },
      {
        reason: 'deckLockNotMet',
        message: 'A build não cumpre a trava da classe.',
      },
    ])
  })

  it('REQ-231: ordem das issues unknownCard, notStandardBasic, deckTooSmall, deckLockNotMet', () => {
    const result = check([
      { cardId: 'fixture.strength-exclusive', copies: 1 },
      { cardId: 'fixture.nope', copies: 1 },
    ])

    expect(result.issues.map(({ reason }) => reason)).toEqual([
      'unknownCard',
      'notStandardBasic',
      'deckTooSmall',
      'deckLockNotMet',
    ])
    expect(result.issues[0]).toEqual({
      reason: 'unknownCard',
      message: 'A carta fixture.nope não existe.',
      cardId: 'fixture.nope',
    })
  })

  it('REQ-231: entradas com copies 0 são ignoradas', () => {
    const result = check([
      { cardId: 'fixture.strength-basic', copies: 30 },
      { cardId: 'fixture.endurance-basic', copies: 30 },
      { cardId: 'fixture.nope', copies: 0 },
      { cardId: 'fixture.strength-exclusive', copies: 0 },
    ])

    expect(result.issues).toEqual([])
    expect(result.buildSize).toBe(60)
  })

  it('REQ-231: o mínimo e as travas vêm da config recebida', () => {
    const result = check(
      [
        { cardId: 'fixture.strength-basic', copies: 5 },
        { cardId: 'fixture.endurance-basic', copies: 5 },
      ],
      { config: { minDeckSize: 10, lockOneEssential: 3, lockTwoEssentials: 5 } }
    )

    expect(result).toMatchObject({
      minDeckSize: 10,
      lockMinimums: { strength: 5, endurance: 5 },
      deckLockMet: true,
      issues: [],
    })
  })

  it('REQ-231: standardBasics traz a básica padrão de cada atributo; sem ela, o atributo fica de fora', () => {
    const result = check([])

    expect(result.standardBasics).toEqual({
      strength: 'fixture.strength-basic',
      endurance: 'fixture.endurance-basic',
      dexterity: 'fixture.dexterity-basic',
    })
  })

  it('REQ-231: standardBasics prefere a coleção da classe; sem ela, a de menor id', () => {
    const otherCollection = makeAttributeCard({
      id: 'aaa.strength-basic',
      collectionId: 'aaa',
    })
    const sameCollection = makeAttributeCard({
      id: 'fixture.zzz-strength',
      collectionId: 'fixture',
    })
    const other = makeAttributeCard({
      id: 'bbb.luck-basic',
      collectionId: 'bbb',
      attributes: ['luck'],
    })
    const another = makeAttributeCard({
      id: 'aaa.luck-basic',
      collectionId: 'aaa',
      attributes: ['luck'],
    })

    const result = check([], {
      cards: [otherCollection, sameCollection, other, another, exclusive],
    })

    expect(result.standardBasics).toEqual({
      strength: 'fixture.zzz-strength',
      luck: 'aaa.luck-basic',
    })
  })

  it('REQ-231: carta aprimorada ou sinérgica não é básica padrão em standardBasics', () => {
    const enhanced = makeAttributeCard({
      id: 'fixture.strength-enhanced',
      attributeKind: 'enhanced',
    })

    const result = check([], { cards: [enhanced, exclusive] })

    expect(result.standardBasics).toEqual({})
  })
})
