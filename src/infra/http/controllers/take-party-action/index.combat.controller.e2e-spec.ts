import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { TakePartyActionUseCase } from '@/domain/campaign/application/use-cases/take-party-action'
import { maxHealthOf } from '@/domain/campaign/enterprise/entities/party-member'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { DrizzlePartyMapper } from '@/infra/database/drizzle/mappers/drizzle-party-mapper'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import { makeMountCard } from '../../../../../test/factories/make-card'
import {
  postParty,
  resetCampaign,
  withoutMarkets,
} from '../../../../../test/parties-e2e'

const wolves = 'fixture.howling-wolves'
const traveler = 'fixture.wounded-traveler'
const ore = 'fixture.iron-ore'
const fish = 'fixture.silver-fish'
const potion = 'fixture.healing-potion'

describe('Combate solo (HTTP e save)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp(async (root) => {
      const attributesPath = join(root, 'fixture', 'attribute.json')
      const attributes = JSON.parse(await readFile(attributesPath, 'utf8'))
      for (const attribute of ['wisdom', 'luck'])
        attributes.push({
          ...attributes[0],
          id: 'fixture.' + attribute + '-basic',
          name: attribute,
          attributes: [attribute],
        })
      await writeFile(attributesPath, JSON.stringify(attributes))
      const classesPath = join(root, 'fixture', 'class.json')
      const classes = JSON.parse(await readFile(classesPath, 'utf8'))
      classes.find(
        (entry: { playerClass: string }) => entry.playerClass === 'warrior'
      ).specializations = ['wisdom', 'dexterity', 'spirit', 'sanity'].map(
        (attr) => ({
          id: attr,
          name: attr,
          additionalAttributes: [attr],
          reinforcedAttributes: ['strength'],
          effects: [],
        })
      )
      await writeFile(classesPath, JSON.stringify(classes))
      const path = join(root, 'fixture', 'combatEvent.json')
      const [card] = JSON.parse(await readFile(path, 'utf8'))
      const [enemy] = card.enemies
      const modifiers = {
        ...enemy.modifiers,
        attack: 0,
        defense: 0,
        evasion: 0,
      }
      await writeFile(
        path,
        JSON.stringify([
          {
            ...card,
            enemies: [
              { ...enemy, count: 1, health: 1, modifiers },
              {
                ...enemy,
                count: 1,
                health: 1,
                modifiers: { ...modifiers, reflection: 1 },
              },
            ],
            goodOutcome: {
              text: 'Compre uma recompensa.',
              steps: [{ type: 'drawRewards', count: 1 }],
            },
            badOutcome: { text: 'Derrota.', steps: [] },
          },
        ])
      )
      const dimensionPath = join(root, 'fixture', 'dimension.json')
      const [dimension] = JSON.parse(await readFile(dimensionPath, 'utf8'))
      dimension.eventDecks[0].cards.find(
        ({ cardId }: { cardId: string }) => cardId === wolves
      ).copies = 2
      await writeFile(dimensionPath, JSON.stringify([dimension]))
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

  async function setup({
    legacy = false,
    pile = [wolves],
    discard = [] as string[],
  } = {}) {
    await request(server())
      .patch('/lab/config')
      .send({ inventoryCapacity: 1, actionPointsPerTurn: 1 })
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
          schemaVersion: legacy ? 8 : 9,
          rngState: [0, 0, 0, 10],
          eventDecks: [{ zoneType: 'urban', cards: pile, discard }],
          rewardDecks: [{ zoneType: 'urban', cards: [ore] }],
          members: state.members.map((member) => ({
            ...member,
            player: {
              ...member.player,
              health: 1,
              modifiers: {
                ...member.player.modifiers,
                accuracy: 100,
                defense: 100,
              },
              inventory: [{ cardId: fish, quantity: 1 }],
            },
          })),
        }),
      })
      .where(eq(parties.id, id))
    return id
  }

  async function boostSetup(active = true, accuracy = 100, extended = false) {
    const id = await setup()
    const started = await act(id, { type: 'startEvent' }).expect(200)
    await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    const state = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(await stored(id))
    ).state
    const hand = [
      'strength',
      'strength',
      'endurance',
      'wisdom',
      'luck',
      ...Array<string>(8).fill('strength'),
      ...Array<string>(4).fill('endurance'),
    ]
      .slice(0, extended ? undefined : 5)
      .map((attr) => 'fixture.' + attr + '-basic')
    const handCopies = hand.map((cardId, i) => ({ cardId, copyId: 'c' + i }))
    await db()
      .update(parties)
      .set({
        state: {
          ...state,
          members: state.members.map((m) => ({
            ...m,
            player: {
              ...m.player,
              hand,
              handCopies,
              peak: 10,
              modifiers: { ...m.player.modifiers, accuracy, attack: 6 },
              playerClasses: [
                { playerClass: 'warrior' as const, deckLockMet: active },
              ],
            },
          })),
        },
      })
      .where(eq(parties.id, id))
    const { combat } = (await get(id).expect(200)).body
    const ids = { combatId: combat.id, turnId: combat.turn.id }
    const preview = (boostCopyIds: string[]) =>
      request(server())
        .post('/parties/' + id + '/combat/attack-boost-preview')
        .send({ ...ids, boostCopyIds })
    const attack = (boostCopyIds?: string[]) =>
      act(id, {
        ...ids,
        type: 'combatAttack',
        targetId: combat.enemies[0].id,
        boostCopyIds,
      })
    return { id, combat, preview, attack, handCopies }
  }

  it('REQ-317 — FEAT-52 1, ordem', async () => {
    const { combat, handCopies } = await boostSetup()
    expect(combat.boostableCards).toEqual(
      handCopies
        .filter((x) => x.copyId !== 'c4')
        .map(({ copyId }) => ({
          copyId,
          role: copyId === 'c3' ? 'secondary' : 'main',
        }))
    )
  })
  it('REQ-318 — FEAT-52 2–4, grupos, teto, piso e prévia pura', async () => {
    const { id, preview } = await boostSetup(true, 100, true)
    const before = await stored(id)
    const strength = [
      'c0',
      'c1',
      'c5',
      'c6',
      'c7',
      'c8',
      'c9',
      'c10',
      'c11',
      'c12',
    ]
    for (const [n, bonusPercent] of [
      [1, 20],
      [2, 60],
      [3, 110],
      [5, 195],
      [10, 245],
    ]) {
      const { body } = await preview(strength.slice(0, n)).expect(200)
      expect(body).toMatchObject({ bonusPercent, capped: false })
      if (n === 3)
        expect(body.parts).toContainEqual({
          percent: 40,
          text: 'Trinca de Força',
        })
    }
    expect((await preview(['c0', 'c2']).expect(200)).body.bonusPercent).toBe(60)
    expect(
      (
        await preview([
          ...strength.slice(0, 5),
          'c2',
          'c13',
          'c14',
          'c15',
          'c16',
        ]).expect(200)
      ).body
    ).toMatchObject({ bonusPercent: 300, capped: true })
    expect((await preview(['c3']).expect(200)).body).toMatchObject({
      attack: 6,
      boostedAttack: 7,
      bonusPercent: 10,
    })
    await preview([]).expect(400)
    expect(await stored(id)).toEqual(before)
  })

  it.each([0, 100])(
    'REQ-319 — FEAT-52 5, descarte com precisão %i',
    async (accuracy) => {
      const { id, attack, handCopies } = await boostSetup(true, accuracy)
      const { body } = await attack(['c0', 'c1']).expect(200)
      expect(body.combatUpdates[0]).toMatchObject({
        type: 'combatAttackBoosted',
        cards: handCopies.slice(0, 2),
        bonusPercent: 60,
      })
      expect(body.combatUpdates[1]).toMatchObject({
        type: 'combatDamageResolved',
        hit: accuracy > 0,
        damage: accuracy ? 10 : 0,
      })
      if (accuracy) {
        const combat = body.combat
        await act(id, {
          type: 'combatAttack',
          combatId: combat.id,
          turnId: combat.turn.id,
          targetId: combat.enemies[1].id,
        }).expect(200)
        expect((await get(id)).body.combat).toBeNull()
      }
      const player = DrizzlePartyMapper.toDomain(await stored(id)).members[0]
        .player
      expect(player.hand).toEqual(handCopies.slice(2).map((x) => x.cardId))
      expect(player.discard.slice(-2)).toEqual(
        handCopies.slice(0, 2).map((x) => x.cardId)
      )
    }
  )

  it('REQ-319 — FEAT-52 6, recusas atômicas', async () => {
    const { id, preview, attack } = await boostSetup()
    const before = await stored(id)
    for (const send of [preview, attack]) {
      expect((await send(['c4']).expect(409)).body.error.details.reason).toBe(
        'boostCardNotEligible'
      )
      expect(
        (await send(['unknown']).expect(409)).body.error.details.reason
      ).toBe('boostCardNotInHand')
      expect(
        (await send(['c1', 'c1']).expect(400)).body.error.details.fields
      ).toContainEqual({ field: 'boostCopyIds.1', reason: 'duplicateCard' })
    }
    expect(await stored(id)).toEqual(before)
  })
  /** Grava "Presença Opressora" nos inimigos dados do combate em andamento. */
  async function oppress(id: string, blocks: number[]) {
    const { state } = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(await stored(id))
    )
    const presence = {
      id: 't267-presence',
      name: 'Presença Opressora',
      text: 'Os ataques contra ele não podem receber Reforço.',
      form: 'passive',
      element: null,
      cost: [],
      power: null,
      effects: [
        {
          text: 'Os ataques contra ele não podem receber Reforço.',
          trigger: null,
          cost: [],
          activation: [{ kind: 'forbidAttackBoost' }],
          duration: { kind: 'infinite' },
          mark: 'buff',
        },
      ],
      cooldown: 0,
      timing: 'combat',
      classRestriction: [],
      specializationRestriction: [],
      usesPerTurn: 1,
      target: 'self',
      duration: null,
      channel: null,
      amplify: null,
      telegraphed: false,
    }
    const battle = state.combat as unknown as {
      card: { enemies: { abilities: unknown[] }[] }
    }
    for (const block of blocks)
      battle.card.enemies[block].abilities.push(presence)
    await db().update(parties).set({ state }).where(eq(parties.id, id))
    return (await get(id).expect(200)).body.combat
  }

  it('REQ-338 — FEAT-59 1 e 4: boostTargetIds', async () => {
    const { id, combat } = await boostSetup()
    const [e1, e2] = combat.enemies.map((enemy: { id: string }) => enemy.id)
    expect(combat.boostTargetIds).toEqual([e1, e2])
    const one = await oppress(id, [0])
    expect(one.boostTargetIds).toEqual([e2])
    expect(one.attackTargetIds).toEqual([e1, e2])
    expect(one.enemies[0]).toMatchObject({ statuses: [], revealedInfo: [] })
    expect(JSON.stringify(one.unavailableOptions)).not.toContain('Reforço')
    expect((await oppress(id, [1])).boostTargetIds).toEqual([])
  })

  it('REQ-338: sem carta para o Reforço, boostTargetIds não muda', async () => {
    const { combat } = await boostSetup(false)
    expect(combat.boostableCards).toEqual([])
    expect(combat.boostTargetIds).toEqual(combat.attackTargetIds)
  })

  it('REQ-339 — FEAT-59 2 e 3: recusa no ataque e na prévia, sem gastar nada', async () => {
    const { id, combat, attack, preview } = await boostSetup()
    await oppress(id, [0])
    const [{ id: e1 }, { id: e2 }] = combat.enemies
    const before = await stored(id)
    const reasonOf = async (sent: ReturnType<typeof attack>) =>
      (await sent.expect(409)).body.error.details.reason
    const previewOn = (targetId: unknown, boostCopyIds = ['c0']) =>
      request(server())
        .post('/parties/' + id + '/combat/attack-boost-preview')
        .send({
          combatId: combat.id,
          turnId: combat.turn.id,
          boostCopyIds,
          targetId,
        })
    expect(await reasonOf(attack(['c0', 'c1']))).toBe('boostForbidden')
    expect(await reasonOf(attack(['nope']))).toBe('boostForbidden')
    expect(await reasonOf(previewOn(e1))).toBe('boostForbidden')
    expect(await reasonOf(previewOn(e1, ['nope']))).toBe('boostForbidden')
    expect(await reasonOf(previewOn('nobody'))).toBe('combatTargetUnavailable')
    expect((await previewOn(3).expect(400)).body.error.details.fields).toEqual([
      { field: 'targetId', reason: 'notString' },
    ])
    expect((await previewOn(e2).expect(200)).body).toEqual(
      (await preview(['c0']).expect(200)).body
    )
    expect(await stored(id)).toEqual(before)
    const { body } = await attack().expect(200)
    expect(body.combatUpdates[0]).toMatchObject({
      type: 'combatDamageResolved',
      targetId: e1,
    })
  })

  it('REQ-317 — FEAT-52 7, trava', async () => {
    const { id, combat } = await boostSetup(false)
    expect(combat.boostableCards).toEqual([])
    const { body } = await get(id).expect(200)
    expect(body.members[0].player.classTechniques[0]).toMatchObject({
      available: false,
    })
  })

  it.each([false, true])(
    'REQ-319 — FEAT-52 8, ataque comum com lista vazia explícita %s',
    async (explicit) => {
      const { attack } = await boostSetup()
      const { body } = await attack(explicit ? [] : undefined).expect(200)
      expect(body.combatUpdates[0]).toMatchObject({
        type: 'combatDamageResolved',
        damage: 6,
      })
    }
  )
  it('REQ-318 — configuração de Reforço', async () => {
    for (const boostMainPercent of [-1, 1.5, 1001])
      await request(server())
        .patch('/lab/config')
        .send({ boostMainPercent })
        .expect(400)
    await request(server())
      .patch('/lab/config')
      .send({ boostMainPercent: 1000, boostMaxPercent: 0 })
      .expect(200)
    const { preview } = await boostSetup()
    expect((await preview(['c0']).expect(200)).body).toMatchObject({
      bonusPercent: 0,
      capped: true,
      boostedAttack: 7,
    })
  })

  async function helperTurn(id: string, healingPotion = false) {
    const row = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(await stored(id))
    )
    const [actor] = row.state.members
    const hostId = '31a74bff-27bd-4ea4-a294-3e0045497f4c'
    // Preserva o ID do combatente em todas as referências do encontro ativo.
    row.state.members = [
      {
        ...actor,
        kind: 'aiHelper',
        player: {
          ...actor.player,
          health: healingPotion ? 10 : maxHealthOf(actor.player),
          vigor: actor.player.peak,
          inventory: healingPotion ? [{ cardId: potion, quantity: 1 }] : [],
        },
      },
      { ...actor, id: hostId, kind: 'human' },
    ]
    row.state.hostMemberId = hostId
    row.state.turnOrder = [actor.id, hostId]
    return { party: DrizzlePartyMapper.toDomain(row), hostId }
  }

  it('REQ-182/D-156: inicia um encontro disponível antes de passar a vez', async () => {
    const id = await setup()
    const before = await get(id).expect(200)
    expect(before.body.members[0].player.availableActions).toContain(
      'startEvent'
    )
    const { party, hostId } = await helperTurn(id)
    const solo = DrizzlePartyMapper.toDrizzle(party)
    const host = solo.state.members.find(({ id }) => id === hostId)!
    host.player.zoneId = solo.state.dimension.map.zones.find(
      ({ zoneId }) => zoneId !== host.player.zoneId
    )!.zoneId
    const fight = DrizzlePartyMapper.toDomain(solo)
    const result = await ctx.app
      .get(TakePartyActionUseCase)
      .executeAiTurn(fight)

    expect(result.isRight()).toBe(true)
    expect(fight.lastCombatResult?.resolution).toBe('victory')
    expect(fight.pendingRewards).toHaveLength(0)
    expect(fight.turn.memberId.toString()).toBe(hostId)
  })

  it.each([
    ['grupo novo', false, 40],
    ['save sem a chave', true, 20],
  ])('REQ-308/D-232: %s → combat.maxCycles', async (_name, legacy, limit) => {
    const id = await setup()
    if (legacy) {
      const { state } = DrizzlePartyMapper.toDrizzle(
        DrizzlePartyMapper.toDomain(await stored(id))
      )
      const config: Record<string, unknown> = { ...state.config }
      delete config.maxCombatCycles
      await db()
        .update(parties)
        .set({ state: { ...state, config } })
        .where(eq(parties.id, id))
    }

    const started = await act(id, { type: 'startEvent' }).expect(200)
    const revealed = await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)

    expect(revealed.body.combat.maxCycles).toBe(limit)
  })

  it('REQ-204/REQ-205: composição em combate bate com effectiveModifiers', async () => {
    const id = await setup()
    const started = await act(id, { type: 'startEvent' }).expect(200)
    const revealed = await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    expect(revealed.body.combat).not.toBeNull()
    const { modifierBreakdown, effectiveModifiers } =
      revealed.body.members[0].player
    expect(modifierBreakdown.defense[0]).toEqual({
      label: 'Base da classe',
      operation: 'add',
      amount: 100,
    })
    for (const [modifier, components] of Object.entries(
      modifierBreakdown as Record<
        string,
        { operation: string; amount: number }[]
      >
    )) {
      const sum = components
        .filter(({ operation }) => operation === 'add')
        .reduce((total, { amount }) => total + amount, 0)
      const factor = components
        .filter(({ operation }) => operation === 'multiply')
        .reduce((total, { amount }) => total * amount, 1)
      expect(Math.floor(Math.max(0, sum * factor) + 1e-9)).toBe(
        effectiveModifiers[modifier]
      )
    }
  })

  it('REQ-182/D-156: resolve o combate e a entrega pendente antes de passar a vez', async () => {
    const id = await setup()
    const started = await act(id, { type: 'startEvent' }).expect(200)
    await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)

    const { party, hostId } = await helperTurn(id)
    expect(party.combatActions()).toContain('combatAttack')

    const actions = ctx.app.get(TakePartyActionUseCase)
    const result = await actions.executeAiTurn(party)

    expect(result.isRight()).toBe(true)
    expect(party.combat).toBeNull()
    expect(party.lastCombatResult?.resolution).toBe('victory')
    expect(party.pendingRewards).toHaveLength(0)
    expect(party.turn.memberId.toString()).toBe(hostId)
  })

  it('REQ-182/D-156: usa uma poção de cura legal durante a preparação do combate', async () => {
    const id = await setup()
    const started = await act(id, { type: 'startEvent' }).expect(200)
    await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    const { party, hostId } = await helperTurn(id, true)
    const card = await ctx.app.get(CardCatalog).findCard(potion)
    if (!card) throw new Error('Poção ausente')
    expect(
      party.describeCombat(new Map([[card.id, card]]))?.effects
    ).toHaveLength(1)

    const result = await ctx.app
      .get(TakePartyActionUseCase)
      .executeAiTurn(party)

    expect(result.isRight()).toBe(true)
    expect(party.lastCombatResult?.resolution).toBe('victory')
    expect(party.turn.memberId.toString()).toBe(hostId)
    expect(party.members[0].player.health).toBeGreaterThan(10)
    expect(
      party.members[0].player.inventory.some(({ cardId }) => cardId === potion)
    ).toBe(false)
  })

  it('REQ-182/D-156: usa dano de efeito para evitar a reflexão do ataque básico', async () => {
    const id = await setup()
    const started = await act(id, { type: 'startEvent' }).expect(200)
    await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    const { party, hostId } = await helperTurn(id, true)
    const catalog = ctx.app.get(CardCatalog)
    const findCard = catalog.findCard.bind(catalog)
    const original = await findCard(potion)
    if (original?.type !== 'item') throw new Error('Recurso ausente')
    const offensive = {
      ...original,
      effects: original.effects.map((effect) => ({
        ...effect,
        activation: [{ kind: 'effectDamage' as const, amount: 1 }],
      })),
    }
    expect(
      party.describeCombat(new Map([[potion, offensive]]))?.effects[0]
        ?.targetIds
    ).toHaveLength(2)

    const lookup = vi
      .spyOn(catalog, 'findCard')
      .mockImplementation((cardId) =>
        cardId === potion ? Promise.resolve(offensive) : findCard(cardId)
      )
    try {
      const result = await ctx.app
        .get(TakePartyActionUseCase)
        .executeAiTurn(party)

      expect(result.isRight()).toBe(true)
      expect(party.lastCombatResult?.resolution).toBe('victory')
      expect(party.turn.memberId.toString()).toBe(hostId)
      expect(party.members[0].player.health).toBe(10)
      expect(
        party.members[0].player.inventory.some(
          ({ cardId }) => cardId === potion
        )
      ).toBe(false)
    } finally {
      lookup.mockRestore()
    }
  })

  it.each([
    { kind: 'cura', expectedHealth: 15 },
    { kind: 'dano', expectedHealth: 10 },
  ] as const)(
    'REQ-182/D-156: usa a habilidade de $kind da montaria em combate',
    async ({ kind, expectedHealth }) => {
      const id = await setup()
      const started = await act(id, { type: 'startEvent' }).expect(200)
      await act(id, {
        type: 'revealEvent',
        encounterId: started.body.randomEventEncounter.id,
      }).expect(200)
      const { party, hostId } = await helperTurn(id, true)
      const mount = makeMountCard({
        id: 'fixture.combat-ability-mount',
        abilities: [
          {
            id: 'combat-ability',
            name: kind === 'cura' ? 'Cura' : 'Investida',
            text: kind === 'cura' ? 'Recupere 3 de vida.' : 'Cause 1 de dano.',
            form: 'targeted',
            element: null,
            cost: [],
            power: null,
            effects: [
              {
                text:
                  kind === 'cura' ? 'Recupere 3 de vida.' : 'Cause 1 de dano.',
                trigger: null,
                cost: [],
                activation:
                  kind === 'cura'
                    ? [{ kind: 'heal', amount: 3 }]
                    : [{ kind: 'effectDamage', amount: 1 }],
                duration: { kind: 'immediate' },
                mark: null,
              },
            ],
            cooldown: 0,
            timing: 'combat',
            classRestriction: [],
            usesPerTurn: 1,
            target: kind === 'cura' ? 'self' : 'opponent',
            duration: null,
            channel: null,
          },
        ],
      })
      const row = DrizzlePartyMapper.toDrizzle(party)
      row.state.members[0].player.inventory = []
      row.state.members[0].player.mount = {
        cardId: mount.id,
        inventory: [],
        tcgFolder: [],
      }
      const active = DrizzlePartyMapper.toDomain(row)
      expect(
        active.describeCombat(new Map([[mount.id, mount]]))?.abilities
      ).toContainEqual(
        expect.objectContaining({
          abilityId: 'combat-ability',
          mountAbility: true,
          targetIds:
            kind === 'cura' ? [] : [expect.any(String), expect.any(String)],
        })
      )

      const catalog = ctx.app.get(CardCatalog)
      const findCard = catalog.findCard.bind(catalog)
      const lookup = vi
        .spyOn(catalog, 'findCard')
        .mockImplementation((cardId) =>
          cardId === mount.id ? Promise.resolve(mount) : findCard(cardId)
        )
      try {
        const result = await ctx.app
          .get(TakePartyActionUseCase)
          .executeAiTurn(active)
        expect(result.isRight()).toBe(true)
        expect(active.lastCombatResult?.resolution).toBe('victory')
        expect(active.turn.memberId.toString()).toBe(hostId)
        expect(active.members[0].player.health).toBe(expectedHealth)
      } finally {
        lookup.mockRestore()
      }
    }
  )

  it('REQ-310/REQ-311 (cenários 6 e 7): GET e POST trazem unavailableOptions com o motivo', async () => {
    const id = await setup()
    const started = await act(id, { type: 'startEvent' }).expect(200)
    await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    const mount = makeMountCard({
      id: 'fixture.costly-mount',
      abilities: [
        {
          id: 'costly',
          name: 'Investida',
          text: 'Recupere 3 de vida.',
          form: 'targeted',
          element: null,
          cost: [{ kind: 'spendVigor', amount: 3 }],
          power: null,
          effects: [],
          cooldown: 0,
          timing: 'combat',
          classRestriction: [],
          usesPerTurn: 1,
          target: 'self',
          duration: null,
          channel: null,
        },
      ],
    })
    const row = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(await stored(id))
    )
    Object.assign(row.state.members[0].player, {
      vigor: 1,
      inventory: [{ cardId: potion, quantity: 1 }],
      mount: { cardId: mount.id, inventory: [], tcgFolder: [] },
    })
    await db()
      .update(parties)
      .set({ state: row.state })
      .where(eq(parties.id, id))
    const catalog = ctx.app.get(CardCatalog)
    const findCard = catalog.findCard.bind(catalog)
    const original = await findCard(potion)
    if (original?.type !== 'item') throw new Error('Recurso ausente')
    const bomb = {
      ...original,
      effects: original.effects.map((effect) => ({
        ...effect,
        activation: [{ kind: 'effectDamage' as const, amount: 1 }],
      })),
    }
    const lookup = vi
      .spyOn(catalog, 'findCard')
      .mockImplementation((cardId) =>
        cardId === mount.id
          ? Promise.resolve(mount)
          : cardId === potion
            ? Promise.resolve(bomb)
            : findCard(cardId)
      )
    try {
      const lowVigor = {
        type: 'ability',
        abilityId: 'costly',
        mountAbility: true,
        targetId: null,
        reasonText: 'Faltam 2 de Vigor.',
      }
      const { combat } = (await get(id).expect(200)).body
      const [first, second] = combat.enemies
      expect(combat.abilities).toEqual([])
      expect(combat.unavailableOptions).toEqual([lowVigor])

      const attacked = await act(id, {
        type: 'combatAttack',
        combatId: combat.id,
        turnId: combat.turn.id,
        targetId: first.id,
      }).expect(200)

      const after = attacked.body.combat
      expect(after.effects[0].targetIds).toEqual([second.id])
      const defeated = {
        targetId: first.id,
        reasonText: 'Este inimigo já foi derrotado.',
      }
      const { effectId, text, origin } = after.effects[0]
      expect(after.unavailableOptions).toEqual([
        { type: 'attack', ...defeated },
        expect.objectContaining({ abilityId: 'costly', targetId: null }),
        { type: 'effect', effectId, text, origin, ...defeated },
      ])
      expect((await get(id).expect(200)).body.combat).toEqual(after)
    } finally {
      lookup.mockRestore()
    }
  })

  it('REQ-123/REQ-127/REQ-129: preserva a escolha legada sem PA e persiste o respawn no POST', async () => {
    const id = await setup()
    const started = await act(id, { type: 'startEvent' }).expect(200)
    const revealed = await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    }).expect(200)
    expect(
      revealed.body.combatUpdates.map(({ type }: { type: string }) => type)
    ).toEqual(['combatStarted', 'combatTurnStarted'])
    const { combat, combatUpdates, domainEvents, ...rest } = revealed.body
    expect(domainEvents).toEqual([])
    expect((await get(id).expect(200)).body).toEqual({ ...rest, combat })
    expect(combatUpdates[0].participants).toHaveLength(3)

    await act(id, {
      type: 'combatAttack',
      combatId: combat.id,
      turnId: combat.turn.id,
      targetId: combat.enemies[0].id,
    }).expect(200)
    const active = (await get(id).expect(200)).body.combat
    expect(
      active.enemies.map(({ health }: { health: number }) => health)
    ).toEqual([0, 1])
    expect(active.attackTargetIds).toEqual([combat.enemies[1].id])
    const before = await stored(id)
    await act(id, {
      type: 'combatAttack',
      combatId: combat.id,
      turnId: combat.turn.id,
      targetId: combat.enemies[0].id,
    })
      .expect(409)
      .expect(({ body }) => {
        expect(body.error.details.reason).toBe('staleCombatTurn')
      })
    expect(await stored(id)).toEqual(before)

    const victory = await act(id, {
      type: 'combatAttack',
      combatId: combat.id,
      turnId: active.turn.id,
      targetId: active.enemies[1].id,
    }).expect(200)
    const {
      combatUpdates: victoryUpdates,
      domainEvents: victoryEvents,
      ...victorySnapshot
    } = victory.body
    expect(victoryEvents).toEqual([])
    expect(victoryUpdates.map(({ type }: { type: string }) => type)).toEqual([
      'combatDamageResolved',
      'combatEnded',
    ])
    const pending = (await get(id).expect(200)).body
    expect(pending).toEqual(victorySnapshot)
    expect(pending).toMatchObject({
      turn: { ...started.body.turn, actionPoints: 0 },
      combat: null,
      lastCombatResult: { resolution: 'victory', playerDown: true },
      pendingRewards: [
        { cardId: ore, source: { type: 'combatEvent', combatId: combat.id } },
      ],
      members: [
        {
          player: {
            health: 0,
            down: true,
            availableActions: ['resolveReward'],
          },
        },
      ],
    })
    const paused = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(await stored(id))
    ).state
    expect(paused.eventDecks?.[0].discard).toEqual([])
    expect(paused.rewardDecks?.[0].cards).toEqual([])
    expect(paused.combatOutcome?.cursor).toEqual({ nextStep: 0, nextCopy: 1 })
    await db()
      .update(parties)
      .set({
        state: withoutMarkets({
          ...paused,
          schemaVersion: 9,
          members: paused.members.map((member) => ({
            ...member,
            player: {
              ...member.player,
              lastKnockout: undefined,
              skipNextTurn: undefined,
            },
          })),
        }),
      })
      .where(eq(parties.id, id))
    expect((await get(id).expect(200)).body).toEqual(pending)
    await request(server()).post(`/parties/${id}/session/end`).expect(200)
    const { body: reopened } = await request(server())
      .post(`/parties/${id}/session`)
      .expect(200)
    expect(reopened).toMatchObject({
      turn: pending.turn,
      pendingRewards: pending.pendingRewards,
      members: [
        {
          player: {
            health: 0,
            down: true,
            availableActions: ['resolveReward'],
          },
        },
      ],
    })
    const resumed = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(await stored(id))
    ).state
    expect(resumed.combatOutcome).toEqual(paused.combatOutcome)
    expect(resumed.rngState).toEqual(paused.rngState)
    expect(resumed.eventDecks).toEqual(paused.eventDecks)
    expect(resumed.rewardDecks).toEqual(paused.rewardDecks)
    const resolved = await act(id, {
      type: 'resolveReward',
      rewardId: pending.pendingRewards[0].id,
      choice: 'keep',
      discard: [{ cardId: fish, copies: 1 }],
    }).expect(200)
    const {
      combatUpdates: resolutionUpdates,
      domainEvents: resolutionEvents,
      ...snapshot
    } = resolved.body
    expect(resolutionEvents).toEqual([])
    expect(resolutionUpdates).toEqual([])
    expect(snapshot).toMatchObject({
      pendingRewards: [],
      lastCombatResult: { resolution: 'victory', playerDown: true },
      members: [
        {
          player: {
            down: false,
            zoneId: pending.members[0].player.respawnZoneId,
            inventory: [{ cardId: ore, quantity: 1 }],
          },
        },
      ],
    })
    const player = snapshot.members[0].player
    expect(player.health).toBeGreaterThan(0)
    expect(snapshot.turn.round).toBe(pending.turn.round + 2)
    expect(player.lastKnockout).toMatchObject({
      id: expect.any(String),
      combatId: combat.id,
      respawnZoneId: player.zoneId,
      healthRestored: player.health,
      roundAtKnockout: pending.turn.round,
      roundAfterRespawn: snapshot.turn.round,
    })
    const persisted = await stored(id)
    expect((await get(id).expect(200)).body).toEqual(snapshot)
    expect(await stored(id)).toEqual(persisted)
    const finished = DrizzlePartyMapper.toDrizzle(
      DrizzlePartyMapper.toDomain(persisted)
    ).state
    expect(finished.eventDecks?.[0].discard).toEqual([wolves])
    expect(finished.rewardDecks).toEqual(paused.rewardDecks)
    expect(finished.rngState).toEqual(paused.rngState)
    expect(pending.members[0].player.lastKnockout).toBeNull()
  })

  it.each([
    { entry: 'GET inativo', respawn: 'saved' },
    { entry: 'GET inativo', respawn: 'missing' },
    { entry: 'reabertura', respawn: 'invalid' },
  ])(
    'REQ-129: conclui derrota legada uma vez via $entry ($respawn)',
    async ({ entry, respawn }) => {
      const id = await setup()
      await request(server()).post(`/parties/${id}/session/end`).expect(200)
      const state = DrizzlePartyMapper.toDrizzle(
        DrizzlePartyMapper.toDomain(await stored(id))
      ).state
      const [member] = state.members
      const city = state.dimension.startingCityZoneId
      const lastCombatResult = {
        combatId: 'legacy-combat',
        cardId: wolves,
        memberId: member.id,
        resolution: 'defeat',
        cause: 'playerDown',
        playerDown: true,
        peakDelta: 0,
      }
      await db()
        .update(parties)
        .set({
          state: withoutMarkets({
            ...state,
            schemaVersion: 9,
            turn: { ...state.turn, round: 6, actionPoints: 0 },
            eventDecks: [{ zoneType: 'urban', cards: [], discard: [wolves] }],
            lastCombatResult,
            members: [
              {
                ...member,
                player: {
                  ...member.player,
                  health: 0,
                  down: true,
                  lastKnockout: undefined,
                  skipNextTurn: undefined,
                  peak: 10,
                  vigor: 9,
                  gold: 32,
                  vault: { ...member.player.vault, gold: 80 },
                  respawnZoneId: {
                    saved: city,
                    missing: undefined,
                    invalid: 'missing-zone',
                  }[respawn],
                },
              },
            ],
          }),
        })
        .where(eq(parties.id, id))

      const open = () => request(server()).post(`/parties/${id}/session`)
      const { body: first } = await (
        entry === 'reabertura' ? open() : get(id)
      ).expect(200)
      expect(first).not.toHaveProperty('combatUpdates')
      expect(first).toMatchObject({
        status: entry === 'reabertura' ? 'inSession' : 'idle',
        turn: { round: 8, actionPoints: 1 },
        lastCombatResult,
        pendingRewards: [],
        members: [
          {
            player: {
              down: false,
              skipNextTurn: false,
              zoneId: city,
              respawnZoneId: city,
              peak: 9,
              vigor: 4,
              gold: 29,
              vault: { gold: 80 },
              lastKnockout: {
                id: expect.any(String),
                combatId: lastCombatResult.combatId,
                respawnZoneId: city,
                peakLost: 1,
                vigorLost: 5,
                purseGoldLost: 3,
                roundAtKnockout: 6,
                roundAfterRespawn: 8,
              },
            },
          },
        ],
      })
      const persisted = await stored(id)
      const { domainEvents, ...snapshot } = first
      expect(domainEvents).toEqual(entry === 'reabertura' ? [] : undefined)
      expect((await get(id).expect(200)).body).toEqual(snapshot)
      expect(await stored(id)).toEqual(persisted)
      const restored = DrizzlePartyMapper.toDomain(persisted)
      expect(restored.rngState).toEqual(state.rngState)
      expect(restored.eventDecks[0].discard).toEqual([wolves])
      if (entry === 'reabertura')
        await request(server()).post(`/parties/${id}/session/end`).expect(200)
      const { body: reopened } = await open().expect(200)
      expect(reopened.turn).toEqual(first.turn)
      expect(reopened.lastCombatResult).toEqual(first.lastCombatResult)
      const player = first.members[0].player
      expect(reopened.members[0].player).toMatchObject({
        lastKnockout: player.lastKnockout,
        health: player.health,
        peak: player.peak,
        vigor: player.vigor,
        gold: player.gold,
        vault: player.vault,
        zoneId: player.zoneId,
        respawnZoneId: player.respawnZoneId,
      })
    }
  )

  it('D-110: inicializa o deck v8 uma vez, antes de reciclar e sem gastar RNG', async () => {
    const id = await setup({ legacy: true, pile: [], discard: [traveler] })
    const legacy = await stored(id)
    await get(id).expect(200)
    await act(id, { type: 'revealEvent', encounterId: 'stale' }).expect(409)
    expect(await stored(id)).toEqual(legacy)
    const started = await act(id, { type: 'startEvent' }).expect(200)
    const upgraded = DrizzlePartyMapper.toDomain(await stored(id))
    expect(upgraded.eventDecks).toEqual([
      { zoneType: 'urban', cards: [wolves, wolves], discard: [traveler] },
    ])
    expect(upgraded.rngState).toEqual(
      DrizzlePartyMapper.toDomain(legacy).rngState
    )
    expect(upgraded.combatSnapshot().upgradedCombatDecks).toEqual(['urban'])
    await act(id, {
      type: 'revealEvent',
      encounterId: started.body.randomEventEncounter.id,
    })
      .expect(200)
      .expect(({ body }) => expect(body.combat.card.id).toBe(wolves))
    expect(DrizzlePartyMapper.toDomain(await stored(id)).eventDecks).toEqual([
      { zoneType: 'urban', cards: [wolves], discard: [traveler] },
    ])
  })
})
