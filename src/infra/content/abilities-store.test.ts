import { cp, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { makeStoredAbility } from '../../../test/factories/make-library-ability'

import { FileContentStore, nodeContentFs } from './file-content-store'
import { formatContentReport, loadContent } from './load-content'

let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'abilities-store-'))
  await cp('test/fixtures/content', root, { recursive: true })
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

/** As cartas da fixture citam a lista (FEAT-43): para esvaziá-la, tira-se o uso antes. */
async function clearAbilityUsers(): Promise<void> {
  const clear = (node: unknown): unknown =>
    Array.isArray(node)
      ? node.map(clear)
      : typeof node === 'object' && node !== null
        ? Object.fromEntries(
            Object.entries(node).map(([key, value]) => [
              key,
              key === 'abilityIds' ? [] : clear(value),
            ])
          )
        : node
  for (const file of ['equipment', 'mount', 'combatEvent']) {
    const path = join(root, 'fixture', `${file}.json`)
    const json: unknown = JSON.parse(await readFile(path, 'utf8'))
    await writeFile(path, JSON.stringify(clear(json)))
  }
}

async function open(fs = nodeContentFs): Promise<FileContentStore> {
  const result = await loadContent(root)
  if (!result.ok) throw new Error(formatContentReport(result.problems))
  return new FileContentStore(root, result.content, fs)
}

describe('abilities.json (D-207)', () => {
  it('REQ-259: o arquivo da raiz não é "arquivo desconhecido" e a lista é lida', async () => {
    const store = await open()

    expect(
      (await store.listAbilities()).map(({ ability }) => ability.id)
    ).toEqual([
      'cleave',
      'fixture.flame-cut',
      'fixture.shatter',
      'fixture.sword-only',
      'pony-rest',
    ])
    expect((await store.findAbility('fixture.shatter'))?.ability.holder).toBe(
      'enemy'
    )
    expect(await store.findAbility('fixture.nope')).toBeNull()
  })

  it('REQ-259: sem o arquivo, a lista é vazia', async () => {
    await rm(join(root, 'abilities.json'))
    await clearAbilityUsers()

    expect(await (await open()).listAbilities()).toEqual([])
  })

  it('REQ-259: grava no disco por id e sobrevive à reabertura; apagar a última remove o arquivo', async () => {
    const store = await open()
    await store.saveAbility(makeStoredAbility({ id: 'fixture.a-new' }))
    await store.saveAbility(
      makeStoredAbility({ id: 'fixture.flame-cut', power: 99 }, 'draft')
    )

    const reopened = await open()
    const ids = (await reopened.listAbilities()).map(
      ({ ability }) => ability.id
    )
    expect(ids).toEqual([
      'cleave',
      'fixture.a-new',
      'fixture.flame-cut',
      'fixture.shatter',
      'fixture.sword-only',
      'pony-rest',
    ])
    expect(
      (await reopened.findAbility('fixture.flame-cut'))?.ability.power
    ).toBe(99)

    for (const id of ids) await reopened.deleteAbility(id)
    await clearAbilityUsers()
    expect(
      await stat(join(root, 'abilities.json')).catch(() => null)
    ).toBeNull()
    expect(await (await open()).listAbilities()).toEqual([])
  })

  it('REQ-259: renomear (replacedId) troca o item no disco numa só gravação', async () => {
    const store = await open()
    await store.saveAbility(
      makeStoredAbility({ id: 'fixture.renamed' }, 'draft'),
      'fixture.shatter'
    )

    const ids = (await (await open()).listAbilities()).map(
      ({ ability }) => ability.id
    )
    expect(ids).toEqual([
      'cleave',
      'fixture.flame-cut',
      'fixture.renamed',
      'fixture.sword-only',
      'pony-rest',
    ])
  })

  it('REQ-49: falha de escrita rejeita e deixa a memória e o arquivo como estavam', async () => {
    const before = await readFile(join(root, 'abilities.json'), 'utf8')
    const store = await open({
      ...nodeContentFs,
      rename: async () => {
        throw new Error('disco cheio')
      },
    })

    await expect(
      store.saveAbility(makeStoredAbility({ id: 'fixture.a-new' }))
    ).rejects.toThrow('disco cheio')

    expect(await store.findAbility('fixture.a-new')).toBeNull()
    expect(await readFile(join(root, 'abilities.json'), 'utf8')).toBe(before)
  })

  it('REQ-259: id repetido, campo desconhecido e regra violada derrubam a leitura com relatório', async () => {
    const entries = JSON.parse(
      await readFile(join(root, 'abilities.json'), 'utf8')
    ) as { ability: Record<string, unknown> }[]
    await writeFile(
      join(root, 'abilities.json'),
      JSON.stringify([...entries, entries[0]])
    )
    const duplicate = await loadContent(root)

    entries[0].ability.extra = 1
    await writeFile(join(root, 'abilities.json'), JSON.stringify(entries))
    const unknown = await loadContent(root)

    delete entries[0].ability.extra
    const shatter = entries.find(
      ({ ability }) => ability.id === 'fixture.shatter'
    )
    if (!shatter) throw new Error('fixture sem fixture.shatter')
    shatter.ability.classRestriction = ['mage']
    await writeFile(join(root, 'abilities.json'), JSON.stringify(entries))
    const rule = await loadContent(root)

    expect(duplicate.ok).toBe(false)
    expect(unknown.ok).toBe(false)
    expect(rule.ok).toBe(false)
    if (rule.ok) return
    expect(rule.problems[0]).toMatchObject({
      file: expect.stringContaining('abilities.json'),
      field: 'fixture.shatter.classRestriction',
    })
  })
})
