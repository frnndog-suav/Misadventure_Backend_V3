/* global require, process, __dirname, console */
/* eslint-disable @typescript-eslint/no-require-imports */
const { cp, mkdtemp, readFile, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

async function prepareContent() {
  const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-23-'))
  const fixture = join(root, 'fixture')
  await cp(join(__dirname, 'fixtures', 'content', 'fixture'), fixture, {
    recursive: true,
  })
  const file = (type) => join(fixture, type + '.json')
  const read = async (type) => JSON.parse(await readFile(file(type), 'utf8'))
  const write = (type, cards) =>
    writeFile(file(type), JSON.stringify(cards, null, 2) + '\n')

  const [dimension] = await read('dimension')
  const items = await read('item')
  const zones = await read('zone')
  const material = items.find(({ id }) => id === 'fixture.ember-shard')
  const fragments = ['a', 'b'].map((letter) => ({
    ...material,
    id: 'fixture.trade-' + letter,
    name: 'Fragmento de negociação ' + letter.toUpperCase(),
    completionItem: true,
  }))
  items.push(...fragments)
  const mine = zones.find(({ id }) => id === 'fixture.old-mine')
  mine.effects.push({
    text: 'Negociação proibida nesta zona.',
    trigger: null,
    cost: [],
    activation: [{ kind: 'forbidTrade' }],
    duration: { kind: 'whileInThisZone' },
    polarity: 'negative',
  })
  dimension.effects = []
  dimension.eventDecks = []
  dimension.completion = {
    zoneTitle: mine.title,
    requirement: fragments.map(({ id }) => ({ cardId: id, count: 1 })),
    grandPrize: { cards: [], gold: 0 },
    finalBoss: null,
  }
  await Promise.all([
    write('dimension', [dimension]),
    write('item', items),
    write('zone', zones),
  ])
  console.log(root)
}

prepareContent().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
