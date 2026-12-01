import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import type { TPartyHttp } from '@/infra/http/presenters/party-presenter'
import { createContentApp } from '../../../../../test/content-app'
import { resetCampaign, WARRIOR_BODY } from '../../../../../test/parties-e2e'

const TONIC = 'fixture.strength-tonic'
const ARMOR = 'fixture.guardian-armor'
const BLADE = 'fixture.blade-of-dusk'
const MODIFIERS = [
  'attack',
  'defense',
  'accuracy',
  'evasion',
  'celerity',
  'piercing',
  'reflection',
] as const

const player = (party: TPartyHttp) => party.members[0].player
const base = (amount: number) => ({
  label: 'Base da classe',
  operation: 'add',
  amount,
})
const peak = { label: 'Pico', operation: 'multiply', amount: 1.1 }

/** REQ-205: somas, depois produtos, piso 0 e arredondamento só no fim. */
function apply(
  components: TPartyHttp['members'][0]['player']['modifierBreakdown']['attack']
) {
  const sum = components
    .filter(({ operation }) => operation === 'add')
    .reduce((total, { amount }) => total + amount, 0)
  const factor = components
    .filter(({ operation }) => operation === 'multiply')
    .reduce((total, { amount }) => total * amount, 1)
  return Math.floor(Math.max(0, sum * factor) + 1e-9)
}

function expectConsistent(party: TPartyHttp) {
  const { modifierBreakdown, effectiveModifiers } = player(party)
  for (const modifier of MODIFIERS) {
    expect(modifierBreakdown[modifier].length).toBeGreaterThan(0)
    expect(apply(modifierBreakdown[modifier])).toBe(
      effectiveModifiers[modifier]
    )
  }
}

describe('FEAT-34 — modifierBreakdown (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp()
  })

  beforeEach(async () => {
    await resetCampaign(ctx.app)
  })

  afterAll(async () => {
    await ctx?.close()
  })

  const server = () => ctx.app.getHttpServer()
  const act = (party: TPartyHttp, body: object) =>
    request(server()).post(`/parties/${party.id}/actions`).send(body)
  const get = async (party: TPartyHttp): Promise<TPartyHttp> =>
    (await request(server()).get(`/parties/${party.id}`).expect(200)).body

  async function startedParty(): Promise<TPartyHttp> {
    const { id } = (
      await request(server()).post('/parties').send(WARRIOR_BODY).expect(201)
    ).body
    return (await request(server()).post(`/parties/${id}/session`).expect(200))
      .body
  }

  async function give(party: TPartyHttp, cardId: string) {
    await request(server())
      .post(`/lab/parties/${party.id}/members/${party.members[0].id}/grants`)
      .send({ type: 'card', cardId, quantity: 1 })
      .expect(200)
  }

  async function equip(party: TPartyHttp, cardId: string): Promise<TPartyHttp> {
    await give(party, cardId)
    return (
      await act(party, { type: 'prepare', operation: 'equip', cardId }).expect(
        200
      )
    ).body
  }

  it('REQ-204/REQ-205: Guerreiro recém-criado (criação e leitura)', async () => {
    const created = (
      await request(server()).post('/parties').send(WARRIOR_BODY).expect(201)
    ).body as TPartyHttp
    const read = await get(created)
    for (const party of [created, read]) {
      expect(player(party).modifierBreakdown.attack).toEqual([base(6), peak])
      expect(player(party).effectiveModifiers.attack).toBe(6)
      expect(player(party).modifierBreakdown.piercing).toEqual([base(0), peak])
      expectConsistent(party)
    }
  })

  it('REQ-204/REQ-205: arma B equipada', async () => {
    const party = await equip(await startedParty(), BLADE)
    expect(player(party).effectiveModifiers.attack).toBe(9)
    expect(player(party).modifierBreakdown.attack).toEqual([
      base(6),
      { label: 'Lâmina do Crepúsculo', operation: 'add', amount: 3 },
      peak,
    ])
    expectConsistent(party)
  })

  it('REQ-204/REQ-205: status do Tônico de Força entra e some ao expirar', async () => {
    const party = await startedParty()
    await give(party, TONIC)
    const activated = (
      await act(party, {
        type: 'prepare',
        operation: 'activate',
        cardId: TONIC,
        effectIndex: 0,
      }).expect(200)
    ).body as TPartyHttp
    expect(player(activated).modifierBreakdown.attack).toEqual([
      base(6),
      { label: 'Tônico de Força', operation: 'add', amount: 3 },
      peak,
    ])
    expectConsistent(activated)
    await act(party, { type: 'endTurn' }).expect(200)
    const expired = (await act(party, { type: 'endTurn' }).expect(200))
      .body as TPartyHttp
    expect(player(expired).statuses).toEqual([])
    expect(player(expired).modifierBreakdown.attack).toEqual([base(6), peak])
    expectConsistent(expired)
  })

  it('REQ-204/REQ-205: Armadura do Guardião', async () => {
    const party = await equip(await startedParty(), ARMOR)
    expect(player(party).modifierBreakdown.defense).toEqual([
      base(5),
      { label: 'Armadura do Guardião', operation: 'add', amount: 10 },
      peak,
      { label: 'Percentuais', operation: 'multiply', amount: 1.2 },
    ])
    expect(player(party).effectiveModifiers.defense).toBe(19)
    expectConsistent(party)
  })

  it('REQ-203/REQ-204: save antigo abre com avatarId null e composição preenchida', async () => {
    const party = await startedParty()
    const db = ctx.app.get<Database>(DRIZZLE)
    const [row] = await db
      .select()
      .from(parties)
      .where(eq(parties.id, party.id))
    const state = row.state as { members: { avatarId?: unknown }[] }
    for (const member of state.members) delete member.avatarId
    await db.update(parties).set({ state }).where(eq(parties.id, party.id))

    const read = await get(party)
    expect(read.members[0].avatarId).toBeNull()
    expect(player(read).modifierBreakdown.attack).toEqual([base(6), peak])
    expectConsistent(read)
  })
})
