import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import {
  makeAttributeCard,
  toCardInput,
} from '../../../test/factories/make-card'
import { loadContent } from './load-content'
import { ZodCardInputParser } from './zod-card-input-parser'

const ART = `${'a'.repeat(64)}.png`
const parser = new ZodCardInputParser()
let root: string | null = null

afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true })
  root = null
})

describe('artAssetId no schema das cartas (REQ-208)', () => {
  it('REQ-208: o parser aceita string, null e ausência', () => {
    for (const artAssetId of [ART, null, undefined]) {
      const input = toCardInput(makeAttributeCard({ artAssetId }))
      expect(parser.parse(input).isRight()).toBe(true)
    }
  })

  it('REQ-208: artAssetId vazio ou que não é texto → problema no próprio campo', () => {
    for (const artAssetId of ['', 7]) {
      const input = { ...toCardInput(makeAttributeCard()), artAssetId }
      const result = parser.parse(input)
      expect(result.isLeft()).toBe(true)
      expect(result.isLeft() && result.value[0]?.path).toBe('artAssetId')
    }
  })
})

describe('loadContent confere artAssetId contra assets.json (REQ-208, REQ-11)', () => {
  async function prepare(assetsJson: string | null): Promise<string> {
    root = await mkdtemp(join(tmpdir(), 'card-art-'))
    await cp('test/fixtures/content', root, { recursive: true })
    const file = join(root, 'fixture', 'attribute.json')
    const cards = JSON.parse(await readFile(file, 'utf8')) as Record<
      string,
      unknown
    >[]
    cards[0] = { ...cards[0], artAssetId: ART }
    await writeFile(file, JSON.stringify(cards))
    if (assetsJson !== null) {
      await writeFile(join(root, 'assets.json'), assetsJson)
    }
    return root
  }

  it('REQ-208: asset existe no assets.json → conteúdo válido', async () => {
    const dir = await prepare(
      JSON.stringify([
        { id: ART, contentType: 'image/png', bytes: 1, width: 1, height: 1 },
      ])
    )
    expect((await loadContent(dir)).ok).toBe(true)
  })

  it('REQ-208: asset ausente (sem assets.json) → problema em artAssetId, com o arquivo', async () => {
    const dir = await prepare(null)
    const result = await loadContent(dir)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.problems).toEqual([
      expect.objectContaining({
        field: 'artAssetId',
        message: 'Imagem não encontrada.',
        file: expect.stringContaining('attribute.json'),
      }),
    ])
  })
})

describe('REQ-219: entrada de arte exclusiva', () => {
  it('preserva a classificação explícita sem vínculo no rascunho', () => {
    const input = {
      ...toCardInput(makeAttributeCard()),
      attributeArt: 'exclusive',
    }
    expect(parser.parse(input)).toMatchObject({
      value: { attributeArt: 'exclusive' },
    })
  })
})
