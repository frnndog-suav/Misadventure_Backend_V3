import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Global, Module, type INestApplication } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AssetStorage } from '@/core/ports/asset-storage'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { ContentModule } from '@/infra/content/content.module'
import { EnvService } from '@/infra/env/env.service'
import { ContentEditorModule } from '@/infra/http/content-editor.module'
import { AllExceptionsFilter } from '@/infra/http/errors/all-exceptions-filter'
import { AssetUrls } from '@/infra/assets/asset-urls'
import { useImportBodyLimit } from '@/infra/http/import-body-limit'
import { FORCA_INPUT } from '../../../../../test/content-app'
import {
  makeSeededPng,
  pngAssetId,
} from '../../../../../test/factories/make-asset-file'
import type {
  TExecutableAbility,
  TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  makeCombatEventCard,
  makeEnemy,
  makeEquipmentCard,
  makeZoneCard,
  toCardInput,
} from '../../../../../test/factories/make-card'
import randomEvents from '../../../../../test/fixtures/content/fixture/randomEvent.json'
import { PlayerUploadsRepository } from '@/domain/catalog/application/repositories/player-uploads-repository'
import { InMemoryPlayerUploadsRepository } from '../../../../../test/repositories/in-memory-player-uploads-repository'
import { InMemoryPartiesRepository } from '../../../../../test/repositories/in-memory-parties-repository'

import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { FixedThumbnailGenerator } from '../../../../../test/fakes/fixed-thumbnail-generator'

const path = '/lab/content/import/batch'
const routes = [path, path + '/validate']
const cards = (collectionId: string, ...cards: unknown[]) => ({
  formatVersion: 1,
  mode: 'cards',
  collectionId,
  cards,
})
const collections = (...collections: unknown[]) => ({
  formatVersion: 1,
  mode: 'collections',
  collections,
})
const file = (id: string, cards: unknown[] = []) => ({
  formatVersion: 1,
  collection: { id, name: id, description: '' },
  cards,
})
const { slug, ...attributeInput } = FORCA_INPUT
const attribute = (collectionId: string, artAssetId: string) => ({
  status: 'published',
  card: {
    ...attributeInput,
    id: collectionId + '.' + slug,
    collectionId,
    artAssetId,
  },
})
const booster = (id: string, target: string) => ({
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
    boosterCollectionId: target,
  },
})

/** REQ-240: a zona como era gravada antes do campo. */
function withoutArrowSides(card: object): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...card }
  delete copy.arrowSides
  return copy
}

@Global()
@Module({
  providers: [
    { provide: EnvService, useValue: {} },
    { provide: PartiesRepository, useClass: InMemoryPartiesRepository },
    {
      provide: PlayerUploadsRepository,
      useClass: InMemoryPlayerUploadsRepository,
    },
  ],
  exports: [EnvService, PartiesRepository, PlayerUploadsRepository],
})
class Dependencies {}

async function createApp(imports: (typeof ContentModule)[], root: string) {
  const ref = await Test.createTestingModule({
    imports: [Dependencies, ...imports],
    providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
  })
    .overrideProvider(ThumbnailGenerator)
    .useValue(new FixedThumbnailGenerator())
    .overrideProvider(EnvService)
    .useValue({
      get: (key: string) =>
        key === 'CONTENT_DIR' ? root : 'http://localhost/assets',
      assetUrls: () => new AssetUrls('http://localhost/assets', root),
    })
    .compile()
  const app = ref.createNestApplication<NestExpressApplication>()
  useImportBodyLimit(app, imports.includes(ContentEditorModule))
  await app.init()
  return app
}

describe('Importação de lotes pela API', () => {
  let root: string
  let app: INestApplication
  const post = (url = path) => request(app.getHttpServer()).post(url)
  const send = (body: object, preview = false) =>
    post(preview ? path + '/validate' : path)
      .send(body)
      .expect(200)

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'batch-e2e-'))
    await cp('test/fixtures/content', root, { recursive: true })
    app = await createApp([ContentModule, ContentEditorModule], root)
  })

  afterAll(async () => {
    await app?.close()
    if (root) await rm(root, { recursive: true, force: true })
  })

  it('T-192 / REQ-43, REQ-48, REQ-217 e REQ-218: expõe o caminho da duração recusada', async () => {
    const combat = makeCombatEventCard({
      id: 'fixture.t192',
      goodOutcome: { text: 'Vitória.', steps: [] },
      badOutcome: {
        text: 'Derrota.',
        steps: [
          {
            type: 'effect',
            effect: {
              text: 'Aumente seu ataque.',
              activation: [
                {
                  kind: 'modifierFlat',
                  changes: [{ modifier: 'attack', amount: 1 }],
                },
              ],
              duration: { kind: 'untilEventEnd' },
              mark: 'buff',
            },
          },
        ],
      },
    })
    const field = 'badOutcome.steps.0.effect.duration'
    const invalid = {
      code: 'CONTENT_INVALID',
      details: { fields: [{ path: field, message: expect.any(String) }] },
    }
    const body = toCardInput(combat)
    const cardUrl = '/lab/content/cards/' + combat.id
    const store = app.get(ContentStore)
    const created = await post('/lab/content/collections/fixture/cards')
      .send(body)
      .expect(400)
    expect(created.body.error).toMatchObject(invalid)
    expect(await store.findEditorCard(combat.id)).toBeNull()

    // Simula um rascunho salvo antes da restrição.
    await store.saveCard(combat, 'draft')
    const published = await post(cardUrl + '/publish').expect(400)
    expect(published.body.error).toMatchObject(invalid)
    const edited = await request(app.getHttpServer())
      .put(cardUrl)
      .send(body)
      .expect(400)
    expect(edited.body.error).toMatchObject(invalid)
    expect(await store.findEditorCard(combat.id)).toMatchObject({
      status: 'draft',
      card: combat,
    })

    const importedCard = {
      ...combat,
      id: 't192-import.t192',
      collectionId: 't192-import',
    }
    const exported = file('t192-import', [
      { status: 'published', card: importedCard },
    ])
    const imported = await post('/lab/content/import')
      .send(exported)
      .expect(400)
    expect(imported.body.error).toMatchObject({
      code: 'CONTENT_INVALID',
      details: { fields: [{ path: 'cards.0.card.' + field }] },
    })

    for (const preview of [true, false]) {
      const cardBatch = await send(
        cards('fixture', { ...body, slug: 't192-batch' }),
        preview
      )
      const collectionBatch = await send(collections(exported), preview)
      expect(cardBatch.body.items).toMatchObject([
        {
          status: 'rejected',
          error: {
            code: 'CONTENT_INVALID',
            fields: [{ path: 'cards.0.' + field }],
          },
        },
      ])
      expect(collectionBatch.body.items).toMatchObject([
        {
          status: 'rejected',
          error: {
            code: 'CONTENT_INVALID',
            fields: [{ path: 'collections.0.cards.0.card.' + field }],
          },
        },
      ])
    }
    expect(await store.findEditorCard('fixture.t192-batch')).toBeNull()
    expect(await store.findCollection('t192-import')).toBeNull()
  })

  describe('T-172 / REQ-239 e REQ-240: lados das setas', () => {
    const zone = (override: Partial<TZoneCard> = {}) =>
      makeZoneCard({
        id: 'fixture.t172',
        title: 'Encruzilhada T-172',
        ...override,
      })
    const invalid = (path: string, message: string) => ({
      code: 'CONTENT_INVALID',
      details: { fields: expect.arrayContaining([{ path, message }]) },
    })
    const cases: [string, Partial<TZoneCard>, string, string][] = [
      [
        'tamanho',
        {
          connectionArrows: 3,
          arrowLayout: null,
          arrowSides: ['east', 'west'],
        },
        'arrowSides',
        'Marque um lado para cada seta.',
      ],
      [
        'ordem',
        { arrowSides: ['west', 'east'] },
        'arrowSides',
        'Use norte, leste, sul e oeste, sem repetir e nessa ordem.',
      ],
      [
        'Urbana',
        {
          zoneType: 'urban',
          connectionArrows: 2,
          arrowSides: ['north', 'south'],
          zoneActions: ['startEvent', 'useVault', 'saveRespawnPoint'],
        },
        'arrowSides',
        'Zona Urbana tem setas nos quatro lados.',
      ],
      [
        'forma',
        { arrowSides: ['east', 'south'], arrowLayout: 'straight' },
        'arrowSides',
        'A forma das setas não combina com os lados marcados.',
      ],
    ]

    it('REQ-239: cria com os lados e a leitura devolve os mesmos (201)', async () => {
      const card = zone({
        id: 'fixture.t172-ok',
        title: 'Encruzilhada válida',
        arrowSides: ['east', 'west'],
        arrowLayout: 'straight',
      })
      const created = await post('/lab/content/collections/fixture/cards')
        .send(toCardInput(card))
        .expect(201)
      expect(created.body.card.arrowSides).toEqual(['east', 'west'])
      const read = await request(app.getHttpServer())
        .get('/lab/content/cards/' + card.id)
        .expect(200)
      expect(read.body.card).toMatchObject({
        arrowSides: ['east', 'west'],
        arrowLayout: 'straight',
      })
    })

    it('REQ-239: criar sem arrowSides → 400 em arrowSides', async () => {
      const body = withoutArrowSides(
        toCardInput(zone({ id: 'fixture.t172-sem' }))
      )
      const created = await post('/lab/content/collections/fixture/cards')
        .send(body)
        .expect(400)
      expect(created.body.error).toMatchObject({
        code: 'CONTENT_INVALID',
        details: { fields: [{ path: 'arrowSides' }] },
      })
    })

    it.each(cases)(
      'REQ-239: %s recusado na criação, publicação, edição, importação e lote',
      async (_name, override, field, message) => {
        const card = zone(override)
        const body = toCardInput(card)
        const cardUrl = '/lab/content/cards/' + card.id
        const store = app.get(ContentStore)

        const created = await post('/lab/content/collections/fixture/cards')
          .send(body)
          .expect(400)
        expect(created.body.error).toMatchObject(invalid(field, message))
        expect(await store.findEditorCard(card.id)).toBeNull()

        // Simula um rascunho salvo antes da regra.
        await store.saveCard(card, 'draft')
        const published = await post(cardUrl + '/publish').expect(400)
        expect(published.body.error).toMatchObject(invalid(field, message))
        const edited = await request(app.getHttpServer())
          .put(cardUrl)
          .send(body)
          .expect(400)
        expect(edited.body.error).toMatchObject(invalid(field, message))
        await store.deleteCard(card.id)

        const exported = file('t172-import', [
          {
            status: 'published',
            card: {
              ...card,
              id: 't172-import.t172',
              collectionId: 't172-import',
            },
          },
        ])
        const imported = await post('/lab/content/import')
          .send(exported)
          .expect(400)
        expect(imported.body.error).toMatchObject(
          invalid('cards.0.card.' + field, message)
        )

        for (const preview of [true, false]) {
          const cardBatch = await send(
            cards('fixture', { ...body, slug: 't172-batch' }),
            preview
          )
          const collectionBatch = await send(collections(exported), preview)
          expect(cardBatch.body.items).toMatchObject([
            {
              status: 'rejected',
              error: {
                code: 'CONTENT_INVALID',
                fields: expect.arrayContaining([
                  { path: 'cards.0.' + field, message },
                ]),
              },
            },
          ])
          expect(collectionBatch.body.items).toMatchObject([
            {
              status: 'rejected',
              error: {
                code: 'CONTENT_INVALID',
                fields: expect.arrayContaining([
                  { path: 'collections.0.cards.0.card.' + field, message },
                ]),
              },
            },
          ])
        }
        expect(await store.findEditorCard('fixture.t172-batch')).toBeNull()
        expect(await store.findCollection('t172-import')).toBeNull()
      }
    )

    it('REQ-240: importar arquivo antigo (2 setas corner, sem arrowSides) aceita e exporta com ["north","east"]', async () => {
      const legacy = withoutArrowSides(
        zone({
          id: 't172-legacy.bend',
          collectionId: 't172-legacy',
          arrowLayout: 'corner',
        })
      )
      const exported = file('t172-legacy', [
        { status: 'published', card: legacy },
      ])

      const preview = await send(collections(exported), true)
      expect(preview.body.items).toMatchObject([{ status: 'accepted' }])

      await post('/lab/content/import').send(exported).expect(201)
      const read = await request(app.getHttpServer())
        .get('/lab/content/cards/t172-legacy.bend')
        .expect(200)
      expect(read.body.card).toMatchObject({
        connectionArrows: 2,
        arrowLayout: 'corner',
        arrowSides: ['north', 'east'],
      })
      const out = await request(app.getHttpServer())
        .get('/lab/content/collections/t172-legacy/export')
        .expect(200)
      expect(out.body.cards[0].card.arrowSides).toEqual(['north', 'east'])
    })
  })

  it('T-162 / REQ-226: recusa whileSourceActive em habilidade na criação, edição, publicação, importação e lote', async () => {
    const ability = (override: Record<string, unknown> = {}) => ({
      id: 'stance',
      name: 'Postura',
      text: '+2 de Ataque.',
      form: 'targeted',
      element: null,
      cost: [],
      power: null,
      effects: [
        {
          text: '+2 de Ataque.',
          trigger: null,
          cost: [],
          activation: [
            {
              kind: 'modifierFlat',
              changes: [{ modifier: 'attack', amount: 2 }],
            },
          ],
          duration: { kind: 'whileSourceActive' },
          mark: 'buff',
        },
      ],
      cooldown: 0,
      timing: 'both',
      classRestriction: [],
      usesPerTurn: 1,
      target: 'self',
      duration: null,
      channel: null,
      ...override,
    })
    const weapon = makeEquipmentCard({
      id: 'fixture.t162',
      abilities: [ability() as unknown as TExecutableAbility],
    })
    const field = 'abilities.0.effects.0.duration'
    const invalidAt = (path: string) => ({
      code: 'CONTENT_INVALID',
      message: 'Conteúdo inválido.',
      details: {
        fields: expect.arrayContaining([
          { path, message: 'Variação de efeito desconhecida.' },
        ]),
      },
    })
    const body = toCardInput(weapon)
    const cardUrl = '/lab/content/cards/' + weapon.id
    const collectionCards = '/lab/content/collections/fixture/cards'
    const store = app.get(ContentStore)

    const created = await post(collectionCards).send(body).expect(400)
    expect(created.body.error).toMatchObject(invalidAt(field))
    expect(await store.findEditorCard(weapon.id)).toBeNull()

    // Habilidade Contínua: o caminho é o da duração da habilidade.
    const continuous = await post(collectionCards)
      .send({
        ...body,
        abilities: [
          ability({
            form: 'continuous',
            duration: { kind: 'whileSourceActive' },
            effects: [
              { ...ability().effects[0], duration: { kind: 'infinite' } },
            ],
          }),
        ],
      })
      .expect(400)
    expect(continuous.body.error).toMatchObject(
      invalidAt('abilities.0.duration')
    )

    // Inimigo: caminho dentro de enemies.N.abilities.N.
    const enemyCombat = makeCombatEventCard({
      id: 'fixture.t162-enemy',
      enemies: [
        makeEnemy({ abilities: [ability() as unknown as TExecutableAbility] }),
      ],
    })
    const enemy = await post(collectionCards)
      .send(toCardInput(enemyCombat))
      .expect(400)
    expect(enemy.body.error).toMatchObject(
      invalidAt('enemies.0.abilities.0.effects.0.duration')
    )

    // Rascunho salvo antes da restrição: editar e publicar recusam.
    await store.saveCard(weapon, 'draft')
    const published = await post(cardUrl + '/publish').expect(400)
    expect(published.body.error).toMatchObject(invalidAt(field))
    const edited = await request(app.getHttpServer())
      .put(cardUrl)
      .send(body)
      .expect(400)
    expect(edited.body.error).toMatchObject(invalidAt(field))
    expect(await store.findEditorCard(weapon.id)).toMatchObject({
      status: 'draft',
      card: weapon,
    })

    const importedCard = {
      ...weapon,
      id: 't162-import.t162',
      collectionId: 't162-import',
    }
    const exported = file('t162-import', [
      { status: 'published', card: importedCard },
    ])
    const imported = await post('/lab/content/import')
      .send(exported)
      .expect(400)
    expect(imported.body.error).toMatchObject(
      invalidAt('cards.0.card.' + field)
    )

    // Passivo da carta com whileSourceActive continua aceito.
    await post(collectionCards)
      .send({
        ...body,
        slug: 't162-passive',
        abilities: [],
        effects: [{ ...ability().effects[0], text: '+2 de Ataque em uso.' }],
      })
      .expect(201)

    for (const preview of [true, false]) {
      const valid = { ...FORCA_INPUT, slug: 't162-valid-' + preview }
      const cardBatch = await send(
        cards('fixture', { ...body, slug: 't162-batch' }, valid),
        preview
      )
      expect(cardBatch.body.items).toMatchObject([
        {
          status: 'rejected',
          error: {
            code: 'CONTENT_INVALID',
            fields: expect.arrayContaining([
              expect.objectContaining({ path: 'cards.0.' + field }),
            ]),
          },
        },
        { status: preview ? 'accepted' : 'imported' },
      ])
    }
    expect(await store.findEditorCard('fixture.t162-batch')).toBeNull()
    expect(
      await store.findEditorCard('fixture.t162-valid-false')
    ).toMatchObject({ status: 'draft' })
    expect(await store.findCollection('t162-import')).toBeNull()
  })

  it('T-163 / REQ-227: restringe a duração da Contínua na criação, edição, publicação, importação e lote', async () => {
    const ability = (override: Record<string, unknown> = {}) => ({
      id: 'stance',
      name: 'Postura',
      text: '+2 de Ataque.',
      form: 'continuous',
      element: null,
      cost: [],
      power: null,
      effects: [
        {
          text: '+2 de Ataque.',
          trigger: null,
          cost: [],
          activation: [
            {
              kind: 'modifierFlat',
              changes: [{ modifier: 'attack', amount: 2 }],
            },
          ],
          duration: { kind: 'infinite' },
          mark: 'buff',
        },
      ],
      cooldown: 0,
      timing: 'both',
      classRestriction: [],
      usesPerTurn: 1,
      target: 'self',
      duration: { kind: 'immediate' },
      channel: null,
      ...override,
    })
    const asAbility = (override: Record<string, unknown> = {}) =>
      ability(override) as unknown as TExecutableAbility
    const weapon = makeEquipmentCard({
      id: 'fixture.t163',
      abilities: [asAbility()],
    })
    const field = 'abilities.0.duration'
    const invalidAt = (path: string, message: string) => ({
      code: 'CONTENT_INVALID',
      message: 'Conteúdo inválido.',
      details: { fields: expect.arrayContaining([{ path, message }]) },
    })
    const unknown = 'Variação de efeito desconhecida.'
    const incompatible = 'O campo é incompatível com a habilidade.'
    const body = toCardInput(weapon)
    const cardUrl = '/lab/content/cards/' + weapon.id
    const collectionCards = '/lab/content/collections/fixture/cards'
    const store = app.get(ContentStore)

    for (const duration of [
      { kind: 'immediate' },
      { kind: 'untilEndOfRound' },
    ]) {
      const created = await post(collectionCards)
        .send({ ...body, abilities: [ability({ duration })] })
        .expect(400)
      expect(created.body.error).toMatchObject(invalidAt(field, unknown))
    }
    expect(await store.findEditorCard(weapon.id)).toBeNull()

    const nullDuration = await post(collectionCards)
      .send({ ...body, abilities: [ability({ duration: null })] })
      .expect(400)
    expect(nullDuration.body.error).toMatchObject(
      invalidAt(field, incompatible)
    )

    const targeted = await post(collectionCards)
      .send({
        ...body,
        abilities: [
          ability({
            form: 'targeted',
            duration: { kind: 'forCombatCycles', cycles: 2 },
          }),
        ],
      })
      .expect(400)
    expect(targeted.body.error).toMatchObject(invalidAt(field, incompatible))

    const enemy = await post(collectionCards)
      .send(
        toCardInput(
          makeCombatEventCard({
            id: 'fixture.t163-enemy',
            enemies: [makeEnemy({ abilities: [asAbility()] })],
          })
        )
      )
      .expect(400)
    expect(enemy.body.error).toMatchObject(
      invalidAt('enemies.0.abilities.0.duration', unknown)
    )

    // Durações aceitas.
    for (const [slug, duration] of [
      ['t163-turns', { kind: 'forOwnCombatTurns', turns: 2 }],
      ['t163-cycles', { kind: 'forCombatCycles', cycles: 2 }],
    ] as const) {
      await post(collectionCards)
        .send({ ...body, slug, abilities: [ability({ duration })] })
        .expect(201)
    }

    // Rascunho salvo antes da restrição: editar e publicar recusam.
    await store.saveCard(weapon, 'draft')
    const published = await post(cardUrl + '/publish').expect(400)
    expect(published.body.error).toMatchObject(invalidAt(field, unknown))
    const edited = await request(app.getHttpServer())
      .put(cardUrl)
      .send(body)
      .expect(400)
    expect(edited.body.error).toMatchObject(invalidAt(field, unknown))
    expect(await store.findEditorCard(weapon.id)).toMatchObject({
      status: 'draft',
      card: weapon,
    })

    const exported = file('t163-import', [
      {
        status: 'published',
        card: {
          ...weapon,
          id: 't163-import.t163',
          collectionId: 't163-import',
        },
      },
    ])
    const imported = await post('/lab/content/import')
      .send(exported)
      .expect(400)
    expect(imported.body.error).toMatchObject(
      invalidAt('cards.0.card.' + field, unknown)
    )

    for (const preview of [true, false]) {
      const valid = { ...FORCA_INPUT, slug: 't163-valid-' + preview }
      const cardBatch = await send(
        cards('fixture', { ...body, slug: 't163-batch' }, valid),
        preview
      )
      expect(cardBatch.body.items).toMatchObject([
        {
          status: 'rejected',
          error: {
            code: 'CONTENT_INVALID',
            fields: expect.arrayContaining([
              expect.objectContaining({ path: 'cards.0.' + field }),
            ]),
          },
        },
        { status: preview ? 'accepted' : 'imported' },
      ])
    }
    expect(await store.findEditorCard('fixture.t163-batch')).toBeNull()
    expect(await store.findCollection('t163-import')).toBeNull()
  })

  it.each(routes)(
    'REQ-216: rejeita 501 posições, JSON inválido, alvo inválido e alvo inexistente em %s',
    async (url) => {
      for (const body of [
        collections(file('fixture', Array(500).fill(null)), { cards: [null] }),
        cards('??', FORCA_INPUT),
        cards('fixture'),
        { ...collections(file('limite')), formatVersion: 2 },
      ]) {
        const { body: response } = await post(url).send(body).expect(400)
        expect(response.error.code).toBe('CONTENT_INVALID')
        expect(response.error.details.fields[0]).toEqual({
          path: expect.any(String),
          message: expect.any(String),
        })
      }
      const malformed = await post(url).type('json').send('{').expect(400)
      expect(malformed.body.error.details.fields).toHaveLength(1)
      const missing = await post(url)
        .send(cards('ausente', FORCA_INPUT))
        .expect(404)
      expect(missing.body.error.code).toBe('COLLECTION_NOT_FOUND')
    }
  )

  it('T-199 / REQ-250: valida o Amplificar na criação, edição, publicação, importação e lote', async () => {
    const amplify = (override: Record<string, unknown> = {}) => ({
      unitCost: [
        {
          kind: 'discardFromHand',
          requirements: [{ attribute: 'strength', count: 1 }],
          excludeAttributes: [],
          constraint: 'none',
          random: false,
        },
      ],
      maxUnits: 3,
      powerPerUnit: 4,
      effectsPerUnit: [],
      text: 'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
      ...override,
    })
    const ability = (amplifyValue: unknown) =>
      ({
        id: 'cleave',
        name: 'Golpe Rúnico',
        text: 'Golpeia um oponente com Poder 5.',
        form: 'targeted',
        element: null,
        cost: [{ kind: 'spendVigor', amount: 2 }],
        power: 5,
        effects: [],
        cooldown: 0,
        timing: 'combat',
        classRestriction: [],
        usesPerTurn: 1,
        target: 'opponent',
        duration: null,
        channel: null,
        amplify: amplifyValue,
      }) as unknown as TExecutableAbility
    const weapon = makeEquipmentCard({
      id: 'fixture.t199',
      abilities: [ability(amplify())],
    })
    const body = toCardInput(weapon)
    const invalidAt = (path: string, message: string) => ({
      code: 'CONTENT_INVALID',
      message: 'Conteúdo inválido.',
      details: { fields: expect.arrayContaining([{ path, message }]) },
    })
    const tooMany = 'Valor fora da faixa permitida.'
    const store = app.get(ContentStore)
    const collectionCards = '/lab/content/collections/fixture/cards'
    const cardUrl = '/lab/content/cards/' + weapon.id

    // Avulso válido: devolve o campo; sem o campo, devolve null.
    const created = await post(collectionCards).send(body).expect(201)
    expect(created.body.card.abilities[0].amplify).toEqual(amplify())
    const legacyAbility: Record<string, unknown> = { ...ability(null) }
    delete legacyAbility.amplify
    const legacy = await post(collectionCards)
      .send({ ...body, slug: 't199-legacy', abilities: [legacyAbility] })
      .expect(201)
    expect(legacy.body.card.abilities[0].amplify).toBeNull()

    // Recusas pelo caminho do contrato.
    const refused = await post(collectionCards)
      .send({
        ...body,
        slug: 't199-six',
        abilities: [ability(amplify({ maxUnits: 6 }))],
      })
      .expect(400)
    expect(refused.body.error).toMatchObject(
      invalidAt('abilities.0.amplify.maxUnits', tooMany)
    )
    const enemyCombat = makeCombatEventCard({
      id: 'fixture.t199-enemy',
      enemies: [makeEnemy({ abilities: [ability(amplify())] })],
    })
    const enemy = await post(collectionCards)
      .send(toCardInput(enemyCombat))
      .expect(400)
    expect(enemy.body.error).toMatchObject(
      invalidAt(
        'enemies.0.abilities.0.amplify',
        'Só habilidades de equipamento e de montaria que não sejam Passivas podem ter Amplificar.'
      )
    )

    // Edição e publicação de um rascunho inválido.
    const invalid = {
      ...weapon,
      abilities: [ability(amplify({ maxUnits: 6 }))],
    }
    await store.saveCard(invalid, 'draft')
    const published = await post(cardUrl + '/publish').expect(400)
    expect(published.body.error).toMatchObject(
      invalidAt('abilities.0.amplify.maxUnits', tooMany)
    )
    const edited = await request(app.getHttpServer())
      .put(cardUrl)
      .send({
        ...body,
        abilities: [ability(amplify({ unitCost: [] }))],
      })
      .expect(400)
    expect(edited.body.error).toMatchObject(
      invalidAt('abilities.0.amplify.unitCost', 'Não pode ficar vazio.')
    )

    // Importação avulsa.
    const imported = await post('/lab/content/import')
      .send(
        file('t199-import', [
          {
            status: 'published',
            card: {
              ...weapon,
              id: 't199-import.t199',
              collectionId: 't199-import',
              abilities: [ability(amplify({ maxUnits: 6 }))],
            },
          },
        ])
      )
      .expect(400)
    expect(imported.body.error).toMatchObject(
      invalidAt('cards.0.card.abilities.0.amplify.maxUnits', tooMany)
    )

    // Lote, na prévia e na gravação.
    for (const preview of [true, false]) {
      const valid = { ...FORCA_INPUT, slug: 't199-valid-' + preview }
      const cardBatch = await send(
        cards(
          'fixture',
          {
            ...body,
            slug: 't199-batch',
            abilities: [ability(amplify({ maxUnits: 6 }))],
          },
          valid
        ),
        preview
      )
      expect(cardBatch.body.items).toMatchObject([
        {
          status: 'rejected',
          error: {
            code: 'CONTENT_INVALID',
            fields: expect.arrayContaining([
              expect.objectContaining({
                path: 'cards.0.abilities.0.amplify.maxUnits',
              }),
            ]),
          },
        },
        { status: preview ? 'accepted' : 'imported' },
      ])
    }
    expect(await store.findEditorCard('fixture.t199-batch')).toBeNull()
  })

  it.each(routes)(
    'REQ-216: admite 50 MiB e recusa 50 MiB + 1 byte em %s',
    async (url) => {
      const json = JSON.stringify(cards('fixture', null))
      const atLimit = json.padEnd(50 * 1024 * 1024, ' ')
      await post(url).type('json').send(atLimit).expect(200)
      const oversized = await post(url)
        .type('json')
        .send(atLimit + ' ')
        .expect(413)
      expect(oversized.body.error.code).toBe('IMPORT_TOO_LARGE')
    },
    30000
  )

  it('REQ-217 e REQ-218: prévia sem escrita, caminhos absolutos e reavaliação nos dois sentidos', async () => {
    const store = app.get(ContentStore)
    const a = { ...FORCA_INPUT, slug: 'ocupada' }
    const b = { ...FORCA_INPUT, slug: 'livre' }
    await send(cards('fixture', a))
    const batch = cards('fixture', a, b, { slug: 'malformada' })
    const preview = await send(batch, true)
    expect(preview.body.items).toMatchObject([
      {
        index: 0,
        id: 'fixture.ocupada',
        status: 'rejected',
        error: { code: 'CONTENT_ID_TAKEN', fields: [{ path: 'cards.0.slug' }] },
      },
      { index: 1, id: 'fixture.livre', status: 'accepted' },
      {
        index: 2,
        id: 'fixture.malformada',
        status: 'rejected',
        error: { code: 'CONTENT_INVALID' },
      },
    ])
    expect(await store.findEditorCard('fixture.livre')).toBeNull()
    await request(app.getHttpServer())
      .delete('/lab/content/cards/fixture.ocupada')
      .expect(204)
    await request(app.getHttpServer())
      .post('/lab/content/collections/fixture/cards')
      .send(b)
      .expect(201)
    const actual = await send(batch)
    expect(actual.body.items).toMatchObject([
      { status: 'imported' },
      { status: 'rejected', error: { code: 'CONTENT_ID_TAKEN' } },
      { status: 'rejected' },
    ])
    expect(await store.findEditorCard('fixture.ocupada')).toMatchObject({
      status: 'draft',
    })
  })

  it('REQ-217 e REQ-218: coleção é uma unidade, referências vão só para trás e falha reverte imagem exclusiva', async () => {
    const store = app.get(ContentStore)
    const assets = app.get(AssetCatalog)
    const storage = app.get(AssetStorage)
    const bytes = makeSeededPng(91)
    const id = pngAssetId(bytes)
    const image = {
      id,
      contentType: 'image/png',
      base64: Buffer.from(bytes).toString('base64'),
    }
    const existingBytes = makeSeededPng(92)
    const existingId = pngAssetId(existingBytes)
    const shared = {
      id: existingId,
      contentType: 'image/png',
      base64: Buffer.from(existingBytes).toString('base64'),
    }
    const pictured = {
      ...file('imagem', [attribute('imagem', id)]),
      formatVersion: 2,
      assets: [image, shared],
    }
    const batch = collections(
      { ...file('anterior'), formatVersion: 2, assets: [shared] },
      file('cedo', [booster('cedo', 'imagem')]),
      pictured,
      file('depende', [booster('depende', 'imagem'), attribute('depende', id)]),
      file('independente'),
      file('fixture'),
      file('invalida', [null])
    )
    const statuses = (body: { items: { status: string }[] }) =>
      body.items.map((item) => item.status)
    const preview = await send(batch, true)
    expect(statuses(preview.body)).toEqual([
      'accepted',
      'rejected',
      'accepted',
      'accepted',
      'accepted',
      'rejected',
      'rejected',
    ])
    expect(preview.body.items[6]).toMatchObject({
      id: 'invalida',
      error: { fields: [{ path: 'collections.6.cards.0' }] },
    })
    expect(await store.findCollection('anterior')).toBeNull()
    expect(await assets.list()).toEqual([])
    expect(await storage.exists(id)).toBe(false)

    const originalImport = store.importCollection.bind(store)
    let imageWrittenBeforeFailure = false
    const fail = vi
      .spyOn(store, 'importCollection')
      .mockImplementation(async (unit, replace) => {
        if (unit.collection.id === 'imagem') {
          imageWrittenBeforeFailure =
            (await storage.exists(id)) && (await assets.find(id)) !== null
          throw new Error('falha de escrita injetada')
        }
        await originalImport(unit, replace)
      })
    try {
      const actual = await send(batch)
      expect(statuses(actual.body)).toEqual([
        'imported',
        'rejected',
        'rejected',
        'rejected',
        'imported',
        'rejected',
        'rejected',
      ])
      expect(actual.body.items[2]).toMatchObject({
        id: 'imagem',
        error: { code: 'CONTENT_WRITE_FAILED', fields: [] },
      })
      expect(actual.body.items[3].error.fields[0].path).toBe(
        'collections.3.cards.0.card.boosterCollectionId'
      )
      expect(await store.findCollection('imagem')).toBeNull()
      expect(imageWrittenBeforeFailure).toBe(true)
      expect(await assets.find(id)).toBeNull()
      expect(await storage.exists(id)).toBe(false)
      expect(await assets.find(existingId)).not.toBeNull()
      expect(await storage.exists(existingId)).toBe(true)
    } finally {
      fail.mockRestore()
    }
  })

  it('REQ-217: importa export v2, reaproveita arte por ID e recusa duplicatas', async () => {
    const bytes = makeSeededPng(93)
    const id = pngAssetId(bytes)
    const img = {
      id,
      contentType: 'image/png',
      base64: Buffer.from(bytes).toString('base64'),
    }
    const withArt = {
      ...file('com-arte', [attribute('com-arte', id)]),
      formatVersion: 2,
      assets: [img],
    }
    const dependent = file('reusa-arte', [attribute('reusa-arte', id)])
    const batch = collections(withArt, dependent, withArt)
    const preview = await send(batch, true)
    expect(preview.body.items).toMatchObject([
      { status: 'accepted' },
      { status: 'accepted' },
      {
        status: 'rejected',
        error: {
          code: 'CONTENT_ID_TAKEN',
          fields: [{ path: 'collections.2.collection.id' }],
        },
      },
    ])
    expect(await app.get(AssetStorage).exists(id)).toBe(false)
    const actual = await send(batch)
    expect(actual.body.items).toMatchObject([
      { status: 'imported' },
      { status: 'imported' },
      { status: 'rejected' },
    ])
    expect(
      await app.get(ContentStore).findEditorCard('com-arte.forca')
    ).toMatchObject({
      status: 'published',
      card: { artAssetId: id },
    })
    const card = { ...FORCA_INPUT, slug: 'com-arte', artAssetId: id }
    const fromCardBatch = await send(cards('fixture', card, card, false))
    expect(fromCardBatch.body.items).toMatchObject([
      { status: 'imported' },
      { status: 'rejected', error: { code: 'CONTENT_ID_TAKEN' } },
      {
        status: 'rejected',
        id: null,
        error: { fields: [{ path: 'cards.2' }] },
      },
    ])
    const rejected = await send(cards('fixture', card, false), true)
    expect(rejected.body.items).toMatchObject([
      { status: 'rejected' },
      { status: 'rejected' },
    ])
  })

  it('REQ-217: usa publicadas anteriores e preexistentes mesmo quando a colisão recusa uma unidade', async () => {
    const reward = (collectionId: string, cardId: string) => ({
      status: 'published',
      card: {
        ...randomEvents[0],
        type: 'randomEvent',
        id: collectionId + '.evento',
        collectionId,
        goodOutcome: {
          text: 'Encontre uma carta.',
          steps: [{ type: 'searchReward', cardId }],
        },
      },
    })
    const { card } = attribute('recompensas', 'unused')
    const batch = collections(
      file('fixture'),
      file('recompensas', [
        { status: 'draft', card: { ...card, artAssetId: null } },
        {
          status: 'published',
          card: { ...card, id: 'recompensas.publica', artAssetId: null },
        },
      ]),
      file('cita-draft', [reward('cita-draft', 'recompensas.forca')]),
      file('cita-publicada', [reward('cita-publicada', 'recompensas.publica')]),
      file('cita-existente', [
        reward('cita-existente', 'fixture.strength-basic'),
      ])
    )
    const preview = await send(batch, true)
    expect(preview.body.items).toMatchObject([
      { status: 'rejected', error: { code: 'CONTENT_ID_TAKEN' } },
      { status: 'accepted' },
      {
        status: 'rejected',
        error: {
          code: 'CONTENT_INVALID',
          fields: [
            { path: 'collections.2.cards.0.card.goodOutcome.steps.0.cardId' },
          ],
        },
      },
      { status: 'accepted' },
      { status: 'accepted' },
    ])
  })

  it('REQ-217: o import avulso mantém 201 e as rotas dependem do módulo do laboratório', async () => {
    const { body } = await post('/lab/content/import')
      .send(file('avulsa'))
      .expect(201)
    expect(body).toEqual({
      collectionId: 'avulsa',
      cardCount: 0,
      classCount: 0,
    })
    const off = await createApp([], root)
    try {
      for (const route of routes) {
        const { body } = await request(off.getHttpServer())
          .post(route)
          .send(cards('fixture', FORCA_INPUT))
          .expect(404)
        expect(body.error.code).toBe('NOT_FOUND')
        await request(off.getHttpServer())
          .post(route)
          .type('json')
          .send('{')
          .expect(404)
      }
    } finally {
      await off.close()
    }
  })
})
