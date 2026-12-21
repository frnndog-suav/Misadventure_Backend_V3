import { describe, expect, it } from 'vitest'

import { checkCatalogIntegrity } from '@/domain/catalog/enterprise/catalog-integrity'
import {
  makeAttributeCard,
  makeClassDefinition,
} from '../../../../../../test/factories/make-card'

/**
 * REQ-271 e REQ-272 (D-217): pontos fortes e fracos da classe. Aqui, a
 * integridade (forma, limites e ordem dos problemas); o formato do Zod fica em
 * `zod-class-input-parser.test.ts`.
 */

const collection = { id: 'fixture', name: 'Coleção', description: '' }
const dexterity = makeAttributeCard({
  id: 'fixture.dexterity-basic',
  name: 'Destreza',
  attributes: ['dexterity'],
})

const check = (override: Record<string, unknown>) =>
  checkCatalogIntegrity({
    collections: [collection],
    cards: [makeAttributeCard(), dexterity],
    classes: [makeClassDefinition(override as never)],
  }).map(({ field, reason }) => ({ field, reason }))

describe('REQ-272: integridade de strengths e weaknesses', () => {
  it('REQ-272: ausentes, vazios, 6 itens e 160 caracteres → sem problemas', () => {
    expect(check({})).toEqual([])
    expect(check({ strengths: [], weaknesses: [] })).toEqual([])
    expect(
      check({
        strengths: ['a', 'b', 'c', 'd', 'e', 'f'],
        weaknesses: ['a'.repeat(160)],
      })
    ).toEqual([])
  })

  it('REQ-272: o limite de 160 conta o texto sem os espaços das pontas', () => {
    expect(check({ strengths: [`  ${'a'.repeat(160)}  `] })).toEqual([])
    expect(check({ strengths: [`  ${'a'.repeat(161)}  `] })).toEqual([
      { field: 'strengths.0', reason: 'textTooLong' },
    ])
  })

  it.each(['strengths', 'weaknesses'])(
    'REQ-272: %s que não é lista → notTextList no próprio campo',
    (field) => {
      for (const value of ['forte', null, 3, { 0: 'a' }]) {
        expect(check({ [field]: value })).toEqual([
          { field, reason: 'notTextList' },
        ])
      }
    }
  )

  it.each(['strengths', 'weaknesses'])(
    'REQ-272: %s com mais de 6 itens → tooManyItems no próprio campo',
    (field) => {
      expect(check({ [field]: Array(7).fill('a') })).toEqual([
        { field, reason: 'tooManyItems' },
      ])
    }
  )

  it('REQ-272: item que não é texto, vazio ou só espaços → emptyText no índice', () => {
    expect(check({ weaknesses: ['a', '   '] })).toEqual([
      { field: 'weaknesses.1', reason: 'emptyText' },
    ])
    expect(check({ strengths: ['', 7, null, 'ok'] })).toEqual([
      { field: 'strengths.0', reason: 'emptyText' },
      { field: 'strengths.1', reason: 'emptyText' },
      { field: 'strengths.2', reason: 'emptyText' },
    ])
  })

  it('REQ-272: item com 161 caracteres → textTooLong no índice', () => {
    expect(check({ strengths: ['a'.repeat(161)] })).toEqual([
      { field: 'strengths.0', reason: 'textTooLong' },
    ])
  })

  it('REQ-272: lista longa com item inválido → o da lista primeiro, depois os dos itens em ordem', () => {
    expect(
      check({
        strengths: ['a', ' ', 'c', 'd', 'e', 'f', 'g'.repeat(161)],
      })
    ).toEqual([
      { field: 'strengths', reason: 'tooManyItems' },
      { field: 'strengths.1', reason: 'emptyText' },
      { field: 'strengths.6', reason: 'textTooLong' },
    ])
  })

  it('REQ-272: os dois campos são conferidos, cada um com o seu caminho', () => {
    expect(check({ strengths: 'x', weaknesses: ['a', ''] })).toEqual([
      { field: 'strengths', reason: 'notTextList' },
      { field: 'weaknesses.1', reason: 'emptyText' },
    ])
  })
})
