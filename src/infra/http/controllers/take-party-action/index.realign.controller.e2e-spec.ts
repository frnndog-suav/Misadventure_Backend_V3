import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { postParty, resetCampaign } from '../../../../../test/parties-e2e'

// CONTRATO v1.97, FEAT-41 (T-198): Realinhar de ponta a ponta (REQ-245 a
// REQ-248). `realignThreshold` 0 tira a rolagem; o 21 a torna impossível.
// Rolagens exatas com limiar padrão ficam nos unitários (`fixedRng`).

const B = 'fixture.blade-of-dusk'
const W = 'fixture.short-sword'
const O = 'fixture.iron-ore'
const WEAPON = { location: 'equipment', slot: 'weapon' }

type TState = {
  refinement: number
  primaryModifierIndex: number
  realigned: boolean
}

type TServiceEquipment = {
  cardId: string
  realign: {
    materials: { cardId: string; quantity: number }[]
    gold: number
    threshold: number
    modifierIndexes: number[]
  } | null
}

type TPlayer = {
  gold: number
  inventory: { cardId: string; quantity: number; equipmentState?: TState }[]
  equipmentStates: Record<string, TState>
  blacksmith: {
    blacksmith: { equipment: TServiceEquipment[] } | null
  } | null
  lastBlacksmithVisit: { results: Record<string, unknown>[] } | null
}

type TParty = {
  id: string
  turn: { actionPoints: number }
  members: { id: string; player: TPlayer }[]
}

const notAllowed = (details: object) => ({
  error: {
    code: 'ACTION_NOT_ALLOWED',
    message: 'Esta ação não é permitida agora.',
    details,
  },
})

const visit = (...operations: unknown[]) => ({
  type: 'visitBlacksmith',
  operations,
})
const realign = (target: unknown, modifierIndex: number) => ({
  operation: 'realign',
  target,
  modifierIndex,
})
const inv = (inventorySlotIndex: number) => ({
  location: 'inventory',
  inventorySlotIndex,
})

describe('Realinhar (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp()
  })

  beforeEach(async () => {
    await resetCampaign(ctx.app)
    await request(server())
      .patch('/lab/config')
      .send({ initialGold: 0, realignThreshold: 0 })
      .expect(200)
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()
  const act = (id: string, body: unknown) =>
    request(server())
      .post(`/parties/${id}/actions`)
      .send(body as object)
  const get = async (id: string): Promise<TParty> =>
    (await request(server()).get(`/parties/${id}`)).body
  const player = (party: TParty) => party.members[0].player

  async function grant(party: TParty, body: object) {
    await request(server())
      .post(`/lab/parties/${party.id}/members/${party.members[0].id}/grants`)
      .send(body)
      .expect(200)
  }

  /** `B` equipada, `W` no inventário, 4 minérios e 300 de ouro. */
  async function stocked(): Promise<TParty> {
    const created = await postParty(ctx.app)
    const party: TParty = (
      await request(server()).post(`/parties/${created.id}/session`).expect(200)
    ).body
    await grant(party, { type: 'card', cardId: B, quantity: 1 })
    await grant(party, { type: 'card', cardId: W, quantity: 1 })
    await grant(party, { type: 'card', cardId: O, quantity: 4 })
    await grant(party, { type: 'gold', amount: 300 })
    await act(party.id, {
      type: 'prepare',
      operation: 'equip',
      cardId: B,
    }).expect(200)
    return get(party.id)
  }

  const wIndex = (party: TParty) =>
    player(party).inventory.findIndex(({ cardId }) => cardId === W)

  it('REQ-243, REQ-248: estado inicial com o principal 0 e a projeção realign (W, de 1 modificador, null)', async () => {
    const party = await stocked()
    const p = player(party)

    expect(p.equipmentStates.weapon).toMatchObject({
      primaryModifierIndex: 0,
      realigned: false,
    })
    const equipment = p.blacksmith?.blacksmith?.equipment ?? []
    expect(equipment.find(({ cardId }) => cardId === B)?.realign).toEqual({
      materials: [{ cardId: O, quantity: 1 }],
      gold: 50,
      threshold: 0,
      modifierIndexes: [1],
    })
    expect(equipment.find(({ cardId }) => cardId === W)?.realign).toBeNull()
  })

  it('REQ-245: refine + realign → 200, resultado, ouro 240, 2 minérios, principal 1 e realinhado', async () => {
    const party = await stocked()

    const res = await act(
      party.id,
      visit({ operation: 'refine', target: WEAPON }, realign(WEAPON, 1))
    ).expect(200)

    const p = player(res.body)
    expect(p.lastBlacksmithVisit?.results[1]).toEqual({
      operation: 'realign',
      target: WEAPON,
      cardId: B,
      modifierIndex: 1,
      gold: -50,
      roll: null,
      threshold: 0,
      success: true,
      skipped: false,
    })
    expect(p.gold).toBe(240)
    expect(p.inventory.find(({ cardId }) => cardId === O)?.quantity).toBe(2)
    expect(p.equipmentStates.weapon).toMatchObject({
      refinement: 1,
      primaryModifierIndex: 1,
      realigned: true,
    })
    expect(
      p.blacksmith?.blacksmith?.equipment.find(({ cardId }) => cardId === B)
        ?.realign
    ).toBeNull()
  })

  it('REQ-245, REQ-246: recusas — alreadyRealigned, notRealignable, Oficina; nada muda', async () => {
    const party = await stocked()
    await act(party.id, visit(realign(WEAPON, 1))).expect(200)
    await act(party.id, { type: 'endTurn' }).expect(200)
    const before = await get(party.id)

    expect(
      (await act(party.id, visit(realign(WEAPON, 0))).expect(409)).body
    ).toEqual(
      notAllowed({
        reason: 'alreadyRealigned',
        cardId: B,
        operationIndex: 0,
      })
    )
    expect(
      (await act(party.id, visit(realign(inv(wIndex(before)), 0))).expect(409))
        .body
    ).toEqual(
      notAllowed({ reason: 'notRealignable', cardId: W, operationIndex: 0 })
    )
    expect(
      (
        await act(party.id, {
          type: 'artificerWorkshop',
          operations: [realign(WEAPON, 0)],
        }).expect(409)
      ).body
    ).toEqual(notAllowed({ reason: 'artificerInactive' }))
    expect(await get(party.id)).toEqual(before)
  })

  it('REQ-245: índice fora de modifiers ou igual ao principal → modifierIndexInvalid', async () => {
    const party = await stocked()
    for (const modifierIndex of [0, 2]) {
      expect(
        (await act(party.id, visit(realign(WEAPON, modifierIndex))).expect(409))
          .body
      ).toEqual(
        notAllowed({
          reason: 'modifierIndexInvalid',
          cardId: B,
          operationIndex: 0,
        })
      )
    }
  })

  it('REQ-245: falha com limiar 21 → 200, success false, roll 1–20, −50 e 1 minério a menos, estado igual', async () => {
    await request(server())
      .patch('/lab/config')
      .send({ realignThreshold: 21 })
      .expect(200)
    const party = await stocked()

    const res = await act(party.id, visit(realign(WEAPON, 1))).expect(200)

    const p = player(res.body)
    const result = p.lastBlacksmithVisit?.results[0]
    expect(result).toMatchObject({
      operation: 'realign',
      gold: -50,
      success: false,
      threshold: 21,
      skipped: false,
    })
    expect(result?.roll).toBeGreaterThanOrEqual(1)
    expect(result?.roll).toBeLessThanOrEqual(20)
    expect(p.gold).toBe(250)
    expect(p.inventory.find(({ cardId }) => cardId === O)?.quantity).toBe(3)
    expect(p.equipmentStates.weapon).toMatchObject({
      primaryModifierIndex: 0,
      realigned: false,
    })
  })

  it('REQ-247: modifierIndex ausente → required; negativo → notNonNegativeInteger (400)', async () => {
    const party = await stocked()
    const res = await act(
      party.id,
      visit({ operation: 'realign', target: WEAPON })
    ).expect(400)
    expect(res.body.error.details.fields).toEqual([
      { field: 'operations.0.modifierIndex', reason: 'required' },
    ])
    const negative = await act(party.id, visit(realign(WEAPON, -1))).expect(400)
    expect(negative.body.error.details.fields).toEqual([
      { field: 'operations.0.modifierIndex', reason: 'notNonNegativeInteger' },
    ])
  })
})
