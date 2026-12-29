import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import {
  postParty,
  resetCampaign,
  WARRIOR_BODY,
} from '../../../../../test/parties-e2e'
import { prepareTechniqueState } from '../../../../../test/prepare-feat-53.cjs'

const S = 'fixture.strength-basic'
const E = 'fixture.endurance-basic'

type TRawState = Parameters<typeof prepareTechniqueState>[0]

describe('Técnica de classe (HTTP e save)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    // O evento da fixture passa a pedir 2 símbolos quaisquer, pagáveis em partes.
    ctx = await createContentApp(async (root) => {
      const path = join(root, 'fixture', 'randomEvent.json')
      const [card] = JSON.parse(await readFile(path, 'utf8'))
      const requirements = [
        {
          id: 'help',
          text: 'Entregue 2 símbolos quaisquer.',
          kind: 'attributes',
          specific: {},
          any: 2,
        },
      ]
      await writeFile(path, JSON.stringify([{ ...card, requirements }]))
      const combatPath = join(root, 'fixture', 'combatEvent.json')
      const [combat] = JSON.parse(await readFile(combatPath, 'utf8'))
      const outcome = { text: 'Fim.', steps: [] }
      await writeFile(
        combatPath,
        JSON.stringify([
          { ...combat, goodOutcome: outcome, badOutcome: outcome },
        ])
      )
    })
  })
  beforeEach(async () => {
    await resetCampaign(ctx.app)
  })
  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()
  const db = () => ctx.app.get<Database>(DRIZZLE)
  const act = (id: string, body: object) =>
    request(server()).post(`/parties/${id}/actions`).send(body)
  const get = (id: string) => request(server()).get(`/parties/${id}`)
  const technique = (discardCopyIds: unknown, playerClass = 'warrior') => ({
    type: 'prepare',
    operation: 'useClassTechnique',
    playerClass,
    discardCopyIds,
  })

  async function stored(id: string) {
    const [row] = await db().select().from(parties).where(eq(parties.id, id))
    return row
  }

  async function setup(
    scenario: Parameters<typeof prepareTechniqueState>[1] = 'ready'
  ) {
    const { id } = await postParty(ctx.app)
    await request(server()).post(`/parties/${id}/session`).expect(200)
    const state = prepareTechniqueState(
      (await stored(id)).state as TRawState,
      scenario
    )
    await db().update(parties).set({ state }).where(eq(parties.id, id))
    return id
  }

  const refused = async (id: string, body: object, reason: string) => {
    const before = await stored(id)
    const { body: response } = await act(id, body).expect(409)
    expect(response.error).toMatchObject({
      code: 'ACTION_NOT_ALLOWED',
      details: { reason },
    })
    expect(await stored(id)).toEqual(before)
  }

  it('REQ-320 — cenário 1: catálogo com uma técnica por essencial e valores do laboratório', async () => {
    const { body } = await request(server()).get('/catalog/classes').expect(200)
    const [rogue, warrior] = body
    expect(rogue.techniques.map((t: { name: string }) => t.name)).toEqual([
      'Técnica de Destreza',
    ])
    expect(warrior.techniques).toEqual([
      {
        attribute: 'strength',
        name: 'Técnica de Força',
        text: 'Descarte 2 cartas da mão e pague 10% do Pico em Vigor: busque 1 carta básica de Força no deck e embaralhe-o.',
        discardCount: 2,
        vigorPercent: 10,
        usesPerTurn: 1,
      },
      expect.objectContaining({
        attribute: 'endurance',
        name: 'Técnica de Resistência',
      }),
    ])
    await request(server())
      .patch('/lab/config')
      .send({ techniqueDiscardCount: 3 })
      .expect(200)
    const changed = await request(server()).get('/catalog/classes').expect(200)
    expect(changed.body[1].techniques[0].discardCount).toBe(3)
  })

  it('REQ-320 — cenário 2: escolha na criação, padrão e recusas', async () => {
    const chosen = await postParty(ctx.app, {
      ...WARRIOR_BODY,
      techniqueAttribute: 'endurance',
    })
    const attributeOf = (body: unknown) =>
      (
        body as {
          members: {
            player: { classTechniques: { attribute: string }[] }
          }[]
        }
      ).members[0].player.classTechniques[0].attribute
    expect(attributeOf(chosen)).toBe('endurance')
    expect(attributeOf((await get(chosen.id).expect(200)).body)).toBe(
      'endurance'
    )
    expect(attributeOf(await postParty(ctx.app))).toBe('strength')
    for (const [techniqueAttribute, reason] of [
      ['luck', 'notEssential'],
      [7, 'notString'],
    ]) {
      const { body } = await request(server())
        .post('/parties')
        .send({ ...WARRIOR_BODY, techniqueAttribute })
        .expect(400)
      expect(body.error).toMatchObject({
        code: 'PARTY_INVALID',
        details: { fields: [{ field: 'techniqueAttribute', reason }] },
      })
    }
  })

  it('REQ-322 — cenários 3 e 6: uso, save e volta na vez seguinte', async () => {
    const id = await setup()
    const before = (await get(id).expect(200)).body
    const [player] = before.members.map((m: { player: unknown }) => m.player)
    expect(player).toMatchObject({ peak: 10, vigor: 10 })
    expect(player.hand).toHaveLength(7)
    const ids = player.handCopies
      .slice(0, 2)
      .map((copy: { copyId: string }) => copy.copyId)
    const { body } = await act(id, technique(ids)).expect(200)
    const after = body.members[0].player
    expect(after).toMatchObject({
      vigor: 9,
      attributeDeckCount: player.attributeDeckCount - 1,
      attributeDiscardPileCount: player.attributeDiscardPileCount + 2,
      classTechniques: [
        { available: false, unavailableReason: 'Já usada nesta vez.' },
      ],
    })
    expect(after.hand).toEqual([...player.hand.slice(2), S])
    expect(body.turn.actionPoints).toBe(before.turn.actionPoints)
    expect((await get(id).expect(200)).body.members[0].player).toEqual(after)
    await refused(id, technique(['c3', 'c4']), 'techniqueUnavailable')
    const next = await act(id, { type: 'endTurn' }).expect(200)
    expect(next.body.members[0].player.classTechniques[0]).toMatchObject({
      available: true,
      unavailableReason: null,
    })
  })

  it('REQ-322 — cenário 4: no encontro, depois de pagar parte, sem reposição das 2 cartas', async () => {
    const id = await setup('encounter')
    const started = await act(id, { type: 'startEvent' }).expect(200)
    const encounterId = started.body.randomEventEncounter.id
    const revealed = await act(id, { type: 'revealEvent', encounterId })
    const requirement = revealed.body.randomEventEncounter.requirements[0]
    const paid = await act(id, {
      type: 'payEventRequirement',
      encounterId,
      requirementId: requirement.requirementId,
      payment: { handCards: [requirement.eligibleHandCopyIds[0]] },
    }).expect(200)
    const player = paid.body.members[0].player
    expect(paid.body.randomEventEncounter.requirements[0].status).toBe(
      'partial'
    )
    expect(player.classTechniques[0].available).toBe(true)
    const used = await act(
      id,
      technique(
        player.handCopies.slice(-2).map((c: { copyId: string }) => c.copyId)
      )
    ).expect(200)
    const { phase, card, payments } = paid.body.randomEventEncounter
    expect(used.body.randomEventEncounter).toMatchObject({
      id: encounterId,
      phase,
      card,
      payments,
    })
    const held = used.body.members[0].player
    const ended = await act(id, { type: 'giveUpEvent', encounterId }).expect(
      200
    )
    const final = ended.body.members[0].player
    expect(final.lastRandomEvent.replacement).toEqual({
      requested: 1,
      drawn: 1,
    })
    expect(final.hand).toHaveLength(held.hand.length + 1)
  })

  it.each([
    ['noVigor', 'Falta 1 de Vigor.'],
    ['shortHand', 'Precisa de 2 cartas na mão.'],
    ['locked', 'A classe não está ativa.'],
    ['noBasic', 'Sem carta básica de Força no deck.'],
  ] as const)(
    'REQ-321/REQ-323 — cenário 5: %s',
    async (scenario, unavailableReason) => {
      const id = await setup(scenario)
      const { body } = await get(id).expect(200)
      expect(body.members[0].player.classTechniques[0]).toMatchObject({
        available: false,
        unavailableReason,
      })
      await refused(id, technique(['c1', 'c2']), 'techniqueUnavailable')
    }
  )

  it('REQ-321/REQ-323 — cenário 5: em combate', async () => {
    const id = await setup('combat')
    const started = await act(id, { type: 'startEvent' }).expect(200)
    const { body } = await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    expect(body.combat).not.toBeNull()
    expect(body.members[0].player.classTechniques[0]).toMatchObject({
      available: false,
      unavailableReason: 'Indisponível em combate.',
    })
    await refused(id, technique(['c1', 'c2']), 'techniqueUnavailable')
  })

  it('REQ-323: forma do corpo, quantidade e cópia fora da mão', async () => {
    const id = await setup()
    const before = await stored(id)
    for (const [body, field, reason] of [
      [technique(['c1', 'c1']), 'discardCopyIds.1', 'duplicateCard'],
      [technique(['c1']), 'discardCopyIds', 'wrongCardCount'],
      [technique('c1'), 'discardCopyIds', 'notArray'],
      [technique(undefined), 'discardCopyIds', 'required'],
      [technique(['c1', 2]), 'discardCopyIds.1', 'notString'],
      [technique(['c1', 'c2'], 'pirate'), 'playerClass', 'unknownOption'],
      [{ ...technique(['c1', 'c2']), extra: 1 }, 'extra', 'unknownKey'],
    ] as const) {
      const response = await act(id, body).expect(400)
      expect(response.body.error).toMatchObject({
        code: 'ACTION_INVALID',
        details: { fields: [{ field, reason }] },
      })
    }
    expect(await stored(id)).toEqual(before)
    await refused(id, technique(['c1', 'nope']), 'notInHand')
  })

  it('REQ-320: save antigo, sem os campos novos, usa o primeiro essencial', async () => {
    const id = await setup()
    const state = (await stored(id)).state as TRawState
    delete state.members[0].player.techniqueAttribute
    for (const key of [
      'techniqueDiscardCount',
      'techniqueVigorPercent',
      'techniqueUsesPerTurn',
    ])
      delete state.config[key]
    await db().update(parties).set({ state }).where(eq(parties.id, id))
    const { body } = await get(id).expect(200)
    expect(body.members[0].player.classTechniques[0]).toMatchObject({
      attribute: 'strength',
      discardCount: 2,
      vigorCost: 1,
      available: true,
    })
    expect(body.members[0].player.hand).toContain(E)
  })

  it('REQ-320: limites da configuração', async () => {
    for (const patch of [
      { techniqueDiscardCount: 0 },
      { techniqueDiscardCount: 11 },
      { techniqueVigorPercent: 101 },
      { techniqueUsesPerTurn: 11 },
    ])
      await request(server()).patch('/lab/config').send(patch).expect(400)
    const { body } = await request(server()).get('/lab/config').expect(200)
    expect(body.values).toMatchObject({
      techniqueDiscardCount: 2,
      techniqueVigorPercent: 10,
      techniqueUsesPerTurn: 1,
    })
  })
})
