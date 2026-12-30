import { randomUUID } from 'node:crypto'
import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeAll, afterAll, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import { createApp } from '../../../../../test/lab-app'
import { createCampaign, LOTS } from '../../../../../test/prepare-feat-60.cjs'

describe('REQ-411: preparador sobre o catálogo real', () => {
  const previous = process.env.CONTENT_DIR
  let root: string
  let app: Awaited<ReturnType<typeof createApp>>
  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'feat60-real-'))
    await cp('content', root, {
      recursive: true,
      filter: (path) => !/^content[\\/]assets($|[\\/])/.test(path),
    })
    process.env.CONTENT_DIR = root
    app = await createApp(true)
  })
  afterAll(async () => {
    await app?.close()
    process.env.CONTENT_DIR = previous
    if (root) await rm(root, { recursive: true, force: true })
  })
  const server = () => app.getHttpServer()
  const db = () => app.get<Database>(DRIZZLE)
  async function api(path: string, body?: object) {
    const response = body
      ? await request(server())
          .post(path)
          .set('Idempotency-Key', randomUUID())
          .send(body)
      : await request(server()).get(path)
    if (response.status >= 400)
      throw new Error(`${path} ${JSON.stringify(response.body)}`)
    return response.body
  }

  async function change(id: string, edit: (state: unknown) => unknown) {
    const [row] = await db().select().from(parties).where(eq(parties.id, id))
    await db()
      .update(parties)
      .set({ state: edit(row.state) as typeof row.state })
      .where(eq(parties.id, id))
  }

  for (const [lot, scenarios] of Object.entries(LOTS)) {
    if (lot === 'lote-2') continue
    for (const scenario of scenarios) {
      const { key } = scenario
      it(lot + ' ' + key, async () => {
        const party = await createCampaign({ api, change }, scenario)
        if (
          ['naturalist', 'gadgeteer'].includes(
            scenario.key.replace('locked-', '')
          )
        )
          expect(party.members[0].player.scavengeTargets).toContain(
            '123-123-123.prego-de-ferro'
          )
        if (key === 'abyssalist' || key === 'locked-abyssalist') {
          expect(
            party.combat.abilities.find(
              (a: { abilityId: string }) => a.abilityId === 'norte-imovel'
            ).vigorCost
          ).toBe(key === 'abyssalist' ? 10 : 13)
          expect(
            party.combat.abilities.find(
              (a: { abilityId: string }) => a.abilityId === 'golpe-rapido'
            ).amplify.payableUnits
          ).toBe(key === 'abyssalist' ? 2 : 0)
        }
        if (key === 'bomber')
          expect(party.combat.effects[0].targetIds).toEqual([])
        else if (key === 'explorer')
          expect(
            party.dimension.map.zones.some((z: { zoneId: string }) =>
              z.zoneId.endsWith('zona-campo-de-lava-de-obsidiana')
            )
          ).toBe(true)
        else if (key === 'tool-wear')
          expect(
            party.members[0].player.scavengeTargets.length
          ).toBeGreaterThan(0)
        else if (
          [
            'elemental-fist',
            'draconic',
            'summoner',
            'archer',
            'fiendish',
            'occultist',
            'shaman-ability',
            'ammo',
            'life-cost',
          ].includes(key)
        )
          expect(party.combat.abilities.length).toBeGreaterThan(0)
        else expect(party.id).toBeTruthy()
      })
    }
  }
})
