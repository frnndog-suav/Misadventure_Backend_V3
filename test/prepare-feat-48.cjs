// T-243 — preparador dos cenários da FEAT-48 (padrão de `prepare-feat-47.cjs`).
//   node test/prepare-feat-48.cjs content [rascunho]  copia as fixtures para uma pasta temporária, com a
//     conclusão da "Dimensão de Teste" e a `fixture-next` publicada (`rascunho`: não publicada), e a imprime
//   node test/prepare-feat-48.cjs campaigns           cria pela API as campanhas `solo`, `concluir` e `ajudantes`
// Precisa de LAB_ENABLED=true no backend. API: `API_URL` (padrão http://localhost:3333).
/* global require, module, process, __dirname, console, fetch, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')
const { cp, mkdir, mkdtemp, readFile, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { config } = require('dotenv')
const { Client } = require('pg')

const SHARD_ID = 'fixture.shard'

/**
 * Conteúdo dos cenários da FEAT-48 sobre a cópia da fixture: a "Dimensão de
 * Teste" ganha conclusão (um Fragmento no Porto Cinzento) e a `fixture-next`,
 * a "Segunda Dimensão" e um rascunho em outra coleção.
 */
async function prepareFeat48Content(root, successorStatus = 'published') {
  const read = async (name) =>
    JSON.parse(await readFile(join(root, 'fixture', `${name}.json`), 'utf8'))
  const write = (directory, name, value) =>
    writeFile(join(root, directory, `${name}.json`), JSON.stringify(value))

  const items = await read('item')
  const potion = items.find(({ id }) => id === 'fixture.healing-potion')
  await write('fixture', 'item', [
    ...items,
    {
      ...potion,
      id: SHARD_ID,
      name: 'Fragmento',
      effects: [],
      stockPrice: null,
      completionItem: true,
    },
  ])
  const zones = await read('zone')
  const harbor = zones.find(({ id }) => id === 'fixture.gray-harbor')
  const [dimension] = await read('dimension')
  await write('fixture', 'dimension', [
    {
      ...dimension,
      completion: {
        zoneTitle: harbor?.title,
        requirement: [{ cardId: SHARD_ID, count: 1 }],
        grandPrize: { cards: [], gold: 10 },
        finalBoss: null,
      },
    },
  ])

  const successor = async (
    collectionId,
    collectionName,
    name,
    releaseOrder,
    status
  ) => {
    await mkdir(join(root, collectionId))
    await write(collectionId, 'collection', { name: collectionName })
    await write(collectionId, 'zone', [
      {
        id: `${collectionId}.city`,
        title: `Porto de ${name}`,
        location: 'Costa Nova',
        zoneType: 'urban',
        connectionArrows: 4,
        arrowLayout: null,
        zoneActions: ['startEvent', 'useVault', 'saveRespawnPoint'],
        effects: [],
      },
    ])
    await write(collectionId, 'dimension', [
      {
        id: `${collectionId}.next-dimension`,
        name,
        flavorText: null,
        releaseOrder,
        arrivalZoneTitle: `Porto de ${name}`,
        effects: [],
        status,
        rewardDecks: [],
      },
    ])
  }
  await successor(
    'fixture-next',
    'Coleção Sucessora',
    'Segunda Dimensão',
    2,
    successorStatus
  )
  await successor(
    'fixture-draft',
    'Coleção Rascunho',
    'Terceira Dimensão',
    3,
    'draft'
  )
}

/** `ready`: vez do humano e um Fragmento no inventário, só falta concluir. */
const campaigns = [
  { key: 'solo', helpers: 0, ready: false },
  { key: 'concluir', helpers: 0, ready: true },
  { key: 'ajudantes', helpers: 2, ready: true },
]

async function prepareCampaigns() {
  config({ path: '.env.test', quiet: true })
  config({ path: '.env', quiet: true })
  assert(process.env.DATABASE_URL, 'Defina DATABASE_URL com o banco da API.')
  const base = process.env.API_URL ?? 'http://localhost:3333'
  async function api(path, body) {
    const response = await fetch(
      new URL(path, base),
      body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    )
    const text = await response.text()
    assert(response.ok, `${path}: ${response.status} ${text.slice(0, 500)}`)
    return JSON.parse(text)
  }
  await api(`/catalog/cards/${SHARD_ID}`)

  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    for (const { key, helpers, ready } of campaigns) {
      const { id } = await api('/parties', {
        name: `T-243 — ${key}`,
        characterName: 'Lia',
        playerClass: 'warrior',
        aiHelperCount: helpers,
      })
      const {
        rows: [row],
      } = await db.query('select state from parties where id = $1', [id])
      assert(row, 'A API e o preparador precisam usar o mesmo banco.')
      // A vez é do humano antes da sessão: abrir a sessão já avançaria a IA.
      const human = row.state.members.find(({ kind }) => kind === 'human')
      row.state.turnOrder = [
        human.id,
        ...row.state.turnOrder.filter((memberId) => memberId !== human.id),
      ]
      row.state.turn.memberId = human.id
      await db.query('update parties set state = $1 where id = $2', [
        row.state,
        id,
      ])
      let party = await api(`/parties/${id}/session`, {})
      if (ready) {
        await api(`/lab/parties/${id}/members/${human.id}/grants`, {
          type: 'card',
          cardId: SHARD_ID,
          quantity: 1,
        })
        party = await api(`/parties/${id}`)
        const { player } = party.members.find(({ id }) => id === human.id)
        assert(
          player.availableActions.includes('completeDimension'),
          `${id}: completeDimension deveria estar disponível.`
        )
      }
      console.log(JSON.stringify({ key, id }))
    }
  } finally {
    await db.end()
  }
}

async function main([command, profile]) {
  if (command === 'content') {
    assert(!profile || profile === 'rascunho', 'Use content [rascunho].')
    const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-48-'))
    await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
    await prepareFeat48Content(root, profile ? 'draft' : 'published')
    console.log(root.replaceAll('\\', '/'))
  } else if (command === 'campaigns') await prepareCampaigns()
  else throw new Error('Use content [rascunho] ou campaigns.')
}

module.exports = { prepareFeat48Content, SHARD_ID }

if (require.main === module)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
