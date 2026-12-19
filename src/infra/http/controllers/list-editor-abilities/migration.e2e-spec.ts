import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'

const run = promisify(execFile)
const root = process.env.T210_CONTENT

// Verificação pontual da coleção migrada, com o histórico local da T-205.
it.runIf(root)(
  'REQ-266: confere a migração por HTTP (T-210)',
  async () => {
    if (!root) return
    process.env.CONTENT_DIR = root
    const app = await createApp(true, { realThumbnails: true })
    try {
      await app.listen(0, '127.0.0.1')
      const url = await app.getUrl()
      const get = async (path: string) => {
        const { stdout } = await run('curl', ['-fsS', url + path])
        return JSON.parse(stdout)
      }
      const ids: string[] = []
      for (let page = 1; ; page++) {
        const result = await get(
          '/lab/content/abilities?pageSize=100&page=' + page
        )
        expect(result.page).toBe(page)
        expect(result.items.length).toBeGreaterThan(0)
        ids.push(...result.items.map((x: { id: string }) => x.id))
        if (ids.length >= result.total) break
      }
      const entries = JSON.parse(
        await readFile(join(root, 'abilities.json'), 'utf8')
      )
      expect(ids.sort()).toEqual(
        entries.map((x: { ability: { id: string } }) => x.ability.id).sort()
      )
      for (const kind of ['equipment', 'combatEvent', 'dimension']) {
        const cards = JSON.parse(
          await readFile(join(root, '123-123-123', kind + '.json'), 'utf8')
        )
        const refs: string[][] = []
        JSON.stringify(cards, (key, value) => {
          if (key === 'abilityIds' && value.length) refs.push(value)
          return value
        })
        expect(refs.length).toBeGreaterThan(0)
        expect(ids).toEqual(expect.arrayContaining(refs.flat()))
        console.log(kind, refs.flat().length)
      }
      const { stdout } = await run('git', [
        'show',
        'f6eb78a~1:content/123-123-123/equipment.json',
      ])
      const old = JSON.parse(stdout).find(
        (x: { abilities: unknown[] }) => x.abilities?.length
      )
      const { card } = await get('/lab/content/cards/' + old.id)
      expect(card.abilityIds).toEqual(
        old.abilities.map((x: { id: string }) => x.id)
      )
      expect(card.abilities).toMatchObject(old.abilities)
      console.log(await get('/health'), ids.length, old.id, card.abilityIds)
    } finally {
      await app.close()
    }
  },
  30000
)
