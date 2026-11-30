/* global require, process, console, fetch */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { config } = require('dotenv')
const { Client } = require('pg')

config({ quiet: true })
const base = process.env.FEAT23_API_URL ?? 'http://localhost:3336'
const db = new Client({ connectionString: process.env.DATABASE_URL })
const seed = [0, 0, 0, 10]
const a = 'fixture.trade-a'
const b = 'fixture.trade-b'
const slot = (cardId) => ({ cardId, quantity: 1 })
const side = (gold = 0, items = []) => ({ gold, items })
const gold = ({ members }) => members.map(({ player }) => player.gold)
const events = (receipt) =>
  receipt.domainEvents.filter(({ type }) => type.startsWith('trade'))
const empty = side()
const sword = 'fixture.short-sword'
const shield = 'fixture.oak-shield'
const attribute = 'fixture.strength-basic'
const standard = {
  refinement: 0,
  repairMarks: 0,
  broken: false,
  enchantments: [],
}
const modified = {
  refinement: 4,
  repairMarks: 2,
  broken: true,
  enchantments: [
    {
      enchantment: {
        id: 'ember-edge',
        name: 'Fio de Brasa',
        kind: 'element',
        element: 'fire',
        bonusPercent: 10,
        materials: [],
      },
      zoneId: 'fixture.gray-harbor',
      slotIndex: 0,
    },
  ],
}
const indexed = (space, cardId) => ({ space, cardId, slotIndex: 0, copies: 1 })
const projectedEquipment = (state, active) => ({
  ...state,
  enchantments: state.enchantments.map((enchantment) => ({
    ...enchantment,
    active,
  })),
})

async function request(
  path,
  { method = 'GET', key = randomUUID(), body, status = 200 } = {}
) {
  const response = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  })
  const result = await response.json()
  assert(
    [status].flat().includes(response.status),
    JSON.stringify(result.error ?? { path, status: response.status })
  )
  return result
}

async function stored(id) {
  const {
    rows: [row],
  } = await db.query('select revision, state from parties where id = $1', [id])
  assert(row, 'A API e o roteiro precisam usar o mesmo PostgreSQL.')
  return row
}

async function save(id, state) {
  await db.query('update parties set state = $1 where id = $2', [state, id])
}

async function campaign(name, prepare = () => {}) {
  const { id } = await request('/parties', {
    method: 'POST',
    status: 201,
    body: {
      name: 'T-121 ' + name,
      characterName: 'Lia',
      playerClass: 'warrior',
      aiHelperCount: 2,
    },
  })
  const { state } = await stored(id)
  const [human, first, last] = state.members
  state.turnOrder = [first.id, human.id, last.id]
  state.turn.memberId = human.id
  state.turn.actionPoints = 0
  state.rngState = seed
  state.eventDecks = [{ zoneType: 'urban', cards: [], discard: [] }]
  for (const zone of state.dimension.map.zones) zone.questDeck = []
  for (const { player } of state.members) {
    player.zoneId = human.player.zoneId
    player.gold = 10
    player.inventory = []
    player.completionItems = []
    player.tcgFolder = []
  }
  prepare(state, human, first, last)
  await save(id, state)
  const path = '/parties/' + id
  return {
    id,
    human,
    first,
    last,
    get: () => request(path),
    session: (key) => request(path + '/session', { method: 'POST', key }),
    act: (body, key, status) =>
      request(path + '/actions', { method: 'POST', key, body, status }),
    report: (result) =>
      console.log(JSON.stringify({ name, id, seed, ...result })),
  }
}

function offer(party, target, offered, requested) {
  return {
    type: 'negotiate',
    expectedRevision: party.revision,
    inviteeMemberId: target.id,
    offered,
    requested,
  }
}

async function checkRefusal(game, body, reason, details = {}) {
  const snapshot = await stored(game.id)
  const { error } = await game.act(body, undefined, 409)
  assert.equal(error.code, 'ACTION_NOT_ALLOWED')
  assert.deepEqual(error.details, { reason, ...details })
  assert.deepEqual(await stored(game.id), snapshot)
}

function pendingState(target) {
  return (state, human, first, last) => {
    state.turn.memberId = first.id
    first.player.completionItems = [slot(a)]
    ;(target === 'human' ? human : last).player.completionItems = [slot(b)]
  }
}

async function humanTrades(game) {
  const before = await game.session()
  assert.equal(before.turn.actionPoints, 0)
  assert(
    before.tradeOptions.targets.some(
      ({ memberId }) => memberId === game.first.id
    )
  )
  const body = offer(before, game.first, side(2), empty)
  const key = randomUUID()
  const accepted = await game.act(body, key)
  assert.equal(accepted.tradeResult.outcome, 'accepted')
  assert.equal(accepted.pendingTrade, null)
  assert.deepEqual(gold(accepted), [8, 12, 10])
  assert.equal(accepted.turn.actionPoints, 0)
  const counter = offer(accepted, game.first, empty, side(2))
  const declineKey = randomUUID()
  const declined = await game.act(counter, declineKey)
  assert.equal(declined.tradeResult.outcome, 'declined')
  assert.equal(declined.pendingTrade, null)
  assert.deepEqual(declined.members, accepted.members)
  assert.deepEqual(await game.act(body, key), accepted)
  assert.deepEqual(await game.act(counter, declineKey), declined)
  await checkRefusal(game, body, 'staleTradeRevision')
  const current = await game.get()
  await checkRefusal(
    game,
    offer(current, game.human, side(1), empty),
    'tradeTargetUnavailable'
  )
  await checkRefusal(
    game,
    offer(current, game.first, side(9), empty),
    'tradeOfferUnavailable',
    { memberId: game.human.id, cause: 'assetUnavailable' }
  )
  assert.equal(
    (await game.act(offer(current, game.first, empty, empty), undefined, 400))
      .error.code,
    'ACTION_INVALID'
  )
  await db.query(
    "update party_action_receipts set response = response - 'tradeOptions' - 'pendingTrade' where party_id = $1 and key = $2",
    [game.id, key]
  )
  const legacy = { ...accepted }
  delete legacy.tradeOptions
  delete legacy.pendingTrade
  assert.deepEqual(await game.act(body, key), legacy)
  game.report({ revision: current.revision, gold: gold(current) })
}

async function humanDecision(game, accept) {
  const openKey = randomUUID()
  const opened = await game.session(openKey)
  const trade = opened.pendingTrade
  assert.equal(trade.decisionDeadlineAt, null)
  assert.equal(trade.initiatorMemberId, game.first.id)
  assert.deepEqual(trade.availableActions, ['respondToTrade'])
  assert.equal(opened.tradeOptions, null)
  assert.deepEqual(
    events(opened).map(({ type }) => type),
    ['tradeOpened']
  )
  assert.deepEqual((await game.get()).pendingTrade, trade)
  const reopened = await game.session()
  assert.equal(reopened.revision, opened.revision)
  assert.deepEqual(reopened.pendingTrade, trade)
  assert(!Object.hasOwn(reopened, 'tradeResult'))
  await checkRefusal(
    game,
    { type: 'cancelTrade', tradeId: trade.id },
    'choicePending'
  )
  await checkRefusal(
    game,
    { type: 'cancelTrade', tradeId: randomUUID() },
    'staleTrade'
  )
  await checkRefusal(
    game,
    offer(opened, game.first, side(1), empty),
    'choicePending'
  )
  const body = { type: 'respondToTrade', tradeId: trade.id, accept }
  const key = randomUUID()
  const rival = randomUUID()
  const attempts = accept
    ? await Promise.all([
        game.act(body, key, [200, 409]),
        game.act(body, rival, [200, 409]),
      ])
    : [await game.act(body, key)]
  const winners = attempts.filter(({ tradeResult }) => tradeResult)
  assert.equal(winners.length, 1)
  const response = winners[0]
  const winningKey = attempts[0] === response ? key : rival
  for (const { error } of attempts.filter((attempt) => attempt !== response)) {
    if (error.code !== 'ACTION_ADVANCE_PENDING') {
      assert.equal(error.code, 'ACTION_NOT_ALLOWED')
      assert.equal(error.details.reason, 'staleTrade')
    }
  }
  const resolved = events(response)[0]
  assert.equal(response.tradeResult.tradeId, trade.id)
  assert.equal(response.tradeResult.outcome, accept ? 'accepted' : 'declined')
  assert.equal(resolved.memberId, game.first.id)
  assert.equal(resolved.round, opened.turn.round)
  assert.deepEqual(resolved.payload, response.tradeResult)
  assert.deepEqual(await game.act(body, winningKey), response)
  assert.deepEqual(await game.session(openKey), opened)
  await checkRefusal(game, body, 'staleTrade')
  assert.equal(
    (await game.act({ ...body, accept: !accept }, winningKey, 409)).error.code,
    'ACTION_IDEMPOTENCY_CONFLICT'
  )
  const row = await stored(game.id)
  assert.deepEqual(
    row.state.members[1].player.completionItems,
    accept ? [slot(a), slot(b)] : [slot(a)]
  )
  game.report({
    revision: response.revision,
    openedAt: opened.revision,
    tradeId: trade.id,
    nextTrade: response.pendingTrade?.id,
    rng: row.state.rngState,
  })
  return response
}

async function aiDecision(game, accept) {
  const key = randomUUID()
  const receipt = await game.session(key)
  const pair = events(receipt)
  assert.deepEqual(
    pair.slice(0, 2).map(({ type }) => type),
    ['tradeOpened', 'tradeResolved']
  )
  assert.equal(pair[1].payload.outcome, accept ? 'accepted' : 'declined')
  assert.equal(pair[1].payload.inviteeMemberId, game.last.id)
  const after = await stored(game.id)
  assert.deepEqual(
    after.state.members[1].player.completionItems ?? [],
    accept ? [slot(a), slot(b)] : []
  )
  assert.deepEqual(gold(after.state), accept ? [10, 9, 11] : [10, 10, 10])
  if (!accept) {
    assert.deepEqual(after.state.members[1].player.inventory, [
      slot('fixture.lucky-coin'),
    ])
    assert(
      receipt.domainEvents.indexOf(pair[1]) <
        receipt.domainEvents.findIndex(({ type }) => type === 'turnEnded')
    )
  }
  assert.deepEqual(await game.session(key), receipt)
  assert.deepEqual(await stored(game.id), after)
  game.report({
    revision: receipt.revision,
    events: pair,
    gold: gold(receipt),
    rng: after.state.rngState,
  })
}

function equipmentSetup(state, human, first) {
  state.config.inventoryCapacity = 1
  state.config.mountInventorySlots = 1
  state.config.tcgFolderCapacity = 1
  human.player.inventory = [{ ...slot(sword), equipmentState: modified }]
  human.player.tcgFolder = [{ cardId: attribute, copies: 1 }]
  first.player.inventory = [slot(shield)]
  first.player.tcgFolder = [{ cardId: attribute, copies: 1 }]
  first.player.mount = {
    cardId: 'fixture.plow-horse',
    inventory: [slot(sword)],
    tcgFolder: [],
  }
}

// A IA só aceita com ganho próprio (REQ-194): oferecer a carta com 1 de ouro.
function extraFolderSetup(state, human, first) {
  state.config.tcgFolderCapacity = 1
  human.player.tcgFolder = [{ cardId: attribute, copies: 1 }]
  first.player.tcgFolder = [{ cardId: attribute, copies: 1 }]
  first.player.mount = {
    cardId: 'fixture.plow-horse',
    inventory: [],
    tcgFolder: [],
  }
}

async function equipment(game) {
  const party = await game.session()
  const { initiator, targets } = party.tradeOptions
  assert.deepEqual(
    initiator.items[0].equipmentState,
    projectedEquipment(modified, false)
  )
  assert(!Object.hasOwn(initiator.items[1], 'equipmentState'))
  assert.deepEqual(
    targets[0].items.find(({ space }) => space === 'inventory').equipmentState,
    standard
  )
  assert.deepEqual(
    targets[0].items.find(({ space }) => space === 'mountInventory')
      .equipmentState,
    standard
  )
  const sale = side(1, [
    indexed('inventory', sword),
    { space: 'tcgFolder', cardId: attribute, copies: 1 },
  ])
  await checkRefusal(
    game,
    offer(party, game.first, sale, empty),
    'tradeOfferUnavailable',
    { memberId: game.first.id, cause: 'inventoryFull' }
  )
  const result = await game.act(
    offer(party, game.first, sale, side(0, [indexed('inventory', shield)]))
  )
  assert.equal(result.tradeResult.outcome, 'accepted')
  const { state } = await stored(game.id)
  const [human, first] = state.members.map(({ player }) => player)
  assert.deepEqual(human.inventory, [slot(shield)])
  assert.deepEqual(first.inventory, [
    { ...slot(sword), equipmentState: modified },
  ])
  assert.deepEqual(first.mount.tcgFolder, [{ cardId: attribute, copies: 1 }])
  game.report({ revision: result.revision, gold: gold(result) })
}

async function invalidatePendingTrade(game) {
  const opened = await game.session()
  const trade = opened.pendingTrade
  assert(trade, 'O cenário exige uma oferta pendente.')
  const { state } = await stored(game.id)
  assert(
    state.members[0].player.completionItems.some(({ cardId }) => cardId === b)
  )
  state.members[0].player.completionItems = []
  await save(game.id, state)
  return opened
}

async function revalidation(game) {
  const opened = await invalidatePendingTrade(game)
  const trade = opened.pendingTrade
  await checkRefusal(
    game,
    { type: 'respondToTrade', tradeId: trade.id, accept: true },
    'tradeOfferUnavailable',
    { memberId: game.human.id, cause: 'assetUnavailable' }
  )
  assert.deepEqual((await game.get()).pendingTrade, trade)
  game.report({ revision: opened.revision, tradeId: trade.id })
}

async function pendingEquipment() {
  const working = { ...modified, broken: false }
  const game = await campaign(
    'equipamento-pendente',
    (state, human, first, last) => {
      state.turn.memberId = first.id
      first.player.mount = {
        cardId: 'fixture.plow-horse',
        inventory: [{ ...slot(sword), equipmentState: working }],
        tcgFolder: [],
      }
      human.player.gold = 100
      last.player.zoneId = 'fixture.old-mine'
    }
  )
  const opened = await game.session()
  assert.deepEqual(opened.pendingTrade.offered.items, [
    {
      ...indexed('mountInventory', sword),
      equipmentState: projectedEquipment(working, true),
    },
  ])
  assert.deepEqual((await game.get()).pendingTrade, opened.pendingTrade)
  game.report({
    revision: opened.revision,
    tradeId: opened.pendingTrade.id,
    url: base + '/parties/' + game.id,
  })
}

function noTradeOptions(party) {
  assert.equal(party.tradeOptions, null)
  assert(!party.members[0].player.availableActions.includes('negotiate'))
}

async function restrictions() {
  const game = await campaign('restricoes')
  const active = await game.session()
  const { state } = await stored(game.id)
  const aiTurn = JSON.parse(JSON.stringify(state))
  aiTurn.turn.memberId = game.first.id
  await save(game.id, aiTurn)
  noTradeOptions(await game.get())
  await checkRefusal(
    game,
    offer(active, game.first, side(1), empty),
    'notYourTurn'
  )

  const noTarget = JSON.parse(JSON.stringify(state))
  for (const helper of noTarget.members.slice(1))
    helper.player.zoneId = 'fixture.old-mine'
  noTarget.schemaVersion = 10
  delete noTarget.pendingTrade
  await save(game.id, noTarget)
  const legacy = await game.get()
  noTradeOptions(legacy)
  assert.equal(legacy.pendingTrade, null)
  await checkRefusal(
    game,
    offer(legacy, game.first, side(1), empty),
    'tradeTargetUnavailable'
  )

  const { createCombat } = require('../dist/domain/campaign/enterprise/combat')
  const wolves = await request('/catalog/cards/fixture.howling-wolves')
  state.combat = createCombat(
    randomUUID(),
    wolves,
    game.human.id,
    game.human.player,
    state.config
  )
  await save(game.id, state)
  const combat = await game.get()
  noTradeOptions(combat)
  await checkRefusal(
    game,
    offer(combat, game.first, side(1), empty),
    'combatInProgress'
  )
  game.report({ revision: combat.revision })
}

async function main() {
  assert(process.env.DATABASE_URL, 'Defina DATABASE_URL para o banco da API.')
  const health = await request('/health')
  const dimension = await request('/catalog/cards/fixture.test-dimension')
  assert.deepEqual(dimension.completion.requirement, [
    { cardId: a, count: 1 },
    { cardId: b, count: 1 },
  ])
  console.log(JSON.stringify({ api: base, health }))
  await db.connect()
  try {
    if (process.argv[2] === 'reserve-recovery') {
      const invalidated = await campaign(
        'FE revalidacao',
        pendingState('human')
      )
      const opened = await invalidatePendingTrade(invalidated)
      invalidated.report({
        revision: opened.revision,
        tradeId: opened.pendingTrade.id,
        memberId: invalidated.human.id,
      })
      for (const name of ['controle', 'retomada-chave', 'retomada-sessao']) {
        const game = await campaign('FE ' + name, pendingState('human'))
        const session = await game.session()
        assert(session.pendingTrade, 'O cenário exige uma oferta pendente.')
        game.report({
          revision: session.revision,
          tradeId: session.pendingTrade.id,
        })
      }
      return
    }
    if (process.argv[2] === 'reserve-extra-folder') {
      const game = await campaign('FE capacidade-pasta-extra', extraFolderSetup)
      const { revision } = await stored(game.id)
      game.report({ revision, url: base + '/parties/' + game.id })
      return
    }
    if (process.argv[2] === 'reserve-matrix') {
      const opened = async (name, prepare, mutate = () => {}) => {
        const game = await campaign('FE ' + name, prepare)
        await game.session()
        const { state } = await stored(game.id)
        await mutate(state, game)
        await save(game.id, state)
        const { revision } = await stored(game.id)
        game.report({ revision, url: base + '/parties/' + game.id })
        return game
      }
      const helpersAway = (state) => {
        for (const helper of state.members.slice(1))
          helper.player.zoneId = 'fixture.old-mine'
      }
      const allAway = (state) => {
        for (const { player } of state.members)
          player.zoneId = 'fixture.old-mine'
      }
      const {
        createCombat,
      } = require('../dist/domain/campaign/enterprise/combat')
      const wolves = await request('/catalog/cards/fixture.howling-wolves')
      const unopened = async (name, prepare) => {
        const game = await campaign('FE ' + name, prepare)
        const { revision } = await stored(game.id)
        game.report({ revision, url: base + '/parties/' + game.id })
      }
      await unopened('ia-ia-recusa', (state, human, first) => {
        state.turn.memberId = first.id
        human.player.zoneId = 'fixture.old-mine'
        state.config.treasureValueUncommon = 1
        first.player.inventory = [slot('fixture.lucky-coin')]
      })
      await opened('projecao-combate', undefined, (state, game) => {
        state.combat = createCombat(
          randomUUID(),
          wolves,
          game.human.id,
          game.human.player,
          state.config
        )
      })
      await opened('projecao-escolha-pendente', pendingState('human'))
      await opened('projecao-vez-ia', undefined, (state, game) => {
        state.turn.memberId = game.first.id
      })
      await opened('projecao-zona-proibitiva', undefined, allAway)
      await opened('projecao-sem-alvo', undefined, helpersAway)
      await opened('projecao-save-legado', undefined, (state) => {
        state.schemaVersion = 10
        delete state.pendingTrade
      })
      const historic = await opened('recibo-historico')
      const party = await historic.get()
      const body = offer(party, historic.first, side(2), empty)
      const key = randomUUID()
      await historic.act(body, key)
      await db.query(
        "update party_action_receipts set response = response - 'tradeOptions' - 'pendingTrade' where party_id = $1 and key = $2",
        [historic.id, key]
      )
      historic.report({ historicKey: key, body })
      await unopened('capacidade-espaco-exato', equipmentSetup)
      await unopened('capacidade-pasta-extra', extraFolderSetup)
      for (const name of ['capacidade-bolsa-limite', 'capacidade-bolsa-acima'])
        await unopened(name, (state, human, first) => {
          state.config.purseCapacity = 12
          first.player.gold = 11
        })
      await unopened('restricao-corpo-invalido')
      await unopened('restricao-revisao-antiga')
      await unopened('restricao-zona-proibida', allAway)
      await unopened('restricao-alvo-inelegivel', helpersAway)
      await opened('cancelamento-pelo-convidado', pendingState('human'))
      return
    }
    if (process.argv[2] === 'reserve-equipment') {
      for (const name of ['equipamento', 'inventario-cheio']) {
        const game = await campaign('FE ' + name, equipmentSetup)
        const { revision } = await stored(game.id)
        game.report({ revision, url: base + '/parties/' + game.id })
      }
      return
    }
    if (process.argv[2] === 'reserve') {
      const reserves = [
        ['humano-ia', undefined],
        ['ia-humano-aceite', pendingState('human')],
        ['ia-humano-recusa', pendingState('human')],
        ['ia-ia-aceite', pendingState('helper')],
        ['equipamento', equipmentSetup],
      ]
      for (const [name, prepare] of reserves) {
        const game = await campaign('FE ' + name, prepare)
        const { revision } = await stored(game.id)
        game.report({ revision, url: base + '/parties/' + game.id })
      }
      return
    }
    const cases = [
      ['equipamento-pendente', pendingEquipment],
      ['restricoes', restrictions],
      [
        'equipamento',
        async () => equipment(await campaign('equipamento', equipmentSetup)),
      ],
      [
        'revalidacao',
        async () =>
          revalidation(await campaign('revalidacao', pendingState('human'))),
      ],
      ['humano-ia', async () => humanTrades(await campaign('humano-ia'))],
      [
        'ia-humano-aceite',
        async () =>
          humanDecision(
            await campaign('ia-humano-aceite', pendingState('human')),
            true
          ),
      ],
      [
        'ia-humano-recusa',
        async () =>
          humanDecision(
            await campaign('ia-humano-recusa', pendingState('human')),
            false
          ),
      ],
      [
        'duas-pausas',
        async () => {
          const game = await campaign(
            'duas-pausas',
            (state, human, first, last) => {
              pendingState('human')(state, human, first, last)
              state.turnOrder = [first.id, last.id, human.id]
              human.player.completionItems[0].quantity = 2
              last.player.completionItems = [slot(a)]
            }
          )
          const result = await humanDecision(game, true)
          assert.equal(result.pendingTrade.initiatorMemberId, game.last.id)
          assert.equal(
            events(result)[1].payload.tradeId,
            result.pendingTrade.id
          )
        },
      ],
      [
        'ia-ia-aceite',
        async () =>
          aiDecision(
            await campaign('ia-ia-aceite', pendingState('helper')),
            true
          ),
      ],
      [
        'ia-ia-recusa',
        async () =>
          aiDecision(
            await campaign('ia-ia-recusa', (state, human, first) => {
              state.turn.memberId = first.id
              human.player.zoneId = 'fixture.old-mine'
              state.config.treasureValueUncommon = 1
              first.player.inventory = [slot('fixture.lucky-coin')]
            }),
            false
          ),
      ],
      [
        'zona-proibitiva',
        async () => {
          const game = await campaign('zona-proibitiva', (state) => {
            for (const { player } of state.members)
              player.zoneId = 'fixture.old-mine'
          })
          const party = await game.session()
          assert.equal(party.tradeOptions, null)
          assert(
            !party.members[0].player.availableActions.includes('negotiate')
          )
          await checkRefusal(
            game,
            offer(party, game.first, side(1), empty),
            'zoneActionUnavailable'
          )
          game.report({ revision: party.revision })
        },
      ],
      [
        'bolsa',
        async () => {
          const game = await campaign('bolsa', (state, human, first) => {
            state.config.purseCapacity = 12
            first.player.gold = 11
          })
          const party = await game.session()
          await checkRefusal(
            game,
            offer(party, game.first, side(3), side(1)),
            'tradeOfferUnavailable',
            { memberId: game.first.id, cause: 'purseFull' }
          )
          const result = await game.act(
            offer(party, game.first, side(2), side(1))
          )
          assert.equal(result.tradeResult.outcome, 'accepted')
          assert.deepEqual(gold(result), [9, 12, 10])
          game.report({ revision: result.revision, gold: gold(result) })
        },
      ],
    ]
    for (const [name, run] of cases) {
      if (process.argv[2] && process.argv[2] !== name) continue
      try {
        await run()
        console.log('PASS ' + name)
      } catch (error) {
        console.error('FAIL ' + name, error)
        process.exitCode = 1
      }
    }
  } finally {
    await db.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
