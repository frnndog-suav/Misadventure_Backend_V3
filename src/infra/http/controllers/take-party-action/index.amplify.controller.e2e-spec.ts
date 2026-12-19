import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { DrizzlePartyMapper } from '@/infra/database/drizzle/mappers/drizzle-party-mapper'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import { addLibraryVariants } from '../../../../../test/library-abilities'
import {
  postParty,
  resetCampaign,
  withoutMarkets,
} from '../../../../../test/parties-e2e'

// CONTRATO FEAT-42, cenários "Opção", "Amplificado", "Sem Amplificar", "Recusas" e "Formato" (T-200).
// REQ-251 a REQ-254 (D-200, D-201).

const wolves = 'fixture.howling-wolves'
const axe = 'fixture.rune-axe'
const plainAxe = 'fixture.plain-axe'
/** cleave sem Amplificar, variação na lista global (ids únicos, D-208). */
const PLAIN_CLEAVE = 'plain-cleave'
const strength = 'fixture.strength-basic'
const dexterity = 'fixture.dexterity-basic'

describe('FEAT-42 — Amplificar no combate (e2e, T-200)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(async (root) => {
      const path = join(root, 'fixture', 'combatEvent.json')
      const [card] = JSON.parse(await readFile(path, 'utf8'))
      const [enemy] = card.enemies
      await writeFile(
        path,
        JSON.stringify([
          {
            ...card,
            enemies: [
              {
                ...enemy,
                count: 1,
                health: 200,
                modifiers: {
                  ...enemy.modifiers,
                  attack: 0,
                  defense: 0,
                  evasion: 0,
                  celerity: 0,
                },
              },
            ],
            goodOutcome: { text: 'Fim.', steps: [] },
            badOutcome: { text: 'Derrota.', steps: [] },
          },
        ])
      )
      // Só nesta cópia: a mesma arma sem Amplificar, para a recusa notAmplifiable.
      const equipmentPath = join(root, 'fixture', 'equipment.json')
      const equipment = JSON.parse(await readFile(equipmentPath, 'utf8'))
      const rune = equipment.find(({ id }: { id: string }) => id === axe)
      await addLibraryVariants(root, 'cleave', [
        { id: PLAIN_CLEAVE, amplify: null },
      ])
      equipment.push({ ...rune, id: plainAxe, abilityIds: [PLAIN_CLEAVE] })
      await writeFile(equipmentPath, JSON.stringify(equipment))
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

  async function stored(id: string) {
    const [row] = await db().select().from(parties).where(eq(parties.id, id))
    return row
  }

  /** Combate aberto, com o Machado Rúnico em uso, mão com 2 `S` e 1 `D` e Vigor 10. */
  async function combat(
    player: Record<string, unknown> = {},
    deckPile = [wolves]
  ) {
    await request(server())
      .patch('/lab/config')
      .send({ actionPointsPerTurn: 1 })
      .expect(200)
    const { id } = await postParty(ctx.app)
    await request(server()).post(`/parties/${id}/session`).expect(200)
    const state = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(await stored(id))
    ).state
    await db()
      .update(parties)
      .set({
        state: withoutMarkets({
          ...state,
          rngState: [0, 0, 0, 10],
          eventDecks: [{ zoneType: 'urban', cards: deckPile, discard: [] }],
          members: state.members.map((member) => {
            const rest = { ...member.player }
            delete rest.handCopies
            return {
              ...member,
              player: {
                ...rest,
                health: 18,
                vigor: 10,
                hand: [strength, strength, dexterity],
                equipment: { ...member.player.equipment, weapon: axe },
                modifiers: { ...member.player.modifiers, accuracy: 500 },
                ...player,
              },
            }
          }),
        }),
      })
      .where(eq(parties.id, id))
    const started = await act(id, { type: 'startEvent' }).expect(200)
    const revealed = await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    return { id, party: revealed.body }
  }

  const use = (
    party: {
      combat: { id: string; turn: { id: string }; enemies: { id: string }[] }
    },
    extra: object = {}
  ) => ({
    type: 'useAbility',
    combatId: party.combat.id,
    turnId: party.combat.turn.id,
    abilityId: 'cleave',
    equipmentSlot: 'weapon',
    targetId: party.combat.enemies[0].id,
    ...extra,
  })
  const copies = (party: {
    members: { player: { handCopies: { cardId: string; copyId: string }[] } }[]
  }) => party.members[0].player.handCopies
  const strengthCopies = (party: Parameters<typeof copies>[0]) =>
    copies(party)
      .filter(({ cardId }) => cardId === strength)
      .map(({ copyId }) => copyId)
  const abilityDamage = (
    updates: { type: string; source?: string; damage?: number }[]
  ) =>
    updates
      .filter(
        ({ type, source }) =>
          type === 'combatDamageResolved' && source === 'ability'
      )
      .map(({ damage }) => damage)

  it('REQ-251 (Opção): mão com 2 S e 1 D, Vigor 10 → maxUnits 3, payableUnits 2 e as 2 S elegíveis', async () => {
    const { party } = await combat()

    expect(party.combat.abilities[0]).toMatchObject({
      abilityId: 'cleave',
      equipmentSlot: 'weapon',
      amplify: {
        maxUnits: 3,
        payableUnits: 2,
        text: 'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
        unitPaymentCosts: [
          {
            costIndex: 0,
            type: 'handCards',
            count: 1,
            eligibleCopyIds: strengthCopies(party),
          },
        ],
      },
    })
    expect(strengthCopies(party)).toHaveLength(2)
  })

  it('REQ-253/REQ-254 (Amplificado): units 2 com as 2 S → 200, Vigor 8, 2 S no descarte, amplifiedUnits 2 e dano com Poder 13', async () => {
    const amplified = await combat()
    const response = await act(
      amplified.id,
      use(amplified.party, {
        amplify: {
          units: 2,
          payment: { handCards: strengthCopies(amplified.party) },
        },
      })
    ).expect(200)
    const player = response.body.members[0].player

    expect(player.vigor).toBe(8)
    expect(player.hand).toEqual([dexterity])
    expect(player.attributeDiscardPileCount).toBe(2)
    expect(response.body.combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatAbilityUsed',
        abilityId: 'cleave',
        amplifiedUnits: 2,
      })
    )
    expect(
      (await get(amplified.id).expect(200)).body.members[0].player.vigor
    ).toBe(8)

    // Poder 13 (5 + 2×4) contra Poder 5, com o mesmo estado e o mesmo RNG.
    const control = await combat()
    const plain = await act(control.id, use(control.party)).expect(200)
    const [amplifiedDamage] = abilityDamage(response.body.combatUpdates)
    const [plainDamage] = abilityDamage(plain.body.combatUpdates)
    expect(plainDamage).toBeGreaterThan(0)
    expect(amplifiedDamage).toBeGreaterThan(plainDamage!)
  })

  it('REQ-254 (Sem Amplificar): sem amplify → 200, amplifiedUnits 0, mão intacta e Vigor 8', async () => {
    const { id, party } = await combat()

    const response = await act(id, use(party)).expect(200)

    expect(response.body.combatUpdates).toContainEqual(
      expect.objectContaining({ type: 'combatAbilityUsed', amplifiedUnits: 0 })
    )
    expect(response.body.members[0].player.hand).toEqual(
      party.members[0].player.hand
    )
    expect(response.body.members[0].player.vigor).toBe(8)
  })

  it('REQ-252: units 0 com amplify.payment vazio → igual a sem amplify', async () => {
    const { id, party } = await combat()

    const response = await act(
      id,
      use(party, { amplify: { units: 0, payment: {} } })
    ).expect(200)

    expect(response.body.combatUpdates).toContainEqual(
      expect.objectContaining({ type: 'combatAbilityUsed', amplifiedUnits: 0 })
    )
    expect(response.body.members[0].player.attributeDiscardPileCount).toBe(0)
  })

  describe('Recusas', () => {
    async function refused(
      amplify: object,
      reason: string,
      player: Record<string, unknown> = {},
      action: object = {}
    ) {
      const { id, party } = await combat(player)
      const before = (await get(id).expect(200)).body
      const response = await act(id, use(party, { amplify, ...action })).expect(
        409
      )

      expect(response.body).toEqual({
        error: {
          code: 'ACTION_NOT_ALLOWED',
          message: 'Esta ação não é permitida agora.',
          details: { reason },
        },
      })
      expect((await get(id).expect(200)).body).toEqual(before)
    }

    it('REQ-253: units 4 → 409 amplifyUnitsExceeded, nada cobrado', async () => {
      await refused({ units: 4 }, 'amplifyUnitsExceeded')
    })

    it('REQ-253: units 3 com só 2 S → 409 notEnoughAmplifyCost, nada cobrado', async () => {
      await refused({ units: 3 }, 'notEnoughAmplifyCost')
    })

    it('REQ-253: units 1 sem escolher a carta → 409 paymentInvalid, nada cobrado', async () => {
      await refused({ units: 1 }, 'paymentInvalid')
    })

    it('REQ-253: units 1 com 2 cópias → 409 paymentInvalid, nada cobrado', async () => {
      const { id, party } = await combat()
      const before = (await get(id).expect(200)).body

      const response = await act(
        id,
        use(party, {
          amplify: { units: 1, payment: { handCards: strengthCopies(party) } },
        })
      ).expect(409)

      expect(response.body.error.details).toEqual({ reason: 'paymentInvalid' })
      expect((await get(id).expect(200)).body).toEqual(before)
    })

    it('REQ-253: units 1 com a cópia de D → 409 paymentInvalid, nada cobrado', async () => {
      const { id, party } = await combat()
      const before = (await get(id).expect(200)).body
      const dexterityCopy = copies(party).find(
        ({ cardId }) => cardId === dexterity
      )!.copyId

      const response = await act(
        id,
        use(party, {
          amplify: { units: 1, payment: { handCards: [dexterityCopy] } },
        })
      ).expect(409)

      expect(response.body.error.details).toEqual({ reason: 'paymentInvalid' })
      expect((await get(id).expect(200)).body).toEqual(before)
    })

    it('REQ-253: units 1 numa habilidade sem amplify → 409 notAmplifiable, nada cobrado', async () => {
      const { id: probe } = await combat()
      const row = await stored(probe)
      await refused(
        { units: 1 },
        'notAmplifiable',
        {
          equipment: {
            ...(row.state as { members: { player: { equipment: object } }[] })
              .members[0].player.equipment,
            weapon: plainAxe,
          },
        },
        { abilityId: PLAIN_CLEAVE }
      )
    })

    it('REQ-253: o custo normal vem antes (sem Vigor → notEnoughVigor)', async () => {
      await refused({ units: 4 }, 'notEnoughVigor', { vigor: 1 })
    })
  })

  describe('Formato', () => {
    it('REQ-252: units -1 → 400 ACTION_INVALID com amplify.units notNonNegativeInteger', async () => {
      const { id, party } = await combat()

      const response = await act(
        id,
        use(party, { amplify: { units: -1 } })
      ).expect(400)

      expect(response.body.error).toMatchObject({
        code: 'ACTION_INVALID',
        details: {
          fields: [{ field: 'amplify.units', reason: 'notNonNegativeInteger' }],
        },
      })
    })

    it('REQ-252: amplify que não é objeto → 400 amplify notObject', async () => {
      const { id, party } = await combat()

      const response = await act(id, use(party, { amplify: 2 })).expect(400)

      expect(response.body.error.details.fields).toEqual([
        { field: 'amplify', reason: 'notObject' },
      ])
    })

    it('REQ-252: amplify.payment malformado → 400 com o caminho amplify.payment.*', async () => {
      const { id, party } = await combat()

      const response = await act(
        id,
        use(party, { amplify: { units: 1, payment: { handCards: 'x' } } })
      ).expect(400)

      expect(response.body.error.details.fields).toEqual([
        { field: 'amplify.payment.handCards', reason: 'notArray' },
      ])
    })
  })
})
