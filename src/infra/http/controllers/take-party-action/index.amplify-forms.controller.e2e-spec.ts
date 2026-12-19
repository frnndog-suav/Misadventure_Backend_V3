import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { DrizzlePartyMapper } from '@/infra/database/drizzle/mappers/drizzle-party-mapper'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import {
  postParty,
  resetCampaign,
  withoutMarkets,
} from '../../../../../test/parties-e2e'
import { addLibraryVariants } from '../../../../../test/library-abilities'

// CONTRATO FEAT-42, "só nos e2e do backend": Canalizada, Contínua, uso fora de combate e habilidade da montaria (T-201).
// REQ-251, REQ-252, REQ-255 (D-202). O ajudante de IA (REQ-256) é coberto no unitário de `ai-turn`.

const wolves = 'fixture.howling-wolves'
const channelAxe = 'fixture.channel-axe'
/** A Canalizada é uma variação de cleave na lista global (ids únicos, D-208). */
const CHANNEL = 'channel-cleave'
const guardAxe = 'fixture.guard-axe'
const mendAxe = 'fixture.mend-axe'
const steed = 'fixture.amplify-steed'
const strength = 'fixture.strength-basic'
const dexterity = 'fixture.dexterity-basic'

const heal = (amount: number) => ({
  text: `Recupere ${amount} de vida.`,
  trigger: null,
  cost: [],
  activation: [{ kind: 'heal', amount }],
  duration: { kind: 'immediate' },
  mark: null,
})
const attackBuff = {
  text: 'Ataque +2.',
  trigger: null,
  cost: [],
  activation: [
    { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
  ],
  duration: { kind: 'infinite' },
  mark: 'buff',
}

describe('FEAT-42 — formas, fora de combate e montaria (e2e, T-201)', () => {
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
      const equipmentPath = join(root, 'fixture', 'equipment.json')
      const equipment = JSON.parse(await readFile(equipmentPath, 'utf8'))
      const rune = equipment.find(
        ({ id }: { id: string }) => id === 'fixture.rune-axe'
      )
      const cleave = await addLibraryVariants(root, 'cleave', [])
      const amplify = cleave.amplify as object
      await addLibraryVariants(root, 'cleave', [
        {
          id: CHANNEL,
          form: 'channeled',
          channel: { chargesRequired: 2, releaseForm: 'targeted' },
          usesPerTurn: 2,
        },
        {
          id: 'guard',
          form: 'continuous',
          target: 'self',
          power: null,
          duration: { kind: 'forCombatCycles', cycles: 2 },
          amplify: {
            ...amplify,
            powerPerUnit: 0,
            effectsPerUnit: [attackBuff],
          },
        },
        {
          id: 'mend',
          timing: 'outsideCombat',
          target: 'self',
          power: null,
          effects: [heal(1)],
          amplify: { ...amplify, powerPerUnit: 0, effectsPerUnit: [heal(2)] },
        },
      ])
      await addLibraryVariants(root, 'pony-rest', [
        {
          id: 'steed-rest',
          effects: [heal(1)],
          amplify: { ...amplify, powerPerUnit: 0, effectsPerUnit: [heal(2)] },
        },
      ])
      const variant = (id: string, abilityId: string) => ({
        ...rune,
        id,
        abilityIds: [abilityId],
      })
      equipment.push(
        variant(channelAxe, CHANNEL),
        variant(guardAxe, 'guard'),
        variant(mendAxe, 'mend')
      )
      await writeFile(equipmentPath, JSON.stringify(equipment))
      const mountPath = join(root, 'fixture', 'mount.json')
      const mounts = JSON.parse(await readFile(mountPath, 'utf8'))
      const pony = mounts.find(
        ({ id }: { id: string }) => id === 'fixture.war-pony'
      )
      mounts.push({ ...pony, id: steed, abilityIds: ['steed-rest'] })
      await writeFile(mountPath, JSON.stringify(mounts))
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

  /** Sessão aberta, mão com 2 `S` e 1 `D`, Vigor 10, vida 10 e o equipamento pedido. */
  async function session(weapon: string, player: Record<string, unknown> = {}) {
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
          eventDecks: [{ zoneType: 'urban', cards: [wolves], discard: [] }],
          members: state.members.map((member) => {
            const rest = { ...member.player }
            delete rest.handCopies
            return {
              ...member,
              player: {
                ...rest,
                health: 10,
                vigor: 10,
                hand: [strength, strength, dexterity],
                equipment: { ...member.player.equipment, weapon },
                modifiers: { ...member.player.modifiers, accuracy: 500 },
                ...player,
              },
            }
          }),
        }),
      })
      .where(eq(parties.id, id))
    return { id, party: (await get(id).expect(200)).body }
  }

  async function combat(weapon: string, player: Record<string, unknown> = {}) {
    const { id } = await session(weapon, player)
    const started = await act(id, { type: 'startEvent' }).expect(200)
    const revealed = await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    return { id, party: revealed.body }
  }

  type TCombatParty = {
    combat: { id: string; turn: { id: string }; enemies: { id: string }[] }
  }
  const use = (
    party: TCombatParty,
    extra: object = {},
    abilityId = 'cleave'
  ) => ({
    type: 'useAbility',
    combatId: party.combat.id,
    turnId: party.combat.turn.id,
    abilityId,
    equipmentSlot: 'weapon',
    ...(abilityId === 'cleave' || abilityId === CHANNEL
      ? { targetId: party.combat.enemies[0].id }
      : {}),
    ...extra,
  })
  type TPlayerBody = {
    members: { player: { handCopies: { cardId: string; copyId: string }[] } }[]
  }
  const strengthCopies = (party: TPlayerBody) =>
    party.members[0].player.handCopies
      .filter(({ cardId }) => cardId === strength)
      .map(({ copyId }) => copyId)
  const reason = (value: string) => ({
    error: {
      code: 'ACTION_NOT_ALLOWED',
      message: 'Esta ação não é permitida agora.',
      details: { reason: value },
    },
  })

  describe('Canalizada (REQ-255, D-202)', () => {
    it('REQ-255: 1º uso → amplify null; units 1 → 409 notAmplifiable e nada cobrado', async () => {
      const { id, party } = await combat(channelAxe)
      expect(party.combat.abilities[0]).toMatchObject({
        abilityId: CHANNEL,
        amplify: null,
      })
      const before = (await get(id).expect(200)).body

      const response = await act(
        id,
        use(
          party,
          {
            amplify: {
              units: 1,
              payment: { handCards: strengthCopies(party).slice(0, 1) },
            },
          },
          CHANNEL
        )
      ).expect(409)

      expect(response.body).toEqual(reason('notAmplifiable'))
      expect((await get(id).expect(200)).body).toEqual(before)
    })

    it('REQ-255: 2º uso (completa as cargas) → opção com payableUnits e units 2 aceito com amplifiedUnits 2', async () => {
      const first = await combat(channelAxe)
      const charged = await act(first.id, use(first.party, {}, CHANNEL)).expect(
        200
      )
      expect(charged.body.combat.abilities[0]).toMatchObject({
        abilityId: CHANNEL,
        amplify: { maxUnits: 3, payableUnits: 2 },
      })

      const response = await act(
        first.id,
        use(
          charged.body,
          {
            amplify: {
              units: 2,
              payment: { handCards: strengthCopies(charged.body) },
            },
          },
          CHANNEL
        )
      ).expect(200)

      expect(response.body.members[0].player.vigor).toBe(6)
      expect(response.body.members[0].player.attributeDiscardPileCount).toBe(2)
      expect(response.body.combatUpdates).toContainEqual(
        expect.objectContaining({
          type: 'combatAbilityUsed',
          amplifiedUnits: 2,
        })
      )
    })
  })

  describe('Contínua (REQ-255, D-202)', () => {
    it('REQ-255: units 2 → paga na ativação e cada unidade cria um status com a duração da habilidade', async () => {
      const { id, party } = await combat(guardAxe)

      const response = await act(
        id,
        use(
          party,
          {
            amplify: {
              units: 2,
              payment: { handCards: strengthCopies(party) },
            },
          },
          'guard'
        )
      ).expect(200)
      const player = response.body.members[0].player

      expect(player.vigor).toBe(8)
      expect(player.attributeDiscardPileCount).toBe(2)
      expect(
        player.statuses.filter(({ mark }: { mark: string }) => mark === 'buff')
      ).toHaveLength(2)
      expect(response.body.combatUpdates).toContainEqual(
        expect.objectContaining({
          type: 'combatAbilityUsed',
          abilityId: 'guard',
          amplifiedUnits: 2,
        })
      )
    })
  })

  describe('Fora de combate: prepare useAbility (REQ-251, REQ-252, REQ-255)', () => {
    const mend = (extra: object = {}) => ({
      type: 'prepare',
      operation: 'useAbility',
      abilityId: 'mend',
      equipmentSlot: 'weapon',
      ...extra,
    })

    it('REQ-251: usableAbilities traz amplify com maxUnits, payableUnits e as cópias elegíveis', async () => {
      const { party } = await session(mendAxe)
      const [ability] = party.members[0].player.usableAbilities

      expect(ability).toMatchObject({
        abilityId: 'mend',
        equipmentSlot: 'weapon',
        amplify: {
          maxUnits: 3,
          payableUnits: 2,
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
    })

    it('REQ-255: units 2 com as 2 S → 200, Vigor 8, 2 S no descarte e cura 1 + 2×2', async () => {
      const { id, party } = await session(mendAxe)

      const response = await act(
        id,
        mend({
          amplify: {
            units: 2,
            payment: { handCards: strengthCopies(party) },
          },
        })
      ).expect(200)
      const player = response.body.members[0].player

      expect(player.vigor).toBe(8)
      expect(player.health).toBe(15)
      expect(player.attributeDiscardPileCount).toBe(2)
    })

    it('REQ-252: sem amplify → só o custo normal (cura 1, mão intacta)', async () => {
      const { id } = await session(mendAxe)

      const response = await act(id, mend()).expect(200)
      const player = response.body.members[0].player

      expect(player.vigor).toBe(8)
      expect(player.health).toBe(11)
      expect(player.attributeDiscardPileCount).toBe(0)
    })

    it.each([
      [{ units: 4 }, 'amplifyUnitsExceeded'],
      [{ units: 3 }, 'notEnoughAmplifyCost'],
      [{ units: 1 }, 'paymentInvalid'],
    ])(
      'REQ-253: amplify %j → 409 %s, nada cobrado',
      async (amplify, expected) => {
        const { id } = await session(mendAxe)
        const before = (await get(id).expect(200)).body

        const response = await act(id, mend({ amplify })).expect(409)

        expect(response.body).toEqual(reason(expected))
        expect((await get(id).expect(200)).body).toEqual(before)
      }
    )

    it('REQ-252: units -1 → 400 ACTION_INVALID com amplify.units notNonNegativeInteger', async () => {
      const { id } = await session(mendAxe)

      const response = await act(id, mend({ amplify: { units: -1 } })).expect(
        400
      )

      expect(response.body.error).toMatchObject({
        code: 'ACTION_INVALID',
        details: {
          fields: [{ field: 'amplify.units', reason: 'notNonNegativeInteger' }],
        },
      })
    })
  })

  describe('Habilidade da montaria (REQ-255)', () => {
    const mount = { cardId: steed, inventory: [], tcgFolder: [] }
    const rest = (extra: object = {}) => ({
      type: 'prepare',
      operation: 'useAbility',
      abilityId: 'steed-rest',
      mountAbility: true,
      ...extra,
    })

    it('REQ-251/REQ-255: fora de combate → usableAbilities com mountAbility e amplify; units 1 cura 1 + 2', async () => {
      const { id, party } = await session('fixture.rune-axe', { mount })
      const ability = party.members[0].player.usableAbilities.find(
        ({ abilityId }: { abilityId: string }) => abilityId === 'steed-rest'
      )
      expect(ability).toMatchObject({
        mountAbility: true,
        amplify: { maxUnits: 3, payableUnits: 2 },
      })

      const response = await act(
        id,
        rest({
          amplify: {
            units: 1,
            payment: { handCards: strengthCopies(party).slice(0, 1) },
          },
        })
      ).expect(200)

      expect(response.body.members[0].player.health).toBe(13)
      expect(response.body.members[0].player.attributeDiscardPileCount).toBe(1)
    })
  })
})
