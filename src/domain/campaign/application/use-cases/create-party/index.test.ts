import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UpdateGameConfigUseCase } from '@/domain/lab/application/use-cases/update-game-config'
import { ResetGameConfigUseCase } from '@/domain/lab/application/use-cases/reset-game-config'

import { SeededRng } from '@/core/rng/seeded-rng'
import { DeleteCardUseCase } from '@/domain/catalog/application/use-cases/delete-card'
import type { TZoneQuestCard } from '@/domain/catalog/enterprise/value-objects/card'
import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'
import { GameConfig } from '@/domain/lab/enterprise/value-objects/game-config'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  makeCollection,
  makeDimensionCard,
  makeFixtureContent,
  makeUrbanZoneCard,
} from '../../../../../../test/factories/make-card'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { fixedSeed } from '../../../../../../test/fakes/fixed-seed'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { InMemoryContentStore } from '../../../../../../test/fakes/in-memory-content-store'
import { sequentialIds } from '../../../../../../test/fakes/sequential-ids'
import { InMemoryGameConfigRepository } from '../../../../../../test/repositories/in-memory-game-config-repository'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'
import { InMemoryPlayerUploadsRepository } from '../../../../../../test/repositories/in-memory-player-uploads-repository'
import { InMemoryAvatarCatalog } from '../../../../../../test/repositories/in-memory-avatar-catalog'

import { DimensionInvalidError } from '../_errors/dimension-invalid-error'
import { PartyInvalidError } from '../_errors/party-invalid-error'
import { CreatePartyUseCase } from '.'

const NOW = '2026-11-14T12:00:00.000Z'
const BODY = {
  name: 'Os Teimosos',
  characterName: 'Lia',
  playerClass: 'warrior',
}

let parties: InMemoryPartiesRepository
let configs: InMemoryGameConfigRepository
let catalog: InMemoryCardCatalog
let uploads: InMemoryPlayerUploadsRepository
let avatars: InMemoryAvatarCatalog
let sut: CreatePartyUseCase

describe('CreatePartyUseCase', () => {
  beforeEach(() => {
    parties = new InMemoryPartiesRepository()
    configs = new InMemoryGameConfigRepository()
    catalog = new InMemoryCardCatalog()
    uploads = new InMemoryPlayerUploadsRepository()
    avatars = new InMemoryAvatarCatalog()
    const fixture = makeFixtureContent()
    catalog.collections = fixture.collections
    catalog.cards = fixture.cards
    catalog.classes = fixture.classes
    sut = new CreatePartyUseCase(
      parties,
      new GetGameConfigUseCase(configs),
      catalog,
      fixedClock(NOW),
      sequentialIds('p'),
      fixedSeed(42),
      avatars,
      uploads
    )
  })

  it('REQ-16: cria e grava o grupo de 1', async () => {
    const result = await sut.execute({ body: BODY })

    expect(result.isRight()).toBe(true)
    if (!result.isRight()) return
    const { party } = result.value
    expect(party.name).toBe('Os Teimosos')
    expect(party.status).toBe('idle')
    expect(party.members.map((m) => m.characterName)).toEqual(['Lia'])
    expect(party.createdAt.toISOString()).toBe(NOW)
    expect(party.savedAt.toISOString()).toBe(NOW)
    const stored = await parties.findById(party.id.toString())
    expect(stored?.name).toBe('Os Teimosos')
    expect(stored?.rngState).toEqual(party.rngState)
    expect(stored?.config).toEqual(party.config)
  })

  it('REQ-135: recusa criar grupo com deck de missões inconsistente e preserva o repositório', async () => {
    const city = catalog.cards.find((card) => card.id === 'fixture.gray-harbor')
    expect(city).toBeDefined()
    catalog.cards = catalog.cards.map((card) =>
      card === city ? { ...card, questDeck: ['fixture.missing-quest'] } : card
    )

    const result = await sut.execute({ body: BODY })

    expect(result.value).toMatchObject({
      code: 'DIMENSION_INVALID',
      details: {
        problems: expect.arrayContaining([
          expect.stringContaining('fixture.missing-quest'),
        ]),
      },
    })
    expect(await parties.findById('p-1')).toBeNull()
  })

  it('REQ-135: preserva o ajuste do grupo existente após editar e restaurar o laboratório', async () => {
    const update = new UpdateGameConfigUseCase(configs, catalog)
    expect(
      (await update.execute({ patch: { questBoardSize: 4 } })).isRight()
    ).toBe(true)
    const created = await sut.execute({ body: BODY })
    if (created.isLeft()) throw created.value

    expect(
      (await update.execute({ patch: { questBoardSize: 5 } })).isRight()
    ).toBe(true)
    await new ResetGameConfigUseCase(configs).execute()

    const stored = await parties.findById(created.value.party.id.toString())
    expect(stored?.config).toMatchObject({ questBoardSize: 4 })
    const next = await sut.execute({ body: BODY })
    if (next.isLeft()) throw next.value
    expect(next.value.party.config).toMatchObject({ questBoardSize: 3 })
  })

  it('REQ-135: protege uma missão usada por um grupo mesmo sem a referência editorial', async () => {
    const quest: TZoneQuestCard = {
      type: 'zoneQuest',
      id: 'fixture.port-message',
      collectionId: 'fixture',
      title: 'Mensagem',
      summary: 'Entregue a mensagem no porto',
      stages: [
        {
          type: 'interaction',
          text: 'Entregue a mensagem',
          location: { type: 'zoneType', zoneType: 'urban' },
        },
      ],
      rewards: [],
    }
    catalog.cards = catalog.cards.map((card) =>
      card.id === 'fixture.gray-harbor'
        ? { ...card, questDeck: [quest.id] }
        : card
    )
    catalog.cards.push(quest)
    const created = await sut.execute({ body: BODY })
    if (created.isLeft()) throw created.value

    const store = new InMemoryContentStore()
    store.collections = [
      { ...makeCollection({ id: 'fixture' }), description: '' },
    ]
    store.cards = [{ status: 'published', card: quest }]
    const result = await new DeleteCardUseCase(store, parties).execute({
      cardId: quest.id,
    })

    expect(result.value).toMatchObject({ code: 'CONTENT_IN_USE' })
    expect(await store.findEditorCard(quest.id)).toBeTruthy()
  })

  it('REQ-31: preparado na dimensão da fixture com o warrior; RNG gravado depois dos sorteios', async () => {
    const result = await sut.execute({ body: BODY })
    if (!result.isRight()) throw new Error('esperava sucesso')
    const { party } = result.value

    expect(party.dimension.dimensionCardId).toBe('fixture.test-dimension')
    expect(party.dimension.startingCityZoneId).toBe('fixture.gray-harbor')
    expect(party.dimension.map.zones).toHaveLength(4)
    expect(party.turnOrder.map((id) => id.toString())).toEqual(['p-2'])
    expect(party.members[0].player).toMatchObject({
      playerClasses: [{ playerClass: 'warrior', deckLockMet: true }],
      gold: 10,
      baseHealth: 20,
      health: 22,
      peak: 10,
      vigor: 10,
      modifiers: {
        attack: 6,
        defense: 5,
        accuracy: 45,
        evasion: 15,
        celerity: 8,
        piercing: 0,
        reflection: 0,
      },
      zoneId: 'fixture.gray-harbor',
      respawnZoneId: 'fixture.gray-harbor',
    })
    expect(party.members[0].player.hand).toHaveLength(7)
    expect(party.members[0].player.deck).toHaveLength(53)
    expect(party.rngState).not.toEqual(SeededRng.fromSeed(42).state())
  })

  it('REQ-31: eventos na ordem PartyCreated, MapAssembled, StarterDeckGiven, TurnOrderDecided, PlayersArrived', async () => {
    const result = await sut.execute({ body: BODY })
    if (!result.isRight()) throw new Error('esperava sucesso')

    expect(result.value.party.pullDomainEvents().map((e) => e.type)).toEqual([
      'PartyCreated',
      'MapAssembled',
      'StarterDeckGiven',
      'TurnOrderDecided',
      'PlayersArrived',
      'TurnStarted',
    ])
  })

  it('REQ-31: usa a Carta de Dimensão de menor releaseOrder, com as zonas da coleção dela', async () => {
    catalog.collections.push(makeCollection({ id: 'zeta', name: 'Zeta' }))
    catalog.cards.push(
      makeDimensionCard({
        id: 'zeta.dim',
        collectionId: 'zeta',
        releaseOrder: 2,
        arrivalZoneTitle: null,
      }),
      makeUrbanZoneCard({ id: 'zeta.city', collectionId: 'zeta' })
    )

    const result = await sut.execute({ body: BODY })
    if (!result.isRight()) throw new Error('esperava sucesso')

    expect(result.value.party.dimension.dimensionCardId).toBe(
      'fixture.test-dimension'
    )
    expect(
      result.value.party.dimension.map.zones.every((z) =>
        z.zoneId.startsWith('fixture.')
      )
    ).toBe(true)
  })

  it('REQ-34: lockTwoEssentials = 31 → deckLockMet false e modificadores padrão', async () => {
    configs.item = GameConfig.create({
      ...GAME_CONFIG_DEFAULTS,
      lockTwoEssentials: 31,
    })

    const result = await sut.execute({ body: BODY })
    if (!result.isRight()) throw new Error('esperava sucesso')

    const { player } = result.value.party.members[0]
    expect(player.playerClasses).toEqual([
      { playerClass: 'warrior', deckLockMet: false },
    ])
    expect(player.modifiers).toEqual({
      attack: 5,
      defense: 3,
      accuracy: 50,
      evasion: 20,
      celerity: 10,
      piercing: 0,
      reflection: 0,
    })
  })

  it.each([null, 'texto', 42, ['a']])(
    'REQ-17: corpo que não é objeto (%j) → invalidBody',
    async (body) => {
      const result = await sut.execute({ body })

      expect(result.isLeft()).toBe(true)
      if (result.isLeft()) {
        expect(result.value).toBeInstanceOf(PartyInvalidError)
        expect(result.value.details).toEqual({
          fields: [{ field: null, reason: 'invalidBody' }],
        })
      }
    }
  )

  it('REQ-17: campos inválidos → PARTY_INVALID e nada é gravado', async () => {
    const result = await sut.execute({
      body: {
        ...BODY,
        name: '   ',
        characterName: 'Um nome com mais de vinte e quatro letras',
      },
    })

    expect(result.isLeft()).toBe(true)
    if (result.isLeft()) {
      expect(result.value.code).toBe('PARTY_INVALID')
      expect(result.value.message).toBe('Dados do grupo inválidos.')
      expect(result.value.details).toEqual({
        fields: [
          { field: 'name', reason: 'blank' },
          { field: 'characterName', reason: 'tooLong' },
        ],
      })
    }
    expect(parties.items).toEqual([])
  })

  it('REQ-17: minPlayers = 2 → belowMinPlayers', async () => {
    configs.item = GameConfig.create({ ...GAME_CONFIG_DEFAULTS, minPlayers: 2 })

    const result = await sut.execute({ body: BODY })

    expect(result.isLeft()).toBe(true)
    if (result.isLeft())
      expect(result.value.details).toEqual({
        fields: [{ field: 'aiHelperCount', reason: 'belowMinPlayers' }],
      })
    expect(parties.items).toEqual([])
  })

  it('REQ-35: playerClass ausente → required', async () => {
    const result = await sut.execute({
      body: { name: 'Os Teimosos', characterName: 'Lia' },
    })

    expect(result.isLeft()).toBe(true)
    if (result.isLeft())
      expect(result.value.details).toEqual({
        fields: [{ field: 'playerClass', reason: 'required' }],
      })
  })

  it('REQ-35: classe sem publicação no catálogo (mage) → unknownClass e nada é gravado', async () => {
    const result = await sut.execute({ body: { ...BODY, playerClass: 'mage' } })

    expect(result.isLeft()).toBe(true)
    if (result.isLeft()) {
      expect(result.value).toBeInstanceOf(PartyInvalidError)
      expect(result.value.details).toEqual({
        fields: [{ field: 'playerClass', reason: 'unknownClass' }],
      })
    }
    expect(parties.items).toEqual([])
  })

  it('REQ-36: sem Carta de Dimensão publicada → DIMENSION_INVALID com dimensionCardId null; nada é gravado', async () => {
    catalog.cards = catalog.cards.filter((card) => card.type !== 'dimension')

    const result = await sut.execute({ body: BODY })

    expect(result.isLeft()).toBe(true)
    if (result.isLeft()) {
      expect(result.value).toBeInstanceOf(DimensionInvalidError)
      expect(result.value.code).toBe('DIMENSION_INVALID')
      expect(result.value.message).toBe(
        'Não foi possível preparar a dimensão. Avise o designer da coleção.'
      )
      expect(result.value.details).toEqual({
        dimensionCardId: null,
        problems: [
          'A coleção precisa de 1 Carta de Dimensão publicada.',
          'A coleção precisa de pelo menos 1 zona Urbana publicada.',
        ],
      })
    }
    expect(parties.items).toEqual([])
  })

  it('REQ-36: composição inválida → DIMENSION_INVALID com os problemas', async () => {
    catalog.cards = catalog.cards.map((card) =>
      card.type === 'dimension'
        ? { ...card, arrivalZoneTitle: 'Atlântida' }
        : card
    )

    const result = await sut.execute({ body: BODY })

    expect(result.isLeft()).toBe(true)
    if (result.isLeft())
      expect(result.value.details).toEqual({
        dimensionCardId: 'fixture.test-dimension',
        problems: [
          'A zona de chegada "Atlântida" da Carta de Dimensão não é uma zona Urbana publicada da coleção.',
        ],
      })
    expect(parties.items).toEqual([])
  })

  it('REQ-37: gravado e lido (memória) → mapa, ordem, jogador (com a ordem do deck) e RNG iguais', async () => {
    const result = await sut.execute({ body: BODY })
    if (!result.isRight()) throw new Error('esperava sucesso')
    const { party } = result.value

    const stored = await parties.findById(party.id.toString())

    expect(stored).not.toBeNull()
    if (!stored) return
    expect(stored).not.toBe(party)
    expect(stored.dimension).toEqual(party.dimension)
    expect(stored.turnOrder).toEqual(party.turnOrder)
    expect(stored.members[0].player).toEqual(party.members[0].player)
    expect(stored.members[0].player.deck).toEqual(party.members[0].player.deck)
    expect(stored.rngState).toEqual(party.rngState)
    expect(SeededRng.fromState(stored.rngState).nextUint32()).toBe(
      SeededRng.fromState(party.rngState).nextUint32()
    )
  })

  it('REQ-23: grupo guarda a config da criação; o laboratório muda depois', async () => {
    const first = await sut.execute({ body: { ...BODY, name: 'Antes' } })
    configs.item = GameConfig.create({
      ...GAME_CONFIG_DEFAULTS,
      actionPointsPerTurn: 4,
    })
    const second = await sut.execute({ body: { ...BODY, name: 'Depois' } })
    configs.item = null

    if (!first.isRight() || !second.isRight())
      throw new Error('esperava sucesso')
    expect(first.value.party.config.actionPointsPerTurn).toBe(3)
    expect(second.value.party.config.actionPointsPerTurn).toBe(4)
  })

  it('REQ-25: sucesso grava uma vez; erro não grava', async () => {
    const create = vi.spyOn(parties, 'create')

    await sut.execute({ body: { ...BODY, name: '' } })
    expect(create).not.toHaveBeenCalled()

    await sut.execute({ body: BODY })
    expect(create).toHaveBeenCalledTimes(1)
  })
  it('REQ-202/REQ-309: avatarId da galeria vai para o humano; sem o avatar da classe, ajudantes ficam com null', async () => {
    const result = await sut.execute({
      body: { ...BODY, avatarId: 'test-avatar-b', aiHelperCount: 2 },
    })

    if (!result.isRight()) throw new Error('esperava sucesso')
    const { party } = result.value
    expect(party.members.map((m) => m.avatarId)).toEqual([
      'test-avatar-b',
      null,
      null,
    ])
    const stored = await parties.findById(party.id.toString())
    expect(stored?.members[0]?.avatarId).toBe('test-avatar-b')
  })

  it('REQ-309: cada ajudante recebe o avatar da classe sorteada, com os mesmos sorteios de antes', async () => {
    const body = { ...BODY, aiHelperCount: 5 }
    const without = await sut.execute({ body })
    avatars.items = [
      { id: 'guerreiro', name: 'Guerreiro', assetId: null },
      { id: 'ladino', name: 'Ladino', assetId: null },
    ]
    const withGallery = await sut.execute({ body })

    if (!without.isRight() || !withGallery.isRight())
      throw new Error('esperava sucesso')
    const { party } = withGallery.value
    const table: Record<string, string> = {
      warrior: 'guerreiro',
      rogue: 'ladino',
    }
    const [host, ...helpers] = party.members
    expect(host.avatarId).toBeNull()
    expect(helpers).toHaveLength(5)
    for (const helper of helpers) {
      expect(helper.avatarId).toBe(
        table[helper.player.playerClasses[0].playerClass]
      )
    }
    expect(party.rngState).toEqual(without.value.party.rngState)
    expect(party.members.map((m) => m.player.playerClasses)).toEqual(
      without.value.party.members.map((m) => m.player.playerClasses)
    )
    const stored = await parties.findById(party.id.toString())
    expect(stored?.members.map((m) => m.avatarId)).toEqual(
      party.members.map((m) => m.avatarId)
    )
  })

  it('REQ-309: imagem enviada por jogador com o id da tabela não vale para o ajudante', async () => {
    uploads.items = [
      {
        id: 'guerreiro',
        kind: 'avatar',
        assetId: 'a.png',
        ownerId: null,
        createdAt: fixedClock(NOW).now(),
      },
    ]

    const result = await sut.execute({
      body: { ...BODY, avatarId: 'guerreiro', aiHelperCount: 2 },
    })

    if (!result.isRight()) throw new Error('esperava sucesso')
    expect(result.value.party.members.map((m) => m.avatarId)).toEqual([
      'guerreiro',
      null,
      null,
    ])
  })

  it('REQ-308: grupo novo nasce com 40 ciclos; ajuste salvo vale para os seguintes', async () => {
    const first = await sut.execute({ body: BODY })
    const update = new UpdateGameConfigUseCase(configs, catalog)
    await update.execute({ patch: { maxCombatCycles: 12 } })
    const second = await sut.execute({ body: BODY })

    if (!first.isRight() || !second.isRight())
      throw new Error('esperava sucesso')
    expect(first.value.party.config.maxCombatCycles).toBe(40)
    expect(second.value.party.config.maxCombatCycles).toBe(12)
  })

  it('REQ-233: avatarId de um avatar enviado vale como os da galeria', async () => {
    uploads.items = [
      {
        id: 'upload-1',
        kind: 'avatar',
        assetId: 'a.png',
        ownerId: null,
        createdAt: fixedClock(NOW).now(),
      },
    ]

    const result = await sut.execute({
      body: { ...BODY, avatarId: 'upload-1' },
    })

    if (!result.isRight()) throw new Error('esperava sucesso')
    expect(result.value.party.members[0]?.avatarId).toBe('upload-1')
  })

  it('REQ-233: o id de um fundo do mapa enviado não vale como avatar', async () => {
    uploads.items = [
      {
        id: 'upload-map',
        kind: 'mapBackground',
        assetId: 'm.png',
        ownerId: null,
        createdAt: fixedClock(NOW).now(),
      },
    ]

    const result = await sut.execute({
      body: { ...BODY, avatarId: 'upload-map' },
    })

    expect(result.isLeft()).toBe(true)
    if (!(result.value instanceof PartyInvalidError)) return
    expect(result.value.details.fields).toEqual([
      { field: 'avatarId', reason: 'unknownAvatar' },
    ])
  })

  it('REQ-202: sem avatarId → null', async () => {
    const result = await sut.execute({ body: BODY })

    if (!result.isRight()) throw new Error('esperava sucesso')
    expect(result.value.party.members[0]?.avatarId).toBeNull()
  })

  it.each([
    ['nope', 'unknownAvatar'],
    [7, 'notString'],
    [null, 'notString'],
  ])(
    'REQ-202: avatarId %j → PARTY_INVALID %s e nada é gravado',
    async (avatarId, reason) => {
      const result = await sut.execute({ body: { ...BODY, avatarId } })

      expect(result.isLeft()).toBe(true)
      expect(result.value).toBeInstanceOf(PartyInvalidError)
      if (!(result.value instanceof PartyInvalidError)) return
      expect(result.value.details.fields).toEqual([
        { field: 'avatarId', reason },
      ])
      expect(parties.items).toHaveLength(0)
    }
  )

  it('REQ-202: avatarId vem entre playerClass e aiHelperCount na ordem dos problemas', async () => {
    const result = await sut.execute({
      body: {
        name: '',
        characterName: 'Lia',
        playerClass: 'banana',
        avatarId: 'nope',
        aiHelperCount: -1,
      },
    })

    if (!(result.value instanceof PartyInvalidError)) {
      throw new Error('esperava PARTY_INVALID')
    }
    expect(result.value.details.fields.map(({ field }) => field)).toEqual([
      'name',
      'playerClass',
      'avatarId',
      'aiHelperCount',
    ])
  })
})

describe('CreatePartyUseCase — mercados (REQ-138)', () => {
  it('REQ-138: entrega ao grupo as elegíveis da coleção da dimensão e sorteia os mercados', async () => {
    const fixture = makeFixtureContent()
    const catalog = new InMemoryCardCatalog()
    catalog.collections = fixture.collections
    catalog.classes = fixture.classes
    catalog.cards = fixture.cards.map((card) =>
      card.type === 'zone' && card.id === 'fixture.gray-harbor'
        ? {
            ...card,
            zoneActions: [...card.zoneActions, 'visitMarket' as const],
            market: { stock: [], singles: true, mounts: [] },
          }
        : card
    )
    const parties = new InMemoryPartiesRepository()
    const sut = new CreatePartyUseCase(
      parties,
      new GetGameConfigUseCase(new InMemoryGameConfigRepository()),
      catalog,
      fixedClock(NOW),
      sequentialIds('p'),
      fixedSeed(42),
      new InMemoryAvatarCatalog(),
      new InMemoryPlayerUploadsRepository()
    )

    const result = await sut.execute({ body: BODY })

    if (!result.isRight()) throw new Error('esperava sucesso')
    const { party } = result.value
    expect(party.markets.map(({ zoneId }) => zoneId)).toEqual([
      'fixture.gray-harbor',
    ])
    expect(party.marketPool.map(({ cardId }) => cardId)).toEqual([
      'fixture.dexterity-basic',
      'fixture.endurance-basic',
      'fixture.strength-basic',
    ])
  })
})

describe('CreatePartyUseCase — build escolhida (REQ-232)', () => {
  let parties: InMemoryPartiesRepository
  let sut: CreatePartyUseCase

  beforeEach(() => {
    parties = new InMemoryPartiesRepository()
    const catalog = new InMemoryCardCatalog()
    const fixture = makeFixtureContent()
    catalog.collections = fixture.collections
    catalog.cards = fixture.cards
    catalog.classes = fixture.classes
    sut = new CreatePartyUseCase(
      parties,
      new GetGameConfigUseCase(new InMemoryGameConfigRepository()),
      catalog,
      fixedClock(NOW),
      sequentialIds('p'),
      fixedSeed(42),
      new InMemoryAvatarCatalog(),
      new InMemoryPlayerUploadsRepository()
    )
  })

  const S = 'fixture.strength-basic'
  const E = 'fixture.endurance-basic'
  const run = async (build: unknown, extra: object = {}) =>
    sut.execute({ body: { ...BODY, build, ...extra } })

  it('REQ-232: build de 60 → o deck é a build (embaralhado), mão + deck = 60, trava cumprida e guardada', async () => {
    const result = await run([
      { cardId: S, copies: 35 },
      { cardId: E, copies: 25 },
      { cardId: 'fixture.dexterity-basic', copies: 0 },
    ])

    if (!result.isRight()) throw new Error('esperava sucesso')
    const { player } = result.value.party.members[0]!
    expect(player.build).toEqual([
      { cardId: E, copies: 25 },
      { cardId: S, copies: 35 },
    ])
    expect(player.deck.length + player.hand.length).toBe(60)
    const all = [...player.deck, ...player.hand]
    expect(all.filter((id) => id === S)).toHaveLength(35)
    expect(all.filter((id) => id === E)).toHaveLength(25)
    expect(player.playerClasses).toEqual([
      { playerClass: 'warrior', deckLockMet: true },
    ])
    expect(player.vault.decks).toEqual([player.build])
    expect(parties.items).toHaveLength(1)
  })

  it('REQ-232: ajudantes de IA continuam com o pré-pronto da classe', async () => {
    const result = await run(
      [
        { cardId: S, copies: 35 },
        { cardId: E, copies: 25 },
      ],
      { aiHelperCount: 1 }
    )

    if (!result.isRight()) throw new Error('esperava sucesso')
    const [human, helper] = result.value.party.members
    const total = helper!.player.build.reduce((n, e) => n + e.copies, 0)
    expect(total).toBe(60)
    expect(helper!.player.build).not.toEqual(human!.player.build)
  })

  it('REQ-232: build de 40 → PARTY_INVALID deckTooSmall e nada é gravado', async () => {
    const result = await run([
      { cardId: S, copies: 20 },
      { cardId: E, copies: 20 },
    ])

    if (!(result.value instanceof PartyInvalidError)) {
      throw new Error('esperava PARTY_INVALID')
    }
    expect(result.value.details.fields).toEqual([
      { field: 'build', reason: 'deckTooSmall' },
    ])
    expect(parties.items).toHaveLength(0)
  })

  it('REQ-232: um item por motivo, na ordem unknownCard, notStandardBasic, deckTooSmall, deckLockNotMet', async () => {
    const result = await run([
      { cardId: 'nope', copies: 1 },
      { cardId: 'fixture.gray-harbor', copies: 1 },
    ])

    if (!(result.value instanceof PartyInvalidError)) {
      throw new Error('esperava PARTY_INVALID')
    }
    expect(result.value.details.fields).toEqual([
      { field: 'build', reason: 'unknownCard' },
      { field: 'build', reason: 'notStandardBasic' },
      { field: 'build', reason: 'deckTooSmall' },
      { field: 'build', reason: 'deckLockNotMet' },
    ])
  })

  it('REQ-232: forma inválida → field/reason de BuildInvalidDetails dentro de PARTY_INVALID', async () => {
    const result = await run([{ cardId: S, copies: -1, extra: 1 }, 3])

    if (!(result.value instanceof PartyInvalidError)) {
      throw new Error('esperava PARTY_INVALID')
    }
    expect(result.value.details.fields).toEqual([
      { field: 'build.0.copies', reason: 'notNonNegativeInteger' },
      { field: 'build.0.extra', reason: 'unknownKey' },
      { field: 'build.1', reason: 'invalidItem' },
    ])
    expect(parties.items).toHaveLength(0)
  })

  it.each([
    [3, 'notArray'],
    [null, 'notArray'],
  ])('REQ-232: build %j → build %s', async (build, reason) => {
    const result = await run(build)

    if (!(result.value instanceof PartyInvalidError)) {
      throw new Error('esperava PARTY_INVALID')
    }
    expect(result.value.details.fields).toEqual([{ field: 'build', reason }])
  })

  it('REQ-232: ordem de fields: name, characterName, avatarId, build, aiHelperCount', async () => {
    const result = await sut.execute({
      body: {
        name: '',
        characterName: '',
        playerClass: 'warrior',
        avatarId: 'nope',
        build: 3,
        aiHelperCount: -1,
      },
    })

    if (!(result.value instanceof PartyInvalidError)) {
      throw new Error('esperava PARTY_INVALID')
    }
    expect(result.value.details.fields.map(({ field }) => field)).toEqual([
      'name',
      'characterName',
      'avatarId',
      'build',
      'aiHelperCount',
    ])
  })

  it('REQ-232: sem build, o grupo nasce com o starterDeck da classe (REQ-220)', async () => {
    const result = await sut.execute({ body: BODY })

    if (!result.isRight()) throw new Error('esperava sucesso')
    expect(result.value.party.members[0]!.player.build).toEqual([
      { cardId: E, copies: 30 },
      { cardId: S, copies: 30 },
    ])
  })
})
