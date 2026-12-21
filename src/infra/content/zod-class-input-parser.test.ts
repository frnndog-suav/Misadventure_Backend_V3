import { describe, expect, it } from 'vitest'

import { ZodClassInputParser } from './zod-class-input-parser'

const MAGE = {
  playerClass: 'mage',
  name: 'Mago',
  essentialAttributes: ['intelligence', 'spirit'],
  baseModifiers: {
    attack: 4,
    defense: 2,
    accuracy: 50,
    evasion: 20,
    celerity: 10,
    piercing: 0,
    reflection: 0,
  },
  starterDeck: [{ cardId: 'fixture.strength-basic', copies: 60 }],
}

describe('ZodClassInputParser', () => {
  const parser = new ZodClassInputParser()

  it('REQ-38: aceita um ClassInput no formato', () => {
    const result = parser.parse(MAGE)
    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual({
      ...MAGE,
      specializations: [],
      strengths: [],
      weaknesses: [],
    })
  })

  it('REQ-38: corpo não objeto → path ""', () => {
    expect(parser.parse([]).value).toEqual([
      { path: '', reason: 'notAnObject' },
    ])
  })

  it('REQ-38: campo desconhecido e formato errado, com pontos e índices', () => {
    const result = parser.parse({
      ...MAGE,
      collectionId: 'x',
      playerClass: 'paladino',
      starterDeck: [{ cardId: 'a', copies: '2' }],
    })
    expect(result.isLeft()).toBe(true)
    const paths = (result.value as { path: string; reason: string }[]).map(
      ({ path, reason }) => `${path}:${reason}`
    )
    expect(paths).toEqual(
      expect.arrayContaining([
        'collectionId:unknownField',
        'playerClass:invalidFormat',
        'starterDeck.0.copies:invalidFormat',
      ])
    )
  })

  const AFFINITY = {
    strength: 'low',
    dexterity: 'low',
    endurance: 'low',
    intelligence: 'essential',
    wisdom: 'medium',
    charisma: 'low',
    spirit: 'essential',
    sanity: 'high',
    luck: 'low',
  }

  it('REQ-229: aceita descrição, texto, afinidade e arte; ausentes ficam ausentes', () => {
    const presentation = {
      description: 'Conjura à distância.',
      flavorText: null,
      attributeAffinity: AFFINITY,
      artAssetId: 'a.png',
    }
    expect(parser.parse({ ...MAGE, ...presentation }).value).toEqual({
      ...MAGE,
      ...presentation,
      specializations: [],
      strengths: [],
      weaknesses: [],
    })
    expect(parser.parse(MAGE).value).not.toHaveProperty('attributeAffinity')
  })

  it('REQ-229: afinidade sem um dos 9 atributos ou com nível desconhecido → CONTENT_INVALID no campo', () => {
    const { luck, ...missing } = AFFINITY
    void luck
    const result = parser.parse({
      ...MAGE,
      attributeAffinity: { ...missing, sanity: 'huge' },
    })
    expect(result.isLeft()).toBe(true)
    const paths = (result.value as { path: string }[]).map(({ path }) => path)
    expect(paths).toEqual(
      expect.arrayContaining([
        'attributeAffinity.luck',
        'attributeAffinity.sanity',
      ])
    )
  })

  it('REQ-229: especialização aceita description e flavorText', () => {
    const option = {
      id: 'a',
      name: 'A',
      additionalAttributes: [],
      reinforcedAttributes: [],
      effects: [],
      description: 'Texto.',
      flavorText: 'Ambientação.',
    }
    expect(parser.parse({ ...MAGE, specializations: [option] }).isRight()).toBe(
      true
    )
  })

  it('REQ-272: strengths e weaknesses ausentes ficam `[]`', () => {
    expect(parser.parse(MAGE).value).toMatchObject({
      strengths: [],
      weaknesses: [],
    })
  })

  it('REQ-272: aparo dos espaços das pontas de cada item, na ordem', () => {
    expect(
      parser.parse({
        ...MAGE,
        strengths: ['  Resistente.  ', 'Rápido.'],
        weaknesses: ['\tFrágil.\n'],
      }).value
    ).toMatchObject({
      strengths: ['Resistente.', 'Rápido.'],
      weaknesses: ['Frágil.'],
    })
  })

  it('REQ-272: forma e limites passam intactos para a integridade (D-217 b)', () => {
    const result = parser.parse({
      ...MAGE,
      strengths: 'forte',
      weaknesses: ['a', 7, '   '],
    })
    expect(result.isRight()).toBe(true)
    expect(result.value).toMatchObject({
      strengths: 'forte',
      weaknesses: ['a', 7, ''],
    })
  })

  it('REQ-228: imageUrl (só da resposta) é ignorada', () => {
    expect(parser.parse({ ...MAGE, imageUrl: 'http://x/a.png' }).value).toEqual(
      { ...MAGE, specializations: [], strengths: [], weaknesses: [] }
    )
  })

  it('REQ-237: thumbnailUrl (só da resposta) é ignorada', () => {
    const body = { ...MAGE, thumbnailUrl: 'http://x/thumbs/a.png.webp' }

    expect(parser.parse(body).value).toEqual({
      ...MAGE,
      specializations: [],
      strengths: [],
      weaknesses: [],
    })
  })
})
