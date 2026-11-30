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
import { SeededRng } from '@/core/rng/seeded-rng'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { TakePartyActionUseCase } from '@/domain/campaign/application/use-cases/take-party-action'
import { maxHealthOf } from '@/domain/campaign/enterprise/entities/party-member'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { DrizzlePartyMapper } from '@/infra/database/drizzle/mappers/drizzle-party-mapper'
import { parties } from '@/infra/database/drizzle/schema'
import prepare from '../../../../../test/prepare-feat-15.cjs'
import { createContentApp } from '../../../../../test/content-app'
import { postParty, resetCampaign } from '../../../../../test/parties-e2e'

const [A, B, C, , E] = ['clue', 'delivery', 'escort', 'herbs', 'lost-tool'].map(
  (slug) => `fixture.t60-${slug}`
)
const D = 'fixture.t60-herbs'
const harbor = 'fixture.gray-harbor'
const mine = 'fixture.old-mine'
const WARRIOR = {
  attack: 6,
  defense: 5,
  accuracy: 45,
  evasion: 15,
  celerity: 8,
  piercing: 0,
  reflection: 0,
}
const MAGE = {
  attack: 3,
  defense: 2,
  accuracy: 40,
  evasion: 18,
  celerity: 10,
  piercing: 0,
  reflection: 0,
}

/** Corpo JSON das respostas (o tipo do Supertest) e do save gravado. */
type TBody = request.Response['body']

function notAllowed(details: object) {
  return { code: 'ACTION_NOT_ALLOWED', details }
}

describe('Missões e progressão de classes solo (HTTP e save, T-60)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp((root) => prepare.writeT60Content(root))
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
  const player = (body: TBody) => body.members[0].player
  const counters = (quest: TBody) => quest.objectives ?? quest.stage.objectives

  async function stored(id: string) {
    const [row] = await db().select().from(parties).where(eq(parties.id, id))
    return row.state as TBody
  }

  async function setup(key: string) {
    const scenario = prepare.scenarios.find((entry) => entry.key === key)
    if (!scenario) throw new Error(`Campanha desconhecida: ${key}`)
    const { id } = await postParty(ctx.app)
    await request(server()).post(`/parties/${id}/session`).expect(200)
    const state = await stored(id)
    prepare.seed(state, scenario)
    await db().update(parties).set({ state }).where(eq(parties.id, id))
    return id
  }

  async function reopen(id: string) {
    await request(server()).post(`/parties/${id}/session/end`).expect(200)
    await request(server()).post(`/parties/${id}/session`).expect(200)
  }

  async function helperTurn(id: string, actionPoints: number) {
    const source = await ctx.app.get(PartiesRepository).findById(id)
    if (!source) throw new Error('Save ausente')
    const row = DrizzlePartyMapper.toDrizzle(source)
    const [actor] = row.state.members
    const hostId = '5148382d-fc21-4a82-9e77-046c568aa72a'
    const helper = {
      ...actor,
      kind: 'aiHelper' as const,
      player: { ...actor.player },
    }
    // A inelegibilidade do anfitrião isola as decisões de missão da negociação.
    row.state.members = [
      helper,
      {
        ...actor,
        id: hostId,
        kind: 'human',
        player: { ...actor.player, down: true },
      },
    ]
    row.state.hostMemberId = hostId
    row.state.turnOrder = [actor.id, hostId]
    row.state.turn.actionPoints = actionPoints
    return { source, row, helper, hostId }
  }

  it.each(['avoidKnockout', 'quests'] as const)(
    'REQ-182/D-156: com um PA, segue a prioridade %s do save',
    async (priority) => {
      const id = await setup('mentor-aceite')
      const before = await get(id).expect(200)
      const mentorChoices = (
        player(before.body).questChoices as { type: string; classId?: string }[]
      ).filter(({ type }) => type === 'trainWithMentor')
      expect(mentorChoices.length).toBeGreaterThan(1)
      expect(mentorChoices).toContainEqual(
        expect.objectContaining({ classId: 'mage' })
      )
      const {
        source,
        row,
        helper: savedHelper,
        hostId,
      } = await helperTurn(id, 1)
      savedHelper.player.health = 1
      const priorities = source.config.aiPlayerPriorities
      row.state.config.aiPlayerPriorities = [
        priority,
        ...priorities.filter((entry) => entry !== priority),
      ]
      const party = DrizzlePartyMapper.toDomain(row)
      const rng = SeededRng.fromState(party.rngState)
      const expectedMentor =
        mentorChoices[rng.nextInt(0, mentorChoices.length - 1)]
      const result = await ctx.app
        .get(TakePartyActionUseCase)
        .executeAiTurn(party)

      expect(result.isRight()).toBe(true)
      const helper = party.members.find(
        ({ id }) => id.toString() === savedHelper.id
      )
      expect(party.turn.memberId.toString()).toBe(hostId)
      if (priority === 'quests') {
        expect(helper?.player).toMatchObject({
          health: 1,
          gold: savedHelper.player.gold - source.config.mentorBaseGoldCost,
          openGenericQuests: [
            { type: 'mentorQuest', classId: expectedMentor.classId },
          ],
        })
        expect(party.rngState).toEqual(rng.state())
      } else {
        expect(helper?.player.health).toBeGreaterThan(1)
        expect(helper?.player.gold).toBe(savedHelper.player.gold)
        expect(helper?.player.openGenericQuests ?? []).toHaveLength(0)
      }
    }
  )

  it('REQ-182/D-156: sorteia a especialização da provação a partir do RNG salvo', async () => {
    const id = await setup('provacao')
    const before = await get(id).expect(200)
    const choices = (
      player(before.body).questChoices as {
        type: string
        classId: string
        specializationId: string
      }[]
    ).filter(({ type }) => type === 'takeTrialQuest')
    expect(choices.length).toBeGreaterThan(1)
    const { row, helper, hostId } = await helperTurn(id, 1)
    helper.player.openZoneQuests = []
    helper.player.questOrder = []
    helper.player.health = maxHealthOf(helper.player)
    helper.player.vigor = helper.player.peak
    const zone = row.state.dimension.map.zones.find(
      ({ zoneId }) => zoneId === helper.player.zoneId
    )
    if (!zone) throw new Error('Zona ausente')
    zone.questBoard = []

    const party = DrizzlePartyMapper.toDomain(row)
    const rng = SeededRng.fromState(party.rngState)
    const { classId, specializationId } =
      choices[rng.nextInt(0, choices.length - 1)]
    const result = await ctx.app
      .get(TakePartyActionUseCase)
      .executeAiTurn(party)

    expect(result.isRight()).toBe(true)
    expect(party.members[0].player.openGenericQuests).toMatchObject([
      { type: 'trialQuest', classId, specializationId },
    ])
    expect(party.rngState).toEqual(rng.state())
    expect(party.turn.memberId.toString()).toBe(hostId)
  })

  it('REQ-182/D-156: ajusta a build para cumprir a trava da especialização concedida', async () => {
    const id = await setup('concessoes')
    const { row, helper, hostId } = await helperTurn(id, 2)
    helper.player.health = maxHealthOf(helper.player)
    helper.player.vigor = helper.player.peak
    const zone = row.state.dimension.map.zones.find(
      ({ zoneId }) => zoneId === helper.player.zoneId
    )
    if (!zone) throw new Error('Zona ausente')
    zone.questBoard = []
    row.state.config.aiPlayerPriorities = [
      'quests',
      'peak',
      'avoidKnockout',
      'dimensionCompletion',
      'gold',
    ]
    const party = DrizzlePartyMapper.toDomain(row)
    const result = await ctx.app
      .get(TakePartyActionUseCase)
      .executeAiTurn(party)

    expect(result.isRight()).toBe(true)
    expect(party.turn.memberId.toString()).toBe(hostId)
    expect(party.members[0].player.specializations).toMatchObject([
      { playerClass: 'warrior', specializationId: 'knight', deckLockMet: true },
    ])
    expect(party.members[0].player.playerClasses).toMatchObject([
      { playerClass: 'warrior', deckLockMet: true },
    ])
  })

  it('REQ-182/D-156: usa o último PA para chegar à zona de entrega de uma missão', async () => {
    const id = await setup('quadro')
    await act(id, { type: 'takeQuest', questCardId: B }).expect(200)
    const { row, helper, hostId } = await helperTurn(id, 1)
    helper.player.health = maxHealthOf(helper.player)
    helper.player.vigor = helper.player.peak
    expect(helper.player.zoneId).toBe(mine)
    const origin = row.state.dimension.map.zones.find(
      ({ zoneId }) => zoneId === mine
    )
    if (!origin) throw new Error('Zona de origem ausente')
    origin.questBoard = []

    const party = DrizzlePartyMapper.toDomain(row)
    const result = await ctx.app
      .get(TakePartyActionUseCase)
      .executeAiTurn(party)

    expect(result.isRight()).toBe(true)
    expect(party.turn.memberId.toString()).toBe(hostId)
    expect(party.members[0].player.zoneId).toBe(harbor)
    expect(party.members[0].player.openZoneQuests).toMatchObject([
      { questCardId: B },
    ])
  })

  it.each([
    { quantity: 1, expectedZone: harbor },
    { quantity: 0, expectedZone: mine },
  ])(
    'REQ-182/D-156: com $quantity item de conclusão, termina a vez em $expectedZone',
    async ({ quantity, expectedZone }) => {
      const id = await setup('quadro')
      const { row, helper, hostId } = await helperTurn(id, 1)
      helper.player.health = maxHealthOf(helper.player)
      helper.player.vigor = helper.player.peak
      helper.player.completionItems = quantity
        ? [{ cardId: 'fixture.shard', quantity }]
        : []
      expect(helper.player.zoneId).toBe(mine)
      const origin = row.state.dimension.map.zones.find(
        ({ zoneId }) => zoneId === mine
      )
      if (!origin) throw new Error('Zona de origem ausente')
      origin.questBoard = []
      const campaign = DrizzlePartyMapper.toDomain(row)

      const catalog = ctx.app.get(CardCatalog)
      const findCard = catalog.findCard.bind(catalog)
      const dimension = await findCard(campaign.dimension.dimensionCardId)
      const goal = await findCard(harbor)
      if (dimension?.type !== 'dimension' || goal?.type !== 'zone')
        throw new Error('Catálogo do cenário incompleto')
      const withCompletion = {
        ...dimension,
        completion: {
          zoneTitle: goal.title,
          requirement: [{ cardId: 'fixture.shard', count: 1 }],
          grandPrize: { cards: [], gold: 10 },
          finalBoss: null,
        },
      }
      const lookup = vi
        .spyOn(catalog, 'findCard')
        .mockImplementation((cardId) =>
          cardId === dimension.id
            ? Promise.resolve(withCompletion)
            : findCard(cardId)
        )
      try {
        const result = await ctx.app
          .get(TakePartyActionUseCase)
          .executeAiTurn(campaign)
        expect(result.isRight()).toBe(true)
        expect(campaign.turn.memberId.toString()).toBe(hostId)
        expect(campaign.members[0].player.zoneId).toBe(expectedZone)
        expect(campaign.members[0].player.completionItems).toEqual(
          helper.player.completionItems
        )
      } finally {
        lookup.mockRestore()
      }
    }
  )

  it('REQ-131/REQ-132: aceita do quadro, recusa a zona errada e entrega com recompensa pendente', async () => {
    const id = await setup('quadro')
    const taken = await act(id, { type: 'takeQuest', questCardId: B }).expect(
      200
    )
    expect(taken.body.turn.actionPoints).toBe(2)
    expect(
      player(taken.body).questBoard.map((offer: TBody) => offer.questCardId)
    ).toEqual([A, D, C])
    const [quest] = player(taken.body).openQuests
    expect(quest).toEqual({
      questId: expect.any(String),
      type: 'zoneQuest',
      title: 'Entrega',
      questCardId: B,
      originZoneId: mine,
      stage: {
        index: 0,
        text: 'Entregue a mensagem',
        location: { type: 'zoneTitle', title: 'Porto Cinzento' },
        status: 'ready',
        objectives: null,
      },
    })

    const wrong = await act(id, {
      type: 'finishQuest',
      questId: quest.questId,
    }).expect(409)
    expect(wrong.body.error).toMatchObject(
      notAllowed({ reason: 'questWrongZone', questId: quest.questId })
    )
    expect((await get(id).expect(200)).body.turn.actionPoints).toBe(2)

    await act(id, { type: 'move', zoneId: harbor }).expect(200)
    const finished = await act(id, {
      type: 'finishQuest',
      questId: quest.questId,
    }).expect(200)
    expect(finished.body.turn.actionPoints).toBe(0)
    expect(player(finished.body).openQuests).toEqual([])
    expect(player(finished.body).peak).toBe(13)
    expect(finished.body.pendingRewards[0].source).toEqual({
      type: 'quest',
      questId: quest.questId,
      questCardId: B,
    })

    await reopen(id)
    const reopened = (await get(id).expect(200)).body
    expect(reopened.pendingRewards).toEqual(finished.body.pendingRewards)
    const resolved = await act(id, {
      type: 'resolveReward',
      rewardId: reopened.pendingRewards[0].id,
      choice: 'leave',
    }).expect(200)
    expect(resolved.body.pendingRewards).toEqual([])
    expect(player(resolved.body).peak).toBe(13)
    expect((await stored(id)).members[0].player.completedZoneQuests).toEqual([
      { dimensionCardId: expect.any(String), questCardId: B },
    ])
  })

  it('REQ-131: abandono com 0 PA devolve a carta ao fundo do deck quando o quadro está cheio', async () => {
    const id = await setup('abandono-cheio')
    const response = await act(id, {
      type: 'abandonQuest',
      questId: 't60-abandon-full',
    }).expect(200)
    expect(response.body.turn.actionPoints).toBe(0)
    expect(player(response.body).openQuests).toEqual([])
    expect(
      player(response.body).questBoard.map((offer: TBody) => offer.questCardId)
    ).toEqual([A, D, C])
    const zone = (await stored(id)).dimension.map.zones.find(
      (entry: TBody) => entry.zoneId === mine
    )
    expect(zone.questDrawPile).toEqual([E, B])
  })

  it('REQ-131: abandono preenche a vaga vazia e a reaceitação gera outro ID na etapa 0', async () => {
    const id = await setup('abandono-vazio')
    const abandoned = await act(id, {
      type: 'abandonQuest',
      questId: 't60-abandon-empty',
    }).expect(200)
    expect(
      player(abandoned.body).questBoard.map((offer: TBody) => offer.questCardId)
    ).toEqual([A, B, C])
    await act(id, { type: 'endTurn' }).expect(200)
    const taken = await act(id, { type: 'takeQuest', questCardId: B }).expect(
      200
    )
    const [quest] = player(taken.body).openQuests
    expect(quest.questId).not.toBe('t60-abandon-empty')
    expect(quest.stage).toMatchObject({ index: 0, status: 'ready' })
  })

  it('REQ-133/REQ-132: provação começa em zero, recusa genérica dupla e conta o êxito com recompensa pendente', async () => {
    const id = await setup('provacao')
    const taken = await act(id, {
      type: 'takeTrialQuest',
      classId: 'warrior',
      specializationId: 'knight',
    }).expect(200)
    expect(taken.body.turn.actionPoints).toBe(2)
    const trial = player(taken.body).openQuests[1]
    expect(trial).toMatchObject({
      type: 'trialQuest',
      classId: 'warrior',
      specializationId: 'knight',
      objectives: {
        randomEventSuccesses: { current: 0, target: 3 },
        combatVictories: { current: 0, target: 3 },
      },
    })

    const again = await act(id, {
      type: 'takeTrialQuest',
      classId: 'warrior',
      specializationId: 'guardian',
    }).expect(409)
    expect(again.body.error).toMatchObject(
      notAllowed({
        reason: 'genericQuestAlreadyOpen',
        classId: 'warrior',
        specializationId: 'guardian',
      })
    )
    const early = await act(id, {
      type: 'finishQuest',
      questId: trial.questId,
    }).expect(409)
    expect(early.body.error).toMatchObject(
      notAllowed({
        reason: 'questObjectivesIncomplete',
        questId: trial.questId,
      })
    )

    const started = await act(id, { type: 'startEvent' }).expect(200)
    const encounterId = started.body.randomEventEncounter.id
    await act(id, { type: 'revealEvent', encounterId }).expect(200)
    const paid = await act(id, {
      type: 'payEventRequirement',
      encounterId,
      requirementId: 'gold',
    }).expect(200)
    expect(paid.body.pendingRewards).toHaveLength(1)
    const successes = (body: TBody) =>
      player(body).openQuests.map(
        (quest: TBody) => counters(quest).randomEventSuccesses.current
      )
    expect(successes(paid.body)).toEqual([1, 1])

    await reopen(id)
    const reopened = (await get(id).expect(200)).body
    expect(successes(reopened)).toEqual([1, 1])
    const resolved = await act(id, {
      type: 'resolveReward',
      rewardId: reopened.pendingRewards[0].id,
      choice: 'leave',
    }).expect(200)
    expect(successes(resolved.body)).toEqual([1, 1])
  })

  it('REQ-133: com três missões abertas, a provação é recusada pelo limite geral', async () => {
    const id = await setup('limite')
    const response = await act(id, {
      type: 'takeTrialQuest',
      classId: 'warrior',
      specializationId: 'knight',
    }).expect(409)
    expect(response.body.error).toMatchObject(
      notAllowed({
        reason: 'questLimitReached',
        classId: 'warrior',
        specializationId: 'knight',
      })
    )
  })

  async function fight(key: string, questId: string, finish: 'attack' | 'end') {
    const id = await setup(key)
    const started = await act(id, { type: 'continueQuest', questId }).expect(
      200
    )
    expect(player(started.body).openQuests[0].stage.status).toBe('inProgress')
    const { combat } = started.body
    const response = await act(
      id,
      finish === 'attack'
        ? {
            type: 'combatAttack',
            combatId: combat.id,
            turnId: combat.turn.id,
            targetId: combat.attackTargetIds[0],
          }
        : { type: 'endCombatTurn', combatId: combat.id, turnId: combat.turn.id }
    ).expect(200)
    expect((await get(id).expect(200)).body.lastCombatResult).toEqual(
      response.body.lastCombatResult
    )
    const [quest, trial] = player(response.body).openQuests
    return {
      result: response.body.lastCombatResult,
      status: quest.stage.status,
      victories: trial.objectives.combatVictories.current,
    }
  }

  it('REQ-132: vitória com o dono caído conclui a etapa sem contar vitória', async () => {
    const outcome = await fight('vitoria-reflexao', 't60-reflection', 'attack')
    expect(outcome.result).toMatchObject({
      resolution: 'victory',
      playerDown: true,
      cardId: 'fixture.t60-hunt-reflection',
    })
    expect(outcome.status).toBe('completed')
    expect(outcome.victories).toBe(1)
  })

  it('REQ-132: vitória de pé conclui a etapa e conta a vitória', async () => {
    const outcome = await fight('vitoria-de-pe', 't60-win', 'attack')
    expect(outcome.result).toMatchObject({
      resolution: 'victory',
      playerDown: false,
    })
    expect(outcome.status).toBe('completed')
    expect(outcome.victories).toBe(2)
  })

  it('REQ-132: derrota devolve a etapa a ready', async () => {
    const outcome = await fight('derrota', 't60-defeat', 'end')
    expect(outcome.result).toMatchObject({ resolution: 'defeat' })
    expect(outcome.status).toBe('ready')
    expect(outcome.victories).toBe(1)
  })

  it('REQ-132: tentativa e entrega em sequência seguem a tabela do contrato', async () => {
    const id = await setup('sequencia')
    const continueChoice = {
      type: 'continueQuest',
      questId: 'q1',
      actionPoints: 1,
      gold: 0,
    }
    const finishChoice = { ...continueChoice, type: 'finishQuest' }
    const abandonChoice = {
      type: 'abandonQuest',
      questId: 'q1',
      actionPoints: 0,
      gold: 0,
    }
    const check = (
      body: TBody,
      actionPoints: number,
      stage: object | null,
      choices: object[]
    ) => {
      expect(body.turn.actionPoints).toBe(actionPoints)
      const [quest] = player(body).openQuests
      if (stage) expect(quest.stage).toMatchObject(stage)
      else expect(quest).toBeUndefined()
      expect(player(body).questChoices).toEqual(choices)
    }

    check((await get(id).expect(200)).body, 3, { index: 0, status: 'ready' }, [
      continueChoice,
      abandonChoice,
    ])
    const opened = await act(id, { type: 'continueQuest', questId: 'q1' })
    check(opened.body, 2, { index: 0, status: 'inProgress' }, [])
    const encounterId = opened.body.randomEventEncounter.id
    await act(id, { type: 'revealEvent', encounterId }).expect(200)
    const paid = await act(id, {
      type: 'payEventRequirement',
      encounterId,
      requirementId: 'gold',
    }).expect(200)
    check(paid.body, 2, { index: 0, status: 'completed' }, [])
    const resolved = await act(id, {
      type: 'resolveReward',
      rewardId: paid.body.pendingRewards[0].id,
      choice: 'leave',
    }).expect(200)
    check(resolved.body, 2, { index: 0, status: 'completed' }, [
      continueChoice,
      abandonChoice,
    ])
    const advanced = await act(id, { type: 'continueQuest', questId: 'q1' })
    check(advanced.body, 1, { index: 1, status: 'ready' }, [
      continueChoice,
      abandonChoice,
    ])
    const fight = await act(id, { type: 'continueQuest', questId: 'q1' })
    check(fight.body, 0, { index: 1, status: 'inProgress' }, [])
    const { combat } = fight.body
    const won = await act(id, {
      type: 'combatAttack',
      combatId: combat.id,
      turnId: combat.turn.id,
      targetId: combat.attackTargetIds[0],
    }).expect(200)
    check(won.body, 0, { index: 1, status: 'completed' }, [abandonChoice])
    const next = await act(id, { type: 'endTurn' }).expect(200)
    check(next.body, 3, { index: 1, status: 'completed' }, [
      finishChoice,
      abandonChoice,
    ])
    const gold = player(next.body).gold
    const finished = await act(id, {
      type: 'finishQuest',
      questId: 'q1',
    }).expect(200)
    check(finished.body, 2, null, [])
    expect(player(finished.body).gold).toBe(gold + 5)
  })

  it('REQ-133/REQ-134: provação concede Cavaleiro inativo e a build seguinte o ativa', async () => {
    const id = await setup('concessoes')
    const finished = await act(id, {
      type: 'finishQuest',
      questId: 't60-trial',
    }).expect(200)
    expect(player(finished.body).peak).toBe(35)
    expect(player(finished.body).specializations).toEqual([
      { classId: 'warrior', specializationId: 'knight', deckLockMet: false },
    ])
    const saved = await act(id, {
      type: 'adjustDeck',
      build: [
        { cardId: 'fixture.endurance-basic', copies: 14 },
        { cardId: 'fixture.strength-basic', copies: 40 },
        { cardId: 'fixture.wisdom-basic', copies: 6 },
      ],
    }).expect(200)
    expect(player(saved.body).playerClasses).toEqual([
      { playerClass: 'warrior', deckLockMet: true },
    ])
    expect(player(saved.body).specializations).toEqual([
      { classId: 'warrior', specializationId: 'knight', deckLockMet: true },
    ])
    expect(player(saved.body).modifiers).toEqual(WARRIOR)
  })

  it('REQ-133: mentor consome os PA e o ouro, o abandono não devolve e falta ouro na nova aceitação', async () => {
    const id = await setup('mentor-aceite')
    const trained = await act(id, {
      type: 'trainWithMentor',
      classId: 'mage',
    }).expect(200)
    expect(trained.body.turn.actionPoints).toBe(0)
    expect(player(trained.body).gold).toBe(50)
    const [quest] = player(trained.body).openQuests
    expect(quest).toMatchObject({
      type: 'mentorQuest',
      classId: 'mage',
      objectives: {
        randomEventSuccesses: { current: 0, target: 5 },
        combatVictories: { current: 0, target: 5 },
      },
    })
    const abandoned = await act(id, {
      type: 'abandonQuest',
      questId: quest.questId,
    }).expect(200)
    expect(player(abandoned.body).gold).toBe(50)
    await act(id, { type: 'endTurn' }).expect(200)
    const refused = await act(id, {
      type: 'trainWithMentor',
      classId: 'mage',
    }).expect(409)
    expect(refused.body.error).toMatchObject(
      notAllowed({ reason: 'notEnoughGold', classId: 'mage' })
    )
  })

  it('REQ-133/REQ-134: mentor concede Mago inativo e os modificadores seguem a primeira classe ativa', async () => {
    const id = await setup('mentor-concessao')
    const build = (copies: Record<string, number>) =>
      act(id, {
        type: 'adjustDeck',
        build: Object.entries(copies).map(([slug, count]) => ({
          cardId: `fixture.${slug}-basic`,
          copies: count,
        })),
      }).expect(200)
    const finished = await act(id, {
      type: 'finishQuest',
      questId: 't60-mentor',
    }).expect(200)
    expect(player(finished.body).playerClasses).toEqual([
      { playerClass: 'warrior', deckLockMet: true },
      { playerClass: 'mage', deckLockMet: false },
    ])

    const both = await build({ endurance: 14, strength: 26, wisdom: 20 })
    expect(
      player(both.body).playerClasses.map((c: TBody) => c.deckLockMet)
    ).toEqual([true, true])
    expect(player(both.body).modifiers).toEqual(WARRIOR)
    await act(id, { type: 'endTurn' }).expect(200)
    const mage = await build({ strength: 30, wisdom: 20, dexterity: 10 })
    expect(
      player(mage.body).playerClasses.map((c: TBody) => c.deckLockMet)
    ).toEqual([false, true])
    expect(player(mage.body).modifiers).toEqual(MAGE)
    const none = await build({
      endurance: 3,
      strength: 30,
      wisdom: 17,
      dexterity: 10,
    })
    expect(
      player(none.body).playerClasses.map((c: TBody) => c.deckLockMet)
    ).toEqual([false, false])
    const { config } = await stored(id)
    const defaults = {
      attack: config.defaultAttack,
      defense: config.defaultDefense,
      accuracy: config.defaultAccuracy,
      evasion: config.defaultEvasion,
      celerity: config.defaultCelerity,
      piercing: config.defaultPiercing,
      reflection: config.defaultReflection,
    }
    expect(player(none.body).modifiers).toEqual(defaults)

    await reopen(id)
    const reopened = player((await get(id).expect(200)).body)
    expect(reopened.playerClasses).toEqual(player(none.body).playerClasses)
    expect(reopened.specializations).toEqual(player(none.body).specializations)
    expect(reopened.modifiers).toEqual(defaults)
  })

  it('REQ-135: save sem as chaves da FEAT-15 projeta listas vazias', async () => {
    const id = await setup('legado')
    const legacy = player((await get(id).expect(200)).body)
    expect(legacy.questBoard).toEqual([])
    expect(legacy.openQuests).toEqual([])
    expect(legacy.questChoices).toEqual([])
    expect(legacy.specializations).toEqual([])
  })

  it('REQ-135: laboratório valida questBoardSize e restaura o padrão', async () => {
    const lab = () => request(server())
    const initial = await lab().get('/lab/config').expect(200)
    expect(initial.body.values.questBoardSize).toBe(3)
    expect(initial.body.defaults.questBoardSize).toBe(3)
    const invalid = await lab()
      .patch('/lab/config')
      .send({ questBoardSize: 0 })
      .expect(400)
    expect(invalid.body.error).toMatchObject({
      code: 'LAB_CONFIG_INVALID',
      details: { fields: [{ field: 'questBoardSize', reason: 'outOfRange' }] },
    })
    const patched = await lab()
      .patch('/lab/config')
      .send({ questBoardSize: 4 })
      .expect(200)
    expect(patched.body.values.questBoardSize).toBe(4)
    expect(patched.body.defaults.questBoardSize).toBe(3)
    const reset = await lab().post('/lab/config/reset').expect(200)
    expect(reset.body.values.questBoardSize).toBe(3)
  })

  it('REQ-135: o editor publica a missão e recusa referência e destino inválidos', async () => {
    const body = {
      slug: 'help-at-the-port',
      type: 'zoneQuest',
      title: 'Ajuda no Porto',
      summary: 'Socorra o viajante',
      stages: [
        {
          type: 'randomEvent',
          text: 'Ajude o viajante',
          location: { type: 'zoneTitle', title: 'Porto Cinzento' },
          eventCardId: 'fixture.wounded-traveler',
        },
      ],
      rewards: [],
    }
    const created = await request(server())
      .post('/lab/content/collections/fixture/cards')
      .send(body)
      .expect(201)
    expect(created.body).toMatchObject({
      status: 'draft',
      card: { id: 'fixture.help-at-the-port' },
    })
    const published = await request(server())
      .post('/lab/content/cards/fixture.help-at-the-port/publish')
      .expect(200)
    expect(published.body.status).toBe('published')

    const put = (stage: object) =>
      request(server())
        .put('/lab/content/cards/fixture.help-at-the-port')
        .send({ ...body, stages: [{ ...body.stages[0], ...stage }] })
        .expect(400)
    const wrongEvent = await put({ eventCardId: 'fixture.howling-wolves' })
    expect(wrongEvent.body.error).toMatchObject({
      code: 'CONTENT_INVALID',
      details: {
        fields: [
          {
            path: 'stages.0.eventCardId',
            message:
              'A carta referenciada deve ser um evento aleatório executável da mesma coleção.',
          },
        ],
      },
    })
    const wrongZone = await put({
      location: { type: 'zoneTitle', title: 'Porto Inexistente' },
    })
    expect(wrongZone.body.error).toMatchObject({
      code: 'CONTENT_INVALID',
      details: {
        fields: [
          {
            path: 'stages.0.location.title',
            message: 'Não há uma zona com esse título na coleção.',
          },
        ],
      },
    })
    const card = await request(server())
      .get('/catalog/cards/fixture.help-at-the-port')
      .expect(200)
    expect(card.body.stages[0]).toMatchObject({
      eventCardId: 'fixture.wounded-traveler',
      location: { type: 'zoneTitle', title: 'Porto Cinzento' },
    })
  })
})
