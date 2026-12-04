import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import pg from 'pg'

const mode = process.argv[2]
const content = process.env.T160_CONTENT
assert(content, 'Defina T160_CONTENT com o CONTENT_DIR descartável da API.')
const api = process.env.T160_URL ?? 'http://localhost:3333'
const manifest = join(dirname(content), `${content.split(/[\\/]/).at(-1)}.json`)
const editor = '/lab/content'
const S = 'fixture.strength-basic'
const E = 'fixture.endurance-basic'
const X = 'fixture.strength-exclusive'
const SYN = 'fixture.t160-synergy'
const H = 'fixture.t160-enhanced'
const LEGACY = 't160-empty.legacy-synergy'
const booster = 't160-booster.pack'
const empty = 't160-empty.pack'
const copies = (cardId, copies) => ({ cardId, copies })
const slot = (cardId, quantity = 1) => ({ cardId, quantity })
const player = party => party.members[0].player
const partyPath = id => '/parties/' + id
const useVault = (...operations) => ({ type: 'useVault', operations })
const cardEditor = id => editor + '/cards/' + id

async function request(path, expected = 200, method = 'GET', body) {
  const isForm = body instanceof FormData
  const response = await fetch(api + path, {
    method,
    ...(body !== undefined && {
      headers: isForm ? {} : { 'content-type': 'application/json' },
      body: isForm ? body : JSON.stringify(body),
    }),
  })
  const data = await response.json()
  assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(data)}`)
  return data
}

const act = (id, body, status = 200) => request(partyPath(id) + '/actions', status, 'POST', body)
const post = (path, body, status = 201) => request(path, status, 'POST', body)
const catalog = id => request('/catalog/cards/' + id)
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })

async function row(id) {
  const { rows: [result] } = await db.query('select * from parties where id = $1', [id])
  assert(result, 'A API e o preparador precisam usar o mesmo banco.')
  return result
}

const writeState = (id, state) => db.query('update parties set state = $1 where id = $2', [state, id])
const field = (body, path) => {
  assert.equal(body.error.code, 'CONTENT_INVALID')
  return body.error.details.fields.find(item => item.path === path)
}

const attr = (slug, attributeKind, attributeArt, rarity = 'common') => ({
  type: 'attribute',
  slug,
  name: slug,
  flavorText: null,
  rarity,
  attributeKind,
  attributeArt,
  attributes: attributeKind === 'synergy' ? ['strength', 'endurance'] : ['strength'],
  effects: attributeKind === 'enhanced' ? [{
    text: 'Recupere 10 de vida.',
    trigger: null,
    cost: [],
    activation: [{ kind: 'heal', amount: 10 }],
    duration: { kind: 'immediate' },
    mark: null,
  }] : [],
})
const cardCollection = id => editor + '/collections/' + id + '/cards'

async function card(collection, input, artAssetId) {
  const id = collection + '.' + input.slug
  if ((await fetch(api + '/catalog/cards/' + id)).ok) return id
  const draft = await post(cardCollection(collection), input)
  assert.equal(draft.card.attributeArt, input.attributeArt)
  if (artAssetId) {
    const rejected = field(await post(cardEditor(id) + '/publish', undefined, 400), 'artAssetId')
    assert.equal(rejected?.message, 'Vincule uma imagem para publicar esta carta de atributo exclusiva.')
    await request(cardEditor(id), 200, 'PUT', { ...input, artAssetId })
  }
  const published = await post(cardEditor(id) + '/publish', undefined, 200)
  assert.equal(published.card.id, id)
  return id
}

async function createSave(name) {
  const { id } = await post('/parties', { name: 'T160 ' + name, characterName: 'Lia', playerClass: 'warrior' })
  const party = await post(partyPath(id) + '/session', undefined, 200)
  assert.deepEqual(player(party).vault.decks, [[copies(E, 30), copies(S, 30)]])
  assert.deepEqual(player(party).tcgFolder, [])
  return row(id)
}

async function stageLegacyContent() {
  const fixturePath = join(content, 'fixture', 'attribute.json')
  const fixtureCards = JSON.parse(await readFile(fixturePath, 'utf8'))
  const exclusive = fixtureCards.find(item => item.id === X)
  assert(exclusive?.artAssetId)
  delete exclusive.attributeArt
  await writeFile(fixturePath, JSON.stringify(fixtureCards, null, 2) + '\n')

  const emptyPath = join(content, 't160-empty', 'attribute.json')
  const emptyCards = JSON.parse(await readFile(emptyPath, 'utf8'))
  const { slug, type, attributeArt, ...legacy } = attr('legacy-synergy', 'synergy', 'exclusive')
  await writeFile(emptyPath, JSON.stringify([
    ...emptyCards.filter(item => item.id !== LEGACY),
    { ...legacy, id: LEGACY },
  ], null, 2) + '\n')
}

async function setup() {
  await readFile(join(content, 'fixture', 'collection.json'))
  const health = await request('/health')
  await request('/lab/config')
  const form = new FormData()
  form.set('file', new Blob([await readFile('test/fixtures/assets/red-4x2.png')], { type: 'image/png' }), 'red-4x2.png')
  const asset = await post(editor + '/assets', form)
  const bytes = await readFile(join(content, 'assets', asset.id))
  const image = await fetch(asset.url)
  assert.equal(image.status, 200)
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), bytes)

  await card('fixture', attr('strength-exclusive', 'basic', 'exclusive'), asset.id)
  await card('fixture', attr('t160-synergy', 'synergy', 'exclusive', 'uncommon'), asset.id)
  await card('fixture', attr('t160-enhanced', 'enhanced', 'exclusive'), asset.id)
  if (!(await fetch(api + cardEditor('fixture.t160-draft'))).ok) {
    await post(cardCollection('fixture'), attr('t160-draft', 'basic', 'exclusive'))
  }

  const { collectionId, ...warrior } = JSON.parse(await readFile(join(content, 'fixture', 'class.json'), 'utf8')).find(def => def.playerClass === 'warrior')
  const classDraft = { ...warrior, playerClass: 'mage', name: 'T160 inválida', starterDeck: [copies(X, 60)] }
  await post(editor + '/collections/fixture/classes', classDraft)
  assert(field(await post(editor + '/classes/mage/publish', undefined, 400), 'starterDeck.0.cardId'))

  for (const id of ['t160-booster', 't160-empty']) {
    await post(editor + '/collections', { id, name: id, description: 'T-160' })
    await card(id, attr('standard', 'basic', 'standard'))
    if (id === 't160-booster') {
      await card(id, attr('exclusive', 'basic', 'exclusive'), asset.id)
      await card(id, attr('synergy', 'synergy', 'exclusive', 'uncommon'), asset.id)
    }
    await post(cardCollection(id), {
      type: 'item', slug: 'pack', name: 'Booster T-160', flavorText: null,
      rarity: 'common', itemCategory: 'booster', tags: [], effects: [],
      toolKind: null, scavengeZoneTypes: [], scavengeTool: null, boosterCollectionId: id,
    })
    await post(cardEditor(id + '.pack') + '/publish', undefined, 200)
  }

  const saves = {}
  for (const name of ['decks', 'adjustDeck', 'editBuild', 'prepare', 'useVault', 'emptyPrepare', 'emptyVault', 'legacy']) {
    const initial = await createSave(name)
    const { state } = initial
    const p = player(state)
    state.turn.actionPoints = 3
    state.rngState = [0, 0, 0, 10]
    state.config.maxCopiesPerCard = 4
    Object.assign(state.config, {
      boosterCardCount: 8,
      boosterChanceCommon: 1000,
      boosterChanceUncommon: 0,
      boosterChanceRare: 0,
      boosterChanceEpic: 0,
      boosterChanceLegendary: 0,
    })
    if (name === 'adjustDeck') p.tcgFolder = [copies(X, 7), copies(SYN, 5), copies(H, 5)]
    if (name === 'editBuild') p.vault.slots = [slot(X, 7), slot(SYN, 5), slot(H, 5)]
    if (name === 'prepare' || name === 'emptyPrepare') p.inventory = [slot(name === 'prepare' ? booster : empty)]
    if (name === 'useVault' || name === 'emptyVault') p.vault.slots = [slot(name === 'useVault' ? booster : empty)]
    if (name === 'legacy') {
      p.build = [copies(E, 31), copies(S, 28), copies(LEGACY, 1)]
      p.vault.decks = [[copies(S, 60)]]
      p.tcgFolder = [copies(S, 2)]
      p.vault.slots = [slot(E, 3)]
      p.deck = [S, E]
      p.hand = [S]
      p.discard = [E]
    }
    await writeState(initial.id, state)
    const { id, revision, status, saved_at } = initial
    saves[name] = { id, state, revision, status, saved_at, memberId: state.members[0].id }
  }
  await writeFile(manifest, JSON.stringify({ api, health, asset, saves }, null, 2))
  await stageLegacyContent()
  console.log(JSON.stringify({ api, health, asset, manifest, saves: Object.fromEntries(Object.entries(saves).map(([name, save]) => [name, { id: save.id, memberId: save.memberId }])) }))
}

async function verify(data) {
  const get = name => request(partyPath(data.saves[name].id))
  for (const id of [S, E, X, SYN, H, LEGACY]) {
    const value = await catalog(id)
    const editorValue = await request(cardEditor(id))
    const exported = await request(editor + '/collections/' + value.collectionId + '/export')
    for (const entry of [value, editorValue.card, exported.cards.find(item => item.card.id === id).card]) {
      assert.equal(entry.id, id)
      assert.equal(entry.attributeArt, [S, E].includes(id) ? 'standard' : 'exclusive')
      const noImage = [S, E, LEGACY].includes(id)
      assert.equal(entry.artAssetId, noImage ? null : data.asset.id)
      if (noImage) assert.equal(entry.imageUrl, null)
    }
  }
  console.log('REQ-219 e REQ-224 (conteúdo e arte legados): OK')

  const deckId = data.saves.decks.id
  const deck = [copies(S, 60)]
  const saved = await act(deckId, useVault({ operation: 'saveDeck', cards: deck }, { operation: 'unpackDeck', deckIndex: 0 }))
  assert.deepEqual(player(saved).vault, { slots: [], decks: [deck], gold: 0 })
  console.log('REQ-220: OK')

  for (const path of ['adjustDeck', 'editBuild']) {
    const { id } = data.saves[path]
    const before = await get(path)
    const availability = party => player(party).buildAvailability[path]
    for (const [cardId, maxCopies] of [[S, null], [E, null], [X, 7], [SYN, 4], [H, 4]]) {
      assert.deepEqual(availability(before).find(item => item.cardId === cardId), { cardId, maxCopies })
    }
    const edit = (cardId, count, status) => {
      const build = [copies(E, 30), copies(S, 30 - count), copies(cardId, count)]
      return act(id, path === 'adjustDeck' ? { type: path, build } : useVault({ operation: path, build }), status)
    }
    for (const [cardId, count, reason] of [[X, 8, 'notOwned'], [SYN, 5, 'copyLimitExceeded'], [H, 5, 'copyLimitExceeded']]) {
      const { error } = await edit(cardId, count, 409)
      assert.equal(error.code, 'ACTION_NOT_ALLOWED')
      assert.deepEqual(error.details, { reason, cardId, ...(path === 'editBuild' && { operationIndex: 0 }) })
      assert.deepEqual(await get(path), before)
    }
    const after = await edit(X, 7, 200)
    assert.equal(player(after).buildSize, 60)
    assert.deepEqual(player(after).build.find(item => item.cardId === X), copies(X, 7))
    assert.deepEqual(availability(after), availability(before))
    const persisted = player((await row(id)).state)
    assert(!persisted.tcgFolder.some(item => item.cardId === X))
    assert(!persisted.vault.slots.some(item => item.cardId === X))
    console.log(`REQ-221 e REQ-222 (${path}): OK`)
  }

  for (const name of ['prepare', 'useVault', 'emptyPrepare', 'emptyVault']) {
    const { id } = data.saves[name]
    const isEmpty = name.startsWith('empty')
    const usesVault = ['useVault', 'emptyVault'].includes(name)
    const cardId = isEmpty ? empty : booster
    const operation = { operation: 'openBooster', cardId }
    const before = await get(name)
    const after = await act(id, usesVault ? useVault(operation) : { type: 'prepare', ...operation }, isEmpty ? 409 : 200)
    if (isEmpty) {
      assert.equal(after.error.code, 'ACTION_NOT_ALLOWED')
      assert.deepEqual(after.error.details, { reason: 'boosterEmpty', ...(usesVault && { operationIndex: 0 }) })
      assert.deepEqual(await get(name), before)
    } else {
      const expected = [...Array(7).fill('t160-booster.exclusive'), 't160-booster.synergy']
      assert.deepEqual(player(after).lastBoosterOpening.cards.map(item => item.cardId), expected)
      const p = player((await row(id)).state)
      const stock = usesVault ? p.vault.slots : p.tcgFolder
      const amount = id => stock.filter(item => item.cardId === id).reduce((sum, item) => sum + (item.copies ?? item.quantity), 0)
      assert.equal(amount(expected[0]), 7)
      assert.equal(amount(expected[7]), 1)
      assert.equal((usesVault ? p.vault.slots : p.inventory).some(item => item.cardId === cardId), false)
    }
    console.log(`REQ-223 (${name}): OK`)
  }

  const { id, state } = data.saves.legacy
  await get('legacy')
  await post(partyPath(id) + '/session/end', undefined, 200)
  await post(partyPath(id) + '/session', undefined, 200)
  const snapshot = p => ({ build: p.build, hand: p.hand, deck: p.deck, discard: p.discard, folder: p.tcgFolder, vault: p.vault })
  assert.deepEqual(snapshot(player((await row(id)).state)), snapshot(player(state)))
  console.log('REQ-224 (save reaberto e regravado): OK')
}

async function restore({ saves }) {
  await db.query('begin')
  try {
    for (const { id, state, revision, status, saved_at } of Object.values(saves)) {
      await db.query('update parties set state = $1, revision = $2, status = $3, saved_at = $4 where id = $5',
        [state, revision, status, saved_at, id])
    }
    await db.query('commit')
  } catch (error) {
    await db.query('rollback')
    throw error
  }
}

assert(['setup', 'verify', 'restore', 'stage-legacy'].includes(mode))
await db.connect()
try {
  if (mode === 'setup') await setup()
  else {
    const data = JSON.parse(await readFile(manifest, 'utf8'))
    if (mode === 'restore') await restore(data)
    else if (mode === 'stage-legacy') {
      await stageLegacyContent()
      player(data.saves.legacy.state).build = [copies(E, 31), copies(S, 28), copies(LEGACY, 1)]
      await writeFile(manifest, JSON.stringify(data, null, 2))
      await restore(data)
    }
    else {
      await restore(data)
      try {
        await verify(data)
      } finally {
        await restore(data)
      }
    }
  }
} finally {
  await db.end()
}
