import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rmdir,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [mode, directory] = process.argv.slice(2)
const api = process.env.T155_URL ?? 'http://localhost:3333'
const assetsPath = '/lab/content/assets'
const batchPath = '/lab/content/import/batch'
const fixture = 'fixture'
const target = 't155-seed'
const failureId = 't155-falha'
const fixtureFiles = 'test/fixtures/assets'
const red = 'red-4x2.png'
const blue = 'blue-1x1.webp'

const json = (value) => JSON.stringify(value, null, 2) + '\n'
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))
const writeJson = (path, value) => writeFile(path, json(value))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function assetFile(filename, contentType) {
  const bytes = await readFile(join(fixtureFiles, filename))
  return {
    id: hash(bytes) + filename.slice(filename.lastIndexOf('.')),
    contentType,
    base64: bytes.toString('base64'),
  }
}

const legacy = await assetFile(red, 'image/png')
const novel = await assetFile(blue, 'image/webp')
const nickname = 'Arte de Verificação'
const attribute = (slug, name = slug, artAssetId) => ({
  slug,
  name,
  type: 'attribute',
  flavorText: null,
  rarity: 'common',
  attributeKind: 'basic',
  attributes: ['strength'],
  effects: [],
  artAssetId,
})
const editorCard = (collectionId, status, { slug, ...input }) => ({
  status,
  card: { ...input, id: collectionId + '.' + slug, collectionId },
})
const collection = (id, cards = [], assets) => ({
  formatVersion: assets ? 2 : 1,
  collection: { id, name: id, description: '' },
  cards,
  ...(assets && { assets }),
})
const cardBatch = (...cards) => ({
  formatVersion: 1,
  mode: 'cards',
  collectionId: target,
  cards,
})
const collectionBatch = (...collections) => ({
  formatVersion: 1,
  mode: 'collections',
  collections,
})
const occupied = attribute('ocupada')
const free = attribute('livre')
const mixedCards = cardBatch(occupied, free, { slug: 'invalida' })
const mixedCollections = collectionBatch(
  collection(fixture),
  collection(
    't155-nova',
    [
      editorCard(
        't155-nova',
        'published',
        attribute('arte', 'Arte nova', novel.id)
      ),
    ],
    [novel]
  ),
  collection('t155-invalida', [null])
)
const embeddedKnown = collectionBatch(
  collection(
    't155-conhecida',
    [
      editorCard(
        't155-conhecida',
        'draft',
        attribute('arte', 'Arte importada', legacy.id)
      ),
    ],
    [legacy]
  )
)
const oversized = collectionBatch(collection(fixture, Array(500).fill(null)), {
  cards: [null],
})
const booster = (id, dependency) => ({
  status: 'draft',
  card: {
    id: id + '.booster',
    collectionId: id,
    type: 'item',
    name: 'Booster',
    flavorText: null,
    rarity: 'common',
    itemCategory: 'booster',
    tags: [],
    effects: [],
    toolKind: null,
    scavengeZoneTypes: [],
    scavengeTool: null,
    boosterCollectionId: dependency,
  },
})
const ordered = collectionBatch(
  collection('t155-antes', [booster('t155-antes', 't155-depois')]),
  collection('t155-depois'),
  collection('t155-usa-anterior', [booster('t155-usa-anterior', 't155-depois')])
)
const failure = collectionBatch(
  collection('t155-preservada'),
  collection(
    failureId,
    [
      editorCard(
        failureId,
        'published',
        attribute('arte', 'Arte da falha', novel.id)
      ),
    ],
    [novel, legacy]
  ),
  collection('t155-dependente', [booster('t155-dependente', failureId)]),
  collection('t155-independente')
)

async function prepare() {
  const root = await mkdtemp(
    join(directory ? resolve(directory) : tmpdir(), 't155-')
  )
  const content = join(root, 'content')
  await cp('test/fixtures/content', content, { recursive: true })
  await mkdir(join(content, 'assets'), { recursive: true })
  await writeFile(
    join(content, 'assets', legacy.id),
    Buffer.from(legacy.base64, 'base64')
  )
  await writeJson(join(content, 'assets.json'), [
    {
      id: legacy.id,
      contentType: legacy.contentType,
      bytes: Buffer.from(legacy.base64, 'base64').length,
      width: 4,
      height: 2,
    },
  ])
  await mkdir(join(content, target))
  await writeJson(join(content, target, 'collection.json'), {
    name: 'T-155 Editor',
  })
  const fixtureCards = [
    editorCard(
      target,
      'published',
      attribute('publicada', 'Árvore publicada', legacy.id)
    ),
    editorCard(
      target,
      'draft',
      attribute('rascunho', 'Montanha rascunho', legacy.id)
    ),
    editorCard(target, 'draft', occupied),
  ]
  await writeJson(
    join(content, target, 'attribute.json'),
    fixtureCards.map(({ status, card }) => {
      const { type, collectionId, ...fields } = card
      return status === 'draft' ? { ...fields, status } : fields
    })
  )
  await cp(join(fixtureFiles, red), join(root, red))
  await cp(join(fixtureFiles, blue), join(root, blue))
  for (const [name, body] of Object.entries({
    mixedCards,
    mixedCollections,
    embeddedKnown,
    oversized,
    ordered,
    failure,
    free,
  })) {
    await writeJson(join(root, name + '.json'), body)
  }
  console.log(json({ root, content, legacy: legacy.id, novel: novel.id }))
}

const send = async (method, path, status, body) => {
  const request =
    body instanceof FormData
      ? { body }
      : body === undefined
        ? {}
        : {
            body: JSON.stringify(body),
            headers: { 'Content-Type': 'application/json' },
          }
  const response = await fetch(api + path, {
    method,
    signal: AbortSignal.timeout(15000),
    ...request,
  })
  const raw = await response.text()
  assert.equal(response.status, status, method + ' ' + path + ' ' + raw)
  return raw ? JSON.parse(raw) : undefined
}
const getAssets = () => send('GET', assetsPath + '?include=linkedCards', 200)
const lookup = async (id) =>
  (await getAssets()).find((asset) => asset.id === id)
const patch = (value) =>
  send('PATCH', assetsPath + '/' + legacy.id, 200, { nickname: value })
const batch = (body, preview = false, status = 200) =>
  send('POST', batchPath + (preview ? '/validate' : ''), status, body)

async function checkPublicImage(asset) {
  const response = await fetch(asset.url, {
    signal: AbortSignal.timeout(15000),
  })
  assert.equal(response.status, 200, asset.url)
  assert.equal(response.headers.get('content-type'), asset.contentType)
  assert.equal(
    hash(Buffer.from(await response.arrayBuffer())),
    asset.id.split('.')[0]
  )
}

function results(actual, expected) {
  assert.deepEqual(
    actual.items.map(({ index, id, status, error }) => [
      index,
      id,
      status,
      ...(error ? [error.code] : []),
    ]),
    expected.map((entry, index) => [index, ...entry])
  )
}

async function snapshot(root) {
  const files = await readdir(root, { recursive: true, withFileTypes: true })
  const entries = await Promise.all(
    files.map(async (file) => {
      const path = join(file.parentPath, file.name)
      return [path, file.isFile() ? hash(await readFile(path)) : null]
    })
  )
  return entries.sort(([left], [right]) => left.localeCompare(right))
}

async function verify(checkpoint, root) {
  assert.ok(root, 'Informe o CONTENT_DIR descartável criado pelo modo prepare.')
  const content = resolve(root)
  const marker = await readJson(join(content, target, 'collection.json'))
  assert.equal(marker.name, 'T-155 Editor')
  const health = await send('GET', '/health', 200)
  assert.equal(health.status, 'ok')
  assert.match(health.contractVersion, /^\d+\.\d+$/)
  console.log('GET /health', json(health).trim())
  const links = [
    { cardId: target + '.publicada', name: 'Árvore publicada' },
    { cardId: target + '.rascunho', name: 'Montanha rascunho' },
  ]
  if (checkpoint === 'before-restart') {
    const image = await lookup(legacy.id)
    assert.equal(image.nickname, null)
    assert.deepEqual(image.linkedCards, links)
    await checkPublicImage(image)
    assert.equal((await patch('  ' + nickname + '  ')).nickname, nickname)
    console.log('Imagem legada, vínculos e gravação do apelido OK.')
    return
  }

  assert.equal((await lookup(legacy.id)).nickname, nickname)
  const upload = new FormData()
  upload.append(
    'file',
    new Blob([Buffer.from(legacy.base64, 'base64')], {
      type: legacy.contentType,
    }),
    red
  )
  const uploaded = await send('POST', assetsPath, 201, upload)
  assert.equal(uploaded.id, legacy.id)
  assert.equal(uploaded.nickname, nickname)
  await patch(null)
  assert.deepEqual((await lookup(legacy.id)).linkedCards, links)
  assert.equal((await lookup(legacy.id)).nickname, null)
  await patch(nickname)
  console.log('Persistência após reinício, reenvio e limpeza do apelido OK.')

  const baseline = await snapshot(content)
  const collision = 'CONTENT_ID_TAKEN'
  const invalid = 'CONTENT_INVALID'
  results(await batch(mixedCards, true), [
    [target + '.ocupada', 'rejected', collision],
    [target + '.livre', 'accepted'],
    [target + '.invalida', 'rejected', invalid],
  ])
  results(await batch(mixedCollections, true), [
    [fixture, 'rejected', collision],
    ['t155-nova', 'accepted'],
    ['t155-invalida', 'rejected', invalid],
  ])
  results(await batch(failure, true), [
    ['t155-preservada', 'accepted'],
    [failureId, 'accepted'],
    ['t155-dependente', 'accepted'],
    ['t155-independente', 'accepted'],
  ])
  for (const preview of [true, false]) {
    const response = await batch(oversized, preview, 400)
    assert.equal(response.error.code, invalid)
    assert.ok(response.error.details.fields.length)
  }
  assert.deepEqual(await snapshot(content), baseline)
  assert.equal(await lookup(novel.id), undefined)
  await send('POST', '/lab/content/collections/' + target + '/cards', 201, free)
  results(await batch(mixedCards), [
    [target + '.ocupada', 'rejected', collision],
    [target + '.livre', 'rejected', collision],
    [target + '.invalida', 'rejected', invalid],
  ])
  console.log(
    'Prévias sem escrita, revalidação por colisão e limite de 501 posições OK.'
  )

  const obstruction = join(content, failureId)
  await mkdir(obstruction)
  const markerFile = join(obstruction, 'obstruction.txt')
  try {
    await writeFile(markerFile, 'T-155', { flag: 'wx' })
    const response = await batch(failure)
    results(response, [
      ['t155-preservada', 'imported'],
      [failureId, 'rejected', 'CONTENT_WRITE_FAILED'],
      ['t155-dependente', 'rejected', invalid],
      ['t155-independente', 'imported'],
    ])
    assert.deepEqual(response.items[1].error.fields, [])
    assert.equal(
      response.items[2].error.fields[0].path,
      'collections.2.cards.0.card.boosterCollectionId'
    )
    assert.equal(await lookup(novel.id), undefined)
    await assert.rejects(readFile(join(content, 'assets', novel.id)), {
      code: 'ENOENT',
    })
    assert.ok(await lookup(legacy.id))
    for (const id of ['t155-preservada', 't155-independente']) {
      await readJson(join(content, id, 'collection.json'))
    }
  } finally {
    await unlink(markerFile)
    await rmdir(obstruction)
  }
  console.log(
    'Falha recuperável no destino da coleção, reversão e continuação OK.'
  )

  const actual = await batch(mixedCollections)
  results(actual, [
    [fixture, 'rejected', collision],
    ['t155-nova', 'imported'],
    ['t155-invalida', 'rejected', invalid],
  ])
  assert.equal(actual.items[2].error.fields[0].path, 'collections.2.cards.0')
  const newImage = await lookup(novel.id)
  assert.equal(newImage.nickname, null)
  assert.equal(
    hash(await readFile(join(content, 'assets', novel.id))),
    novel.id.split('.')[0]
  )
  await checkPublicImage(newImage)

  results(await batch(embeddedKnown), [['t155-conhecida', 'imported']])
  const known = await lookup(legacy.id)
  assert.equal(known.nickname, nickname)
  assert.deepEqual(known.linkedCards, [
    { cardId: 't155-conhecida.arte', name: 'Arte importada' },
    ...links,
  ])
  results(await batch(ordered, true), [
    ['t155-antes', 'rejected', invalid],
    ['t155-depois', 'accepted'],
    ['t155-usa-anterior', 'accepted'],
  ])
  results(await batch(ordered), [
    ['t155-antes', 'rejected', invalid],
    ['t155-depois', 'imported'],
    ['t155-usa-anterior', 'imported'],
  ])
  console.log(
    'Importação v2 parcial, v1 ordenada, imagem nova e deduplicação com vínculos OK.'
  )
}

if (mode === 'prepare') await prepare()
else if (mode === 'before-restart' || mode === 'after-restart')
  await verify(mode, directory)
else
  throw new Error(
    'Use prepare [pasta-pai], before-restart <CONTENT_DIR> ou after-restart <CONTENT_DIR>.'
  )
