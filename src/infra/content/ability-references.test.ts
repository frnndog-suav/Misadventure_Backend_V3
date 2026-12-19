import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TEquipmentCard } from '@/domain/catalog/enterprise/value-objects/card'
import { FileContentStore, nodeContentFs } from './file-content-store'
import { loadContent } from './load-content'

let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'ability-refs-'))
  await cp('test/fixtures/content', root, { recursive: true })
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

async function open() {
  const result = await loadContent(root)
  if (!result.ok) throw new Error(JSON.stringify(result.problems))
  return new FileContentStore(root, result.content, nodeContentFs)
}

async function equipmentFile(): Promise<Record<string, unknown>[]> {
  return JSON.parse(
    await readFile(join(root, 'fixture/equipment.json'), 'utf8')
  )
}

describe('Cartas por referência (REQ-261, D-208)', () => {
  it('REQ-261: o carregamento resolve abilityIds para a habilidade da lista', async () => {
    const store = await open()
    const axe = (await store.findCard('fixture.rune-axe')) as TEquipmentCard

    expect(axe.abilityIds).toEqual(['cleave'])
    expect(axe.abilities.map(({ id }) => id)).toEqual(['cleave'])
  })

  it('REQ-261: id desconhecido no arquivo → problema em abilityIds.0', async () => {
    const cards = await equipmentFile()
    const axe = cards.find((c) => c.id === 'fixture.rune-axe')!
    axe.abilityIds = ['nao-existe']
    await writeFile(join(root, 'fixture/equipment.json'), JSON.stringify(cards))

    const result = await loadContent(root)

    expect(result.ok).toBe(false)
    expect(result.ok ? [] : result.problems).toContainEqual(
      expect.objectContaining({
        cardId: 'fixture.rune-axe',
        field: 'abilityIds.0',
      })
    )
  })

  it('REQ-261: carta publicada com habilidade em rascunho → problema', async () => {
    const path = join(root, 'abilities.json')
    const list = JSON.parse(await readFile(path, 'utf8')) as {
      ability: { id: string }
      status: string
    }[]
    list.find((e) => e.ability.id === 'cleave')!.status = 'draft'
    await writeFile(path, JSON.stringify(list))

    const result = await loadContent(root)

    expect(result.ok).toBe(false)
    expect(result.ok ? [] : result.problems).toContainEqual(
      expect.objectContaining({
        cardId: 'fixture.rune-axe',
        field: 'abilityIds.0',
      })
    )
  })

  it('REQ-261: saveCard grava só abilityIds (sem abilities) e reabre igual', async () => {
    const store = await open()
    const axe = (await store.findCard('fixture.rune-axe')) as TEquipmentCard
    await store.saveCard(axe, 'published')

    const saved = (await equipmentFile()).find((c) => c.id === axe.id)!
    expect(saved.abilityIds).toEqual(['cleave'])
    expect('abilities' in saved).toBe(false)

    const reopened = await open()
    expect(await reopened.findCard(axe.id)).toEqual(axe)
  })

  it('D-208: alterar a habilidade na lista aparece na carta na leitura seguinte', async () => {
    const store = await open()
    const [entry] = (await store.listAbilities()).filter(
      ({ ability }) => ability.id === 'cleave'
    )
    await store.saveAbility({
      ...entry,
      ability: { ...entry.ability, name: 'Nome novo' },
    })

    const axe = (await store.findCard('fixture.rune-axe')) as TEquipmentCard
    expect(axe.abilities[0].name).toBe('Nome novo')
  })
})
