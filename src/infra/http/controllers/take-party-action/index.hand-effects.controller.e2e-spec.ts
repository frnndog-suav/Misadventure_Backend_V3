import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import { makeEffect } from '../../../../../test/factories/make-card'
import { postParty, resetCampaign } from '../../../../../test/parties-e2e'

// CONTRATO FEAT-11, aditivo "Efeitos ativáveis das cartas da mão" (v1.130,
// REQ-276). O estado é montado direto no save, como nos e2e do deck (D-69).
// As cartas de teste vivem só na cópia temporária do conteúdo (D-220 f).

const POTION = 'fixture.healing-potion'
const STRENGTH = 'fixture.strength-basic'
/** Efeito ativável sem custo de mão: gasta 1 de Vigor e dá 5 de ouro. */
const SPARK = 'fixture.spark-enhanced'
/** Efeito com custo "descarte 1 carta qualquer". */
const CHAIN = 'fixture.chain-enhanced'
/** Efeito com gatilho: o jogador não ativa. */
const WATCH = 'fixture.watch-enhanced'

type TActivatable = {
  cardId: string
  effectIndex: number
  source: string
  handPayment: unknown
  allyTargetIds: string[]
}

type TParty = {
  id: string
  members: {
    player: {
      hand: string[]
      gold: number
      attributeDiscardPile: { cardId: string; copyId: string }[]
      attributeDiscardPileCount: number
      activatableEffects: TActivatable[]
      availableActions: string[]
    }
  }[]
}

type TRawPlayer = {
  hand: string[]
  discard: string[]
  inventory: { cardId: string; quantity: number }[]
  vigor: number
  gold: number
}

const entry = (cardId: string, source: string): TActivatable => ({
  cardId,
  effectIndex: 0,
  source,
  handPayment: null,
  allyTargetIds: [],
})

describe('FEAT-11 — efeitos ativáveis da mão (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(async (root) => {
      const file = join(root, 'fixture', 'attribute.json')
      const cards = JSON.parse(await readFile(file, 'utf8')) as object[]
      const base = {
        flavorText: null,
        rarity: 'uncommon',
        attributeKind: 'enhanced',
        attributeArt: 'exclusive',
        attributes: ['strength'],
      }
      cards.push(
        {
          ...base,
          id: SPARK,
          name: 'Fagulha',
          effects: [
            makeEffect({
              cost: [{ kind: 'spendVigor', amount: 1 }],
              activation: [{ kind: 'gainGold', amount: 5 }],
            }),
          ],
        },
        {
          ...base,
          id: CHAIN,
          name: 'Corrente',
          effects: [
            makeEffect({
              cost: [
                {
                  kind: 'discardFromHand',
                  requirements: [{ attribute: 'any', count: 1 }],
                  excludeAttributes: [],
                  constraint: 'none',
                  random: false,
                },
              ],
              activation: [{ kind: 'gainGold', amount: 5 }],
            }),
          ],
        },
        {
          ...base,
          id: WATCH,
          name: 'Vigia',
          effects: [
            makeEffect({
              trigger: { kind: 'onEnterThisZone' },
              cost: [{ kind: 'spendVigor', amount: 1 }],
              activation: [{ kind: 'gainGold', amount: 5 }],
            }),
          ],
        }
      )
      await writeFile(file, JSON.stringify(cards, null, 2))
    })
  })

  beforeEach(async () => {
    await resetCampaign(ctx.app)
  })

  afterAll(async () => {
    await ctx?.close()
  })

  const server = () => ctx.app.getHttpServer()
  const act = (id: string, body: object) =>
    request(server()).post(`/parties/${id}/actions`).send(body)
  const get = async (id: string): Promise<TParty> =>
    (await request(server()).get(`/parties/${id}`).expect(200)).body
  const activate = (id: string, cardId: string, handCards?: string[]) =>
    act(id, {
      type: 'prepare',
      operation: 'activate',
      cardId,
      effectIndex: 0,
      ...(handCards ? { payment: { handCards } } : {}),
    })

  /** Sessão iniciada com a mão, o inventário e o Vigor montados no save. */
  async function started(
    hand: string[],
    inventory: string[] = []
  ): Promise<TParty> {
    const created = await postParty(ctx.app)
    await request(server()).post(`/parties/${created.id}/session`).expect(200)
    const db = ctx.app.get<Database>(DRIZZLE)
    const [row] = await db
      .select()
      .from(parties)
      .where(eq(parties.id, created.id))
    const state = row.state as { members: { player: TRawPlayer }[] }
    const player = state.members[0].player
    player.hand = hand
    player.discard = []
    player.inventory = inventory.map((cardId) => ({ cardId, quantity: 1 }))
    player.vigor = 20
    player.gold = 0
    await db.update(parties).set({ state }).where(eq(parties.id, created.id))
    return get(created.id)
  }

  const me = (party: TParty) => party.members[0].player

  it('REQ-276: carta Aprimorada ativável na mão vira `source: "hand"` e liga `prepare`', async () => {
    const party = await started([SPARK, STRENGTH])

    expect(me(party).activatableEffects).toEqual([entry(SPARK, 'hand')])
    expect(me(party).availableActions).toContain('prepare')
  })

  it('REQ-276: a mão vem depois do inventário', async () => {
    const party = await started([SPARK], [POTION])

    expect(me(party).activatableEffects).toEqual([
      entry(POTION, 'inventory'),
      entry(SPARK, 'hand'),
    ])
  })

  it('REQ-276: duas cópias na mão geram uma única entrada', async () => {
    const party = await started([SPARK, SPARK])

    expect(me(party).activatableEffects).toEqual([entry(SPARK, 'hand')])
  })

  it('REQ-276: ativar tira uma cópia da mão, vai ao descarte e sai da lista', async () => {
    const party = await started([SPARK])

    const res = await activate(party.id, SPARK).expect(200)

    expect(me(res.body).hand).toEqual([])
    expect(me(res.body).attributeDiscardPileCount).toBe(1)
    expect(me(res.body).gold).toBe(5)
    expect(me(res.body).activatableEffects).toEqual([])
  })

  it('REQ-276: custo de mão com uma única cópia: fora da lista e `paymentInvalid` ao ativar', async () => {
    const party = await started([CHAIN])
    expect(me(party).activatableEffects).toEqual([])

    const res = await activate(party.id, CHAIN, [CHAIN]).expect(409)

    expect(res.body).toEqual({
      error: {
        code: 'ACTION_NOT_ALLOWED',
        message: 'Esta ação não é permitida agora.',
        details: { reason: 'paymentInvalid', cardId: CHAIN },
      },
    })
    expect(me(await get(party.id)).hand).toEqual([CHAIN])
  })

  it('REQ-276: com duas cópias, uma paga a outra e as duas vão ao descarte', async () => {
    const party = await started([CHAIN, CHAIN])
    expect(me(party).activatableEffects).toHaveLength(1)

    const res = await activate(party.id, CHAIN, [CHAIN]).expect(200)

    expect(me(res.body).hand).toEqual([])
    expect(me(res.body).attributeDiscardPileCount).toBe(2)
    const pile = me(res.body).attributeDiscardPile
    expect(pile.map(({ cardId }) => cardId)).toEqual([CHAIN, CHAIN])
    expect(pile[0].copyId).not.toBe(pile[1].copyId)
  })

  it('REQ-276: carta Básica na mão não aparece', async () => {
    const party = await started([STRENGTH])

    expect(me(party).activatableEffects).toEqual([])
  })

  it('REQ-276: efeito com gatilho não aparece e ativar recusa com `notActivatable`', async () => {
    const party = await started([WATCH])
    expect(me(party).activatableEffects).toEqual([])

    const res = await activate(party.id, WATCH).expect(409)

    expect(res.body.error.details).toEqual({ reason: 'notActivatable' })
  })

  it('REQ-276: carta que não está no inventário, equipamento nem mão recusa com `notOwned`', async () => {
    const party = await started([STRENGTH])

    const res = await activate(party.id, SPARK).expect(409)

    expect(res.body.error.details).toEqual({
      reason: 'notOwned',
      cardId: SPARK,
    })
  })
})
