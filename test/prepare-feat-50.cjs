// T-253. Gere uma cópia com "content". Com a API nessa cópia, use "campaigns".
// O modo de verificação do Editor é reservado ao schema e conteúdo temporários do E2E.
/* global require, module, process, __dirname, console */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { spawn } = require('node:child_process')
const { readFile, writeFile, cp, mkdtemp } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { Client } = require('pg')
const { openCombat } = require('./prepare-feat-47.cjs')
const axe = 'fixture.rune-axe'
const card = 'fixture.howling-wolves'
const reveal = { kind: 'revealEnemyInfo', info: ['modifiers'], target: 'enemy' }
const effect = (activation, cost = []) => ({
  text: 'Sondagem',
  trigger: null,
  cost,
  activation: [activation],
  duration: { kind: 'immediate' },
  mark: null,
})
const spend = (amount) => [{ kind: 'spendVigor', amount }]
const scan = effect({
  ...reveal,
  info: ['abilities', 'vigor'],
  target: 'allEnemies',
})
async function writeContent(root) {
  async function edit(file, change) {
    const path = join(root, file + '.json')
    const data = JSON.parse(await readFile(path, 'utf8'))
    change(data)
    await writeFile(path, JSON.stringify(data))
  }
  await edit('fixture/item', (list) =>
    list.push({
      id: 'fixture.t253-shard',
      name: 'Fragmento',
      flavorText: null,
      rarity: 'common',
      itemCategory: 'material',
      completionItem: true,
      tags: [],
      effects: [],
      toolKind: null,
      scavengeZoneTypes: [],
      scavengeTool: null,
    })
  )
  await edit('fixture/dimension', (list) => {
    const dimension = list.find((x) => x.id === 'fixture.test-dimension')
    dimension.completion = {
      zoneTitle: 'Porto Cinzento',
      requirement: [
        {
          cardId: 'fixture.t253-shard',
          count: 1,
          hint: 'Dizem que as raízes mais velhas guardam promessas.',
        },
      ],
      grandPrize: { cards: [], gold: 0 },
      finalBoss: null,
    }
  })
  await edit('abilities', (list) => {
    const base = list.find((x) => x.ability.id === 'cleave')
    function add(id, props) {
      list.push({
        ...base,
        ability: {
          ...base.ability,
          id,
          name: id,
          amplify: null,
          cost: [],
          target: 'self',
          power: null,
          ...props,
        },
      })
    }
    add('t253-scan', { effects: [scan] })
    add('t253-heal', { effects: [effect({ kind: 'heal', amount: 15 })] })
    add('t253-extra', { effects: [effect({ kind: 'extraAttack', count: 1 })] })
    add('t253-hit', {
      target: 'opponent',
      power: 500,
      cost: spend(3),
      usesPerTurn: 2,
    })
    add('t253-bite', { holder: 'enemy', target: 'opponent', power: 1 })
  })
  await edit('fixture/equipment', (list) =>
    Object.assign(
      list.find((x) => x.id === axe),
      {
        abilityIds: ['t253-scan', 't253-heal', 't253-extra', 't253-hit'],
        effects: [effect(reveal, spend(1))],
      }
    )
  )
  await edit('fixture/combatEvent', (list) => {
    const event = list.find((x) => x.id === card)
    const [enemy] = event.enemies
    event.enemies = [
      {
        ...enemy,
        count: 2,
        health: 100,
        vigor: 10,
        enemyCategory: 'common',
        phases: [{ healthBelowPercent: 30, modifiers: { attack: 1 } }],
        abilityIds: ['t253-bite'],
        modifiers: { ...enemy.modifiers, celerity: 0, attack: 0, evasion: 0 },
      },
    ]
    event.badOutcome = { text: 'Fim.', steps: [] }
    event.goodOutcome = { text: 'Fim.', steps: [] }
  })
}
function client(base) {
  return async (path, body, method = body ? 'POST' : 'GET', status) => {
    const args = [
      '-q',
      '-sS',
      '--max-time',
      '15',
      '-w',
      '\n%{http_code}',
      '-X',
      method,
      '-H',
      'Content-Type: application/json',
      '-H',
      'Idempotency-Key: ' + randomUUID(),
    ]
    if (body) args.push('--data-binary', '@-')
    const child = spawn(
      process.platform === 'win32' ? 'curl.exe' : 'curl',
      [...args, base + path],
      { windowsHide: true }
    )
    let result = ''
    child.stdout.setEncoding('utf8').on('data', (chunk) => (result += chunk))
    child.stderr.pipe(process.stderr)
    child.stdin.end(JSON.stringify(body))
    await new Promise((resolve, reject) =>
      child
        .on('error', reject)
        .on('close', (code) =>
          code ? reject(Error('curl ' + code)) : resolve()
        )
    )
    const code = Number(result.slice(-3))
    assert(
      status ? code === status : code >= 200 && code < 300,
      path + ' ' + code + ' ' + result.slice(0, 450)
    )
    return JSON.parse(result.slice(0, -3))
  }
}
const party = { characterName: 'Lia', playerClass: 'warrior' }
async function campaign(api, db, scene) {
  const { id } = await api('/parties', {
    ...party,
    name: 'T-253 ' + scene + ' ' + randomUUID().slice(0, 6),
  })
  const path = '/parties/' + id
  const act = (body) => api(path + '/actions', body)
  const {
    rows: [row],
  } = await db.query('select state from parties where id=$1', [id])
  assert(row, 'A API e o preparador precisam usar o mesmo banco.')
  const s = row.state
  delete s.markets
  delete s.marketPool
  s.eventDecks = [{ zoneType: 'urban', cards: [card, card], discard: [] }]
  s.rngState = [0, 0, 0, 10]
  if (scene === 11) s.config.maxCombatCycles = 20
  const { player, id: J } = s.members[0]
  Object.assign(player, {
    health: 10,
    baseHealth: 20,
    peak: 0,
    vigor: scene === 6 ? 1 : 9,
  })
  delete player.expansions
  player.equipment.weapon = axe
  Object.assign(player.modifiers, { celerity: 500, accuracy: 500 })
  await db.query('update parties set state=$1 where id=$2', [s, id])
  await api(path + '/session', {})
  let { combat } = await openCombat(act)
  async function move(type, data = {}) {
    const response = await act({
      type,
      combatId: combat.id,
      turnId: combat.turn.id,
      ...data,
    })
    combat = response.combat
    return response.combatUpdates
  }
  const use = (name, targetId) =>
    move('useAbility', {
      equipmentSlot: 'weapon',
      abilityId: 't253-' + name,
      targetId,
    })
  const [E1, E2] = combat.enemies.map((x) => x.id)
  if (scene === 7) {
    await use('hit', E2)
    await use('extra')
  }
  return {
    id,
    J,
    E1,
    E2,
    act,
    move,
    use,
    get: () => combat,
    read: () => api(path),
  }
}

async function verify(base) {
  const api = client(base)
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await checkContent(api)
    const { J, E1, E2, get, read, move, use, act } = await campaign(api, db, 1)
    assert.equal(get().maxCycles, 40)
    assert.equal(get().enemies.length, 2)
    const info = (combat) => combat.enemies.map((e) => e.revealedInfo)
    assert.deepEqual(info(get()), [[], []])
    const updates = await move('activateCombatEffect', {
      effectId: get().effects[0].effectId,
      targetId: E1,
    })
    assert.equal(updates[0].type, 'combatEffectActivated')
    assert(updates[0].text)
    assert.deepEqual(updates[0].targetIds, [E1])
    assert.deepEqual(updates[1].targetIds, [E1])
    assert.equal(updates[1].type, 'combatEnemyInfoRevealed')
    assert.deepEqual(updates[1].info, ['modifiers'])
    assert.deepEqual(info(get()), [['modifiers'], []])
    assert.deepEqual((await read()).combat, get())
    await use('scan')
    const revealed = [
      ['modifiers', 'abilities', 'vigor'],
      ['abilities', 'vigor'],
    ]
    assert.deepEqual(info(get()), revealed)
    const end = await move('endCombatTurn')
    assert.deepEqual(
      end.find((x) => x.type === 'combatAbilityUsed' && x.actorId === E1)
        ?.targetIds,
      [J]
    )
    assert.deepEqual(info(get()), revealed)
    await use('hit', E2)
    await use('hit', E1)
    assert(!get())
    await act({ type: 'endTurn' })
    assert.deepEqual(info((await openCombat(act)).combat), [[], []])
    const low = (await campaign(api, db, 6)).get()
    assert(!low.abilities.some((x) => x.abilityId === 't253-hit'))
    assert(
      low.unavailableOptions.some(
        (x) =>
          x.abilityId === 't253-hit' &&
          x.targetId === null &&
          x.reasonText === 'Faltam 2 de Vigor.'
      )
    )
    const dead = await campaign(api, db, 7)
    assert.deepEqual(dead.get().effects[0].targetIds, [dead.E1])
    const blocked = () =>
      dead
        .get()
        .unavailableOptions.filter((x) => x.type === 'effect')
        .map((x) => [x.targetId, x.reasonText])
    assert.deepEqual(blocked(), [[dead.E2, 'Este inimigo já foi derrotado.']])
    await dead.move('combatAttack', { targetId: dead.E1 })
    assert.deepEqual(blocked(), [[null, 'A preparação deste turno já acabou.']])
    const heal = await (await campaign(api, db, 8)).use('heal')
    assert(
      heal.some(
        (x) =>
          x.type === 'combatHealthChanged' &&
          x.amount === 10 &&
          x.targetHealth === 20
      )
    )
    assert.equal((await campaign(api, db, 11)).get().maxCycles, 20)
  } finally {
    await db.end()
  }
  await avatars(base, false)
  await editor(api)
}
module.exports = { writeContent, verify, avatars }
async function avatars(base, real) {
  const api = client(base)
  const gallery = await api('/catalog/avatars')
  const group = await api('/parties', {
    ...party,
    name: 'T-253 avatares',
    aiHelperCount: 2,
  })
  const table = {
    alchemist: 'alquimista',
    artificer: 'artifice',
    bard: 'bardo',
    cleric: 'clerigo',
    druid: 'druida',
    mage: 'mago',
    monk: 'monge',
    ranger: 'patrulheiro',
    rogue: 'ladino',
    sorcerer: 'feiticeira',
    warlock: 'bruxo',
    warrior: 'guerreiro',
  }
  const helpers = group.members.filter((m) => m.kind === 'aiHelper')
  assert.equal(helpers.length, 2)
  for (const helper of helpers) {
    const expected = real
      ? table[helper.player.playerClasses[0].playerClass]
      : null
    assert.equal(helper.avatarId, expected)
    if (real) assert(gallery.some((x) => x.id === expected))
  }
}

async function editor(api) {
  const collection = '/lab/content/collections/fixture'
  const cards = '/lab/content/cards/fixture.'
  const item = {
    slug: 't253-shard',
    type: 'item',
    name: 'Fragmento',
    flavorText: null,
    rarity: 'common',
    itemCategory: 'material',
    completionItem: true,
    tags: [],
    effects: [],
    toolKind: null,
    scavengeZoneTypes: [],
    scavengeTool: null,
  }

  const dim = cards + 'test-dimension'
  const { card: dimension } = await api(dim)
  for (const key of ['id', 'collectionId', 'imageUrl', 'thumbnailUrl'])
    delete dimension[key]
  function body(hint) {
    return {
      ...dimension,
      slug: 'test-dimension',
      eventDecks: [{ zoneType: 'urban', cards: [{ cardId: card, copies: 2 }] }],
      completion: {
        zoneTitle: 'Porto Cinzento',
        requirement: [{ cardId: 'fixture.' + item.slug, count: 1, hint }],
        grandPrize: { cards: [], gold: 0 },
        finalBoss: null,
      },
    }
  }
  const hint = 'Dizem que as raízes mais velhas guardam promessas.'
  for (const value of [undefined, hint]) {
    await api(dim, body(value), 'PUT')
    const expected = value ?? null
    assert.equal((await api(dim)).card.completion.requirement[0].hint, expected)
    const exported = await api(collection + '/export')
    assert.equal(
      exported.cards.find((x) => x.card.id === 'fixture.test-dimension').card
        .completion.requirement[0].hint,
      expected
    )
    const group = await api('/parties', {
      ...party,
      name: 'T-253 dica ' + (value ? 'sim' : 'não'),
    })
    assert.equal(
      (await api('/parties/' + group.id)).objectives.current.steps[0].items[0]
        .hint,
      expected
    )
  }
  async function reject(url, input, path, message, method = 'PUT') {
    const before = method === 'PUT' ? await api(url) : null
    const { error } = await api(url, input, method, 400)
    assert.equal(error.code, 'CONTENT_INVALID')
    assert(
      error.details.fields.some(
        (f) => f.path === path && f.message === message
      ),
      JSON.stringify(error)
    )
    if (before) assert.deepEqual(await api(url), before)
  }
  await reject(
    dim,
    body('a'.repeat(201)),
    'completion.requirement.0.hint',
    'Use no máximo 200 caracteres.'
  )
  const lens = {
    ...item,
    slug: 't253-lens',
    name: 'Lente',
    completionItem: false,
    itemCategory: 'treasure',
    effects: [scan],
  }
  await api(collection + '/cards', lens)
  for (const [change, field, message] of [
    [{ info: [] }, 'info', 'Não pode ficar vazio.'],
    [{ info: ['vigor', 'vigor'] }, 'info.1', 'Valor repetido.'],
    [{ info: ['unknown'] }, 'info.0', 'Formato inválido.'],
    [{ target: 'unknown' }, 'target', 'Formato inválido.'],
    [
      { target: 'enemy' },
      'target',
      'Sem inimigo escolhido, use todos os inimigos.',
    ],
  ]) {
    await reject(
      cards + lens.slug,
      { ...lens, effects: [effect({ ...scan.activation[0], ...change })] },
      'effects.0.activation.0.' + field,
      message
    )
  }
  await reject(
    cards + lens.slug,
    {
      ...lens,
      effects: [{ ...scan, mark: 'buff', duration: { kind: 'infinite' } }],
    },
    'effects.0.duration',
    'Revelar informação do inimigo sempre dura até o fim do combate.'
  )
  const { ability } = require('./fixtures/content/abilities.json').find(
    (x) => x.ability.id === 'cleave'
  )
  await reject(
    '/lab/content/abilities',
    {
      ...ability,
      id: 'fixture.t253-invalid',
      holder: 'both',
      effects: [scan],
      amplify: null,
    },
    'holder',
    'O campo é incompatível com a habilidade.',
    'POST'
  )
}

async function main() {
  const mode = process.argv[2]
  if (mode === 'content') {
    const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-50-'))
    await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
    await writeContent(root)
    console.log(root)
    return
  }
  assert.equal(mode, 'campaigns', 'Use content ou campaigns.')
  require('dotenv').config({ quiet: true })
  assert(
    process.env.DATABASE_URL,
    'Defina DATABASE_URL para o mesmo banco da API.'
  )
  const api = client(process.env.FEAT50_API_URL ?? 'http://localhost:3333')
  await checkContent(api)
  await prepareGroups(api)
}
async function checkContent(api) {
  assert.match((await api('/health')).contractVersion, /^1\.\d+$/)
  const weapon = await api('/catalog/cards/' + axe)
  assert(
    weapon.abilities.some((x) => x.id === 't253-scan'),
    'Use a cópia da T-253.'
  )
  assert.equal(
    (await api('/lab/config')).values.maxCombatCycles,
    40,
    'Cenário 11 requer o padrão de 40 ciclos.'
  )
}
async function prepareGroups(api) {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  try {
    await db.connect()
    for (const scene of [1, 6, 7, 8, 11]) {
      const { id, J, E1, E2, get } = await campaign(api, db, scene)
      const { id: combatId, turn, effects, maxCycles } = get()
      console.log(
        JSON.stringify({
          scene,
          id,
          J,
          E1,
          E2,
          combatId,
          turnId: turn.id,
          effectId: effects[0]?.effectId,
          maxCycles,
        })
      )
    }
  } finally {
    await db.end()
  }
}
if (require.main === module)
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
