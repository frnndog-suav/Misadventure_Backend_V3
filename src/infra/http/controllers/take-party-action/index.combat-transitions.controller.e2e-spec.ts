import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { TCombatUpdate } from '@/domain/campaign/enterprise/combat'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { DrizzlePartyMapper } from '@/infra/database/drizzle/mappers/drizzle-party-mapper'
import { parties, partyActionReceipts } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import { addLibraryVariants } from '../../../../../test/library-abilities'
import {
  postParty,
  resetCampaign,
  WARRIOR_BODY,
  withoutMarkets,
} from '../../../../../test/parties-e2e'

// CONTRATO FEAT-50, cenários 4 e 8, e recibo antigo (T-249; REQ-313, REQ-314).

const wolves = 'fixture.howling-wolves'
const axe = 'fixture.rune-axe'

describe('FEAT-50 — transições com alvos e vida (e2e, T-249)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(async (root) => {
      const path = join(root, 'fixture', 'combatEvent.json')
      const [card] = JSON.parse(await readFile(path, 'utf8'))
      const [enemy] = card.enemies
      const base = {
        amplify: null,
        cost: [],
        element: null,
        classRestriction: [],
      }
      await addLibraryVariants(root, 'cleave', [
        {
          ...base,
          id: 't249-mend',
          target: 'self',
          power: null,
          effects: [
            {
              text: 'Recupere 15 de vida.',
              trigger: null,
              cost: [],
              activation: [{ kind: 'heal', amount: 15 }],
              duration: { kind: 'immediate' },
              mark: null,
            },
          ],
        },
        {
          ...base,
          id: 't251-scan',
          name: 'Sondagem',
          target: 'self',
          power: null,
          effects: [
            {
              text: 'Revele.',
              trigger: null,
              cost: [],
              activation: [
                {
                  kind: 'revealEnemyInfo',
                  target: 'allEnemies',
                  info: ['abilities', 'vigor'],
                },
              ],
              duration: { kind: 'immediate' },
              mark: null,
            },
          ],
        },
        { ...base, id: 't249-bite', holder: 'enemy', power: 5 },
      ])
      await writeFile(
        path,
        JSON.stringify([
          {
            ...card,
            goodOutcome: { text: 'Fim.', steps: [] },
            badOutcome: { text: 'Derrota.', steps: [] },
            enemies: [
              {
                ...enemy,
                count: 1,
                health: 200,
                abilityIds: ['t249-bite'],
                modifiers: {
                  ...enemy.modifiers,
                  attack: 0,
                  accuracy: 500,
                  celerity: 0,
                },
              },
            ],
          },
        ])
      )
      const equipmentPath = join(root, 'fixture', 'equipment.json')
      const equipment = JSON.parse(await readFile(equipmentPath, 'utf8'))
      equipment.find(({ id }: { id: string }) => id === axe).abilityIds = [
        't249-mend',
        't251-scan',
      ]
      await writeFile(equipmentPath, JSON.stringify(equipment))
    })
  })
  beforeEach(async () => resetCampaign(ctx.app))
  afterAll(async () => ctx.close())

  const server = () => ctx.app.getHttpServer()
  const db = () => ctx.app.get<Database>(DRIZZLE)
  const act = (id: string, body: object, key = randomUUID()) =>
    request(server())
      .post(`/parties/${id}/actions`)
      .set('Idempotency-Key', key)
      .send(body)
      .expect(200)

  /** Carta de combate revelada na vez do jogador: 10 de vida, de 20. */
  async function reveal(aiHelperCount: number, helperStanding = false) {
    const { id } = await postParty(ctx.app, { ...WARRIOR_BODY, aiHelperCount })
    const [row] = await db().select().from(parties).where(eq(parties.id, id))
    const { state } = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(row)
    )
    const human = state.members.find(({ kind }) => kind === 'human')!.id
    await db()
      .update(parties)
      .set({
        state: withoutMarkets({
          ...state,
          turnOrder: [human, ...state.turnOrder.filter((one) => one !== human)],
          turn: { ...state.turn, memberId: human },
          eventDecks: [{ zoneType: 'urban', cards: [wolves], discard: [] }],
          members: state.members.map((member) => ({
            ...member,
            player: {
              ...member.player,
              baseHealth: 20,
              peak: 0,
              ...(member.kind === 'human'
                ? { health: 10 }
                : helperStanding
                  ? {}
                  : { health: 0, down: true }),
              equipment: { ...member.player.equipment, weapon: axe },
              modifiers: { ...member.player.modifiers, celerity: 500 },
            },
          })),
        }),
      })
      .where(eq(parties.id, id))
    await request(server())
      .post(`/parties/${id}/session`)
      .set('Idempotency-Key', randomUUID())
      .expect(200)
    const started = await act(id, { type: 'startEvent' })
    const { body } = await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    })
    return { id, body }
  }

  /**
   * Combate aberto. O ajudante, quando há (só grupo com ajudante grava
   * recibo), está caído e fica de fora.
   */
  async function combat(aiHelperCount = 0) {
    const { id, body } = await reveal(aiHelperCount)
    const turn = { combatId: body.combat.id, turnId: body.combat.turn.id }
    return {
      id,
      body,
      memberId: body.members.find(
        ({ kind }: { kind: string }) => kind === 'human'
      ).id as string,
      enemyId: body.combat.enemies[0].id as string,
      turn,
      mend: {
        type: 'useAbility',
        ...turn,
        abilityId: 't249-mend',
        equipmentSlot: 'weapon',
      },
    }
  }

  it('REQ-316: o grupo conserva a revelação no GET', async () => {
    const { id, mend, enemyId } = await combat(1)
    const { body } = await act(id, { ...mend, abilityId: 't251-scan' })
    expect(body.combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatEnemyInfoRevealed',
        targetIds: [enemyId],
        info: ['abilities', 'vigor'],
      })
    )
    const saved = await request(server())
      .get('/parties/' + id)
      .expect(200)
    expect(saved.body.combat.enemies[0].revealedInfo).toEqual([
      'abilities',
      'vigor',
    ])
  })

  const previewBoost = (id: string, body: object) =>
    request(server())
      .post(`/parties/${id}/combat/attack-boost-preview`)
      .send(body)

  it('REQ-327: em grupo, a prévia do Reforço faz a conta do solo sem mudar o save', async () => {
    const preview = async (aiHelperCount: number) => {
      const { id, body, turn } = await combat(aiHelperCount)
      expect(body.pendingCombatDecision?.type).toBe(
        aiHelperCount ? 'turn' : undefined
      )
      const [{ copyId }] = body.combat.boostableCards
      const stored = () => db().select().from(parties).where(eq(parties.id, id))
      const before = await stored()
      const sent = await previewBoost(id, {
        ...turn,
        boostCopyIds: [copyId],
      }).expect(200)
      expect(await stored()).toEqual(before)
      return sent.body
    }

    const group = await preview(1)

    expect(group.bonusPercent).toBe(20)
    expect(group).toEqual(await preview(0))
  })

  it('REQ-327: em grupo, combatId ou turnId antigo → combatDecisionExpired', async () => {
    const { id, body, turn } = await combat(1)
    const boostCopyIds = [body.combat.boostableCards[0].copyId]
    for (const stale of [{ combatId: 'old' }, { turnId: 'old' }]) {
      const sent = await previewBoost(id, { ...turn, ...stale, boostCopyIds })
      expect(sent.status).toBe(409)
      expect(sent.body.error.details.reason).toBe('combatDecisionExpired')
    }
  })

  it('REQ-327: com outra decisão pendente → combatDecisionPending', async () => {
    const { id, body } = await reveal(1, true)
    expect(body.pendingCombatDecision.type).toBe('roster')
    const sent = await previewBoost(id, {
      combatId: body.pendingCombatDecision.combatId,
      turnId: 'any',
      boostCopyIds: ['any'],
    })
    expect(sent.status).toBe(409)
    expect(sent.body.error.details.reason).toBe('combatDecisionPending')
  })

  it('REQ-333: em grupo, usa a Técnica no turno e recusa ids antigos', async () => {
    const { id, body, turn } = await combat(1)
    const { player } = body.members.find(
      ({ kind }: { kind: string }) => kind === 'human'
    )
    expect(player.classTechniques[0].available).toBe(true)
    const technique = {
      type: 'useClassTechnique',
      ...turn,
      playerClass: 'warrior',
      discardCopyIds: player.handCopies
        .slice(0, 2)
        .map(({ copyId }: { copyId: string }) => copyId),
    }
    const send = (one: object) =>
      request(server())
        .post(`/parties/${id}/actions`)
        .set('Idempotency-Key', randomUUID())
        .send(one)
    for (const stale of [{ combatId: 'old' }, { turnId: 'old' }]) {
      const sent = await send({ ...technique, ...stale }).expect(409)
      expect(sent.body.error.details.reason).toBe('combatDecisionExpired')
    }
    const used = await send(technique).expect(200)
    expect(used.body.combat.turn).toEqual(body.combat.turn)
    expect(used.body.combatUpdates).toEqual([])
    expect(used.body.pendingCombatDecision).toEqual(body.pendingCombatDecision)
  })

  it('REQ-338/REQ-339: em grupo, o único alvo impede o Reforço', async () => {
    const { id, body, turn, enemyId, mend } = await combat(1)
    const boostCopyIds = [body.combat.boostableCards[0].copyId]
    expect(body.combat.boostTargetIds).toEqual([enemyId])
    const mine = eq(parties.id, id)
    const [row] = await db().select().from(parties).where(mine)
    const state = structuredClone(row.state) as unknown as {
      combat: { card: { enemies: { abilities: object[] }[] } }
    }
    const [{ abilities }] = state.combat.card.enemies
    abilities.push({
      ...abilities[0],
      id: 't267-presence',
      name: 'Presen\u00e7a Opressora',
      form: 'passive',
      target: 'self',
      power: null,
      effects: [
        {
          text: 'Sem Reforço contra ele.',
          trigger: null,
          cost: [],
          activation: [{ kind: 'forbidAttackBoost' }],
          duration: { kind: 'infinite' },
          mark: 'buff',
        },
      ],
    })
    await db()
      .update(parties)
      .set({ state: state as never })
      .where(mine)
    const before = await db().select().from(parties).where(mine)
    const refused = [
      await previewBoost(id, { ...turn, boostCopyIds, targetId: enemyId }),
      await request(server())
        .post(`/parties/${id}/actions`)
        .set('Idempotency-Key', randomUUID())
        .send({
          type: 'combatAttack',
          ...turn,
          boostCopyIds,
          targetId: enemyId,
        }),
    ]
    for (const sent of refused) {
      expect(sent.status).toBe(409)
      expect(sent.body.error.details.reason).toBe('boostForbidden')
    }
    expect(await db().select().from(parties).where(mine)).toEqual(before)
    const saved = await request(server()).get(`/parties/${id}`).expect(200)
    expect(saved.body.combat).toMatchObject({
      attackTargetIds: [enemyId],
      boostTargetIds: [],
    })

    // REQ-338, FEAT-59: a habilidade fica visivel sem liberar o Reforco.
    expect(saved.body.combat.enemies[0].revealedInfo).toEqual([])
    const scan = await act(id, { ...mend, abilityId: 't251-scan' })
    expect(scan.body.combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatEnemyInfoRevealed',
        targetIds: [enemyId],
        info: ['abilities', 'vigor'],
      })
    )
    const reopened = await request(server())
      .get('/parties/' + id)
      .expect(200)
    for (const view of [scan.body.combat, reopened.body.combat]) {
      expect(view.enemies[0].revealedInfo).toContain('abilities')
      expect(view.boostTargetIds).toEqual([])
      expect(view.card.enemies[0].abilities).toContainEqual(
        expect.objectContaining({ id: 't267-presence' })
      )
    }
  })

  it('REQ-332: com o recrutamento aberto, a escolha vem antes', async () => {
    const { body } = await reveal(1, true)
    expect(
      body.members.find(({ kind }: { kind: string }) => kind === 'human').player
        .classTechniques[0]
    ).toMatchObject({
      available: false,
      unavailableReason: 'Resolva antes a escolha pendente.',
    })
  })

  it('REQ-314 (cenário 8): vida 10 de 20, cura 15 → amount 10 e targetHealth 20', async () => {
    const { id, memberId, turn, mend } = await combat()

    const { body } = await act(id, mend)

    expect(body.combatUpdates).toEqual([
      {
        type: 'combatAbilityUsed',
        combatId: turn.combatId,
        actorId: memberId,
        abilityId: 't249-mend',
        equipmentSlot: 'weapon',
        mountAbility: false,
        amplifiedUnits: 0,
        targetIds: [memberId],
      },
      {
        type: 'combatHealthChanged',
        combatId: turn.combatId,
        actorId: memberId,
        targetId: memberId,
        amount: 10,
        targetHealth: 20,
      },
    ])
    const saved = await request(server()).get(`/parties/${id}`).expect(200)
    expect(saved.body.members[0].player.health).toBe(20)
  })

  it('REQ-313 (cenário 4): o inimigo usa uma habilidade → targetIds [jogador]', async () => {
    const { id, memberId, enemyId, turn } = await combat()

    const { body } = await act(id, { type: 'endCombatTurn', ...turn })

    expect(body.combat.enemies[0].revealedInfo).toEqual([])
    expect(body.combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatAbilityUsed',
        actorId: enemyId,
        abilityId: 't249-bite',
        targetIds: [memberId],
      })
    )
  })

  it('REQ-313: recibo gravado antes desta versão volta como foi gravado', async () => {
    const { id, mend } = await combat(1)
    const key = randomUUID()
    await act(id, mend, key)
    const mine = eq(partyActionReceipts.key, key)
    const [receipt] = await db().select().from(partyActionReceipts).where(mine)
    const old = receipt.combatUpdates.flatMap((update) => {
      const legacy: Partial<TCombatUpdate> & { targetIds?: unknown } = {
        ...update,
      }
      delete legacy.targetIds
      return update.type === 'combatHealthChanged' ? [] : [legacy]
    }) as TCombatUpdate[]
    await db()
      .update(partyActionReceipts)
      .set({
        combatUpdates: old,
        response: { ...receipt.response!, combatUpdates: old },
      })
      .where(mine)

    const { body } = await act(id, mend, key)

    expect(old).toHaveLength(1)
    expect(body.combatUpdates).toEqual(old)
  })
})
