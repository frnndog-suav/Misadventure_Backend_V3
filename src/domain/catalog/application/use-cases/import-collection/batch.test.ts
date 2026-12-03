import { expect, it } from 'vitest'
import { ContentInvalidError } from '../_errors/content-invalid-error'
import { parseImportBatch } from './batch-request'

it('REQ-216: conta inclusive cartas e coleções inválidas', () => {
  const result = parseImportBatch({
    formatVersion: 1,
    mode: 'collections',
    collections: [
      null,
      { cards: 'inválido' },
      { cards: Array(501).fill(null) },
    ],
  })
  expect(result.value).toEqual(
    new ContentInvalidError([{ path: 'collections', reason: 'invalidFormat' }])
  )
})

it('REQ-216: cards de outro tipo não contribui para o total', () => {
  const collections = [null, { cards: {} }, { cards: Array(500).fill(null) }]
  expect(
    parseImportBatch({
      formatVersion: 1,
      mode: 'collections',
      collections,
    }).isRight()
  ).toBe(true)
})
