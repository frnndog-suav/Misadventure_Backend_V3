import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { TCombatUpdate } from '@/domain/campaign/enterprise/combat'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import {
  postParty,
  resetCampaign,
  WARRIOR_BODY,
} from '../../../../../test/parties-e2e'
import {
  actionOf,
  openCombat,
  scenarios,
  seed,
  writeContent,
} from '../../../../../test/prepare-feat-47.cjs'

/** CONTRATO, FEAT-47: cenários 4 a 8, com as campanhas do preparador (T-236). */
describe('Fases e ataque anunciado (HTTP e save)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(writeContent)
  })
  beforeEach(async () => resetCampaign(ctx.app))
  afterAll(async () => ctx.close())

  const server = () => ctx.app.getHttpServer()

  /** Abre a campanha do preparador; `step()` executa o próximo passo dela. */
  async function open(key: string) {
    const scenario = scenarios.find((entry) => entry.key === key)!
    const { id } = await postParty(ctx.app, {
      ...WARRIOR_BODY,
      ...(scenario.helper && { aiHelperCount: 1 }),
    })
    const db = ctx.app.get<Database>(DRIZZLE)
    const [row] = await db.select().from(parties).where(eq(parties.id, id))
    const state = row.state as {
      members: { kind: string; player: { modifiers: { celerity: number } } }[]
    }
    // REQ-291: simula o sorteio de um ajudante mais lento que o humano.
    const helper = state.members.find((member) => member.kind === 'aiHelper')
    if (helper) helper.player.modifiers.celerity = 1
    seed(state, scenario)
    await db.update(parties).set({ state }).where(eq(parties.id, id))
    const post = async (path: string, body: object) =>
      (
        await request(server())
          .post(`/parties/${id}/${path}`)
          .set('Idempotency-Key', randomUUID())
          .send(body)
          .expect(200)
      ).body
    await post('session', {})
    let party = await openCombat((body: object) => post('actions', body))
    const steps = [...scenario.steps]
    return {
      opened: party,
      step: async () => {
        party = await post('actions', actionOf(steps.shift()!, party.combat))
        const updates: TCombatUpdate[] = party.combatUpdates
        return { party, boss: party.combat?.enemies[0], updates }
      },
      reload: async () =>
        (await request(server()).get(`/parties/${id}`).expect(200)).body.combat
          .enemies[0],
    }
  }
  const types = (updates: readonly TCombatUpdate[]) =>
    updates.map(({ type }) => type)

  it('REQ-290 (cenário 4): 70 não inicia a fase; 69 inicia, depois do dano', async () => {
    const { opened, step } = await open('limite-exato')
    expect(opened.combat.enemies[0]).toMatchObject({
      health: 100,
      phase: 0,
      announcement: null,
    })
    const exact = await step()
    expect(exact.boss).toMatchObject({ health: 70, phase: 0 })
    expect(types(exact.updates)).not.toContain('combatPhaseEntered')

    const below = await step()
    expect(types(below.updates)).toEqual([
      'combatAbilityUsed',
      'combatDamageResolved',
      'combatPhaseEntered',
    ])
    expect(below.boss).toMatchObject({
      health: 69,
      phase: 1,
      effectiveModifiers: { attack: 8, defense: 2 },
    })
  })

  it('REQ-290 (cenário 5): um golpe entra nas duas fases e a cura mantém', async () => {
    const { step } = await open('duas-fases')
    const hit = await step()
    expect(
      hit.updates.flatMap((update) =>
        update.type === 'combatPhaseEntered' ? [update.phase] : []
      )
    ).toEqual([1, 2])
    expect(hit.boss.health).toBe(25)
    const healed = await step()
    expect(healed.boss).toMatchObject({ health: 75, phase: 2 })
  })

  it('REQ-291 (cenário 6): anuncia, sobrevive ao GET e executa no turno seguinte', async () => {
    const { opened, step, reload } = await open('anuncio')
    const memberId = opened.members[0].id
    const announcement = {
      abilityId: 'fixture.t47-slam',
      targetIds: [memberId],
    }
    const announced = await step()
    expect(types(announced.updates).slice(-3)).toEqual([
      'combatAbilityAnnounced',
      'combatDamageResolved',
      'combatTurnStarted',
    ])
    expect(announced.boss).toMatchObject({ vigor: 10, announcement })
    expect(await reload()).toMatchObject({ vigor: 10, announcement })

    const executed = await step()
    expect(types(executed.updates).slice(-4)).toEqual([
      'combatAbilityUsed',
      'combatDamageResolved',
      'combatDamageResolved',
      'combatTurnStarted',
    ])
    expect(executed.updates.at(-3)).toMatchObject({
      source: 'ability',
      targetId: memberId,
    })
    expect(executed.boss).toMatchObject({ vigor: 7, announcement: null })
  })

  it.each([
    ['silencio', 'silenced'],
    ['perde-turno', 'turnSkipped'],
  ])(
    'REQ-291 (cenário 7): %s cancela na mesma resposta com %s',
    async (key, reason) => {
      const { step } = await open(key)
      expect((await step()).boss.announcement).not.toBeNull()
      const canceled = await step()
      expect(canceled.updates.at(-1)).toMatchObject({
        type: 'combatAnnouncementCanceled',
        abilityId: 'fixture.t47-slam',
        reason,
      })
      expect(canceled.boss).toMatchObject({ vigor: 10, announcement: null })
    }
  )

  it('REQ-291 (cenário 8): o alvo anunciado foge → noTarget e ataque básico no ajudante', async () => {
    const { opened, step } = await open('alvo-fugiu')
    const [human, helper] = ['human', 'aiHelper'].map(
      (kind) =>
        opened.members.find((member: { kind: string }) => member.kind === kind)
          .id
    )
    expect(opened.combat.enemies[0].announcement.targetIds).toEqual([human])
    const { updates } = await step()
    const canceled = types(updates).indexOf('combatAnnouncementCanceled')
    expect(updates[canceled]).toMatchObject({ reason: 'noTarget' })
    expect(updates[canceled + 1]).toMatchObject({
      type: 'combatDamageResolved',
      source: 'attack',
      targetId: helper,
    })
  })
})
