import { readFile } from 'node:fs/promises'

import { describe, expect, it, vi } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { SeededRng } from '@/core/rng/seeded-rng'
import {
  prepareEnemyAbility,
  type TCombatUpdate,
} from '@/domain/campaign/enterprise/combat'
import { combatEstimate } from '@/domain/campaign/enterprise/ai-turn/risk'
import { handCopiesOf } from '@/domain/campaign/enterprise/random-event'
import {
  PartyMember,
  type TPlayerState,
} from '@/domain/campaign/enterprise/entities/party-member'
import {
  effectiveModifiers,
  modifierBreakdown,
} from '@/domain/campaign/enterprise/effective-modifiers'
import type {
  TCard,
  TEnemy,
  TEnemyType,
  TEquipmentCard,
  TExecutableAbility,
  TRandomEventCard,
  TSpecializationDefinition,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TEffect } from '@/domain/catalog/enterprise/value-objects/effect'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'

import {
  makeAttributeCard,
  makeClassDefinition,
  makeCombatEventCard,
  makeDimensionCard,
  makeEffect,
  makeEnemy,
  makeEquipmentCard,
  makeMountCard,
  makeRandomEventCard,
  makeUrbanZoneCard,
} from '../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../test/fakes/in-memory-card-catalog'
import { sequentialIds } from '../../../../../test/fakes/sequential-ids'
import { InMemoryPartiesRepository } from '../../../../../test/repositories/in-memory-parties-repository'
import { ResumeLegacyKnockout } from '@/domain/campaign/application/use-cases/resume-legacy-knockout'
import { TakePartyActionUseCase } from '@/domain/campaign/application/use-cases/take-party-action'
import { PartyPresenter } from '@/infra/http/presenters/party-presenter'
import { DrizzlePartyMapper } from './drizzle-party-mapper'

// FEAT-60: efeitos das especializações (REQ-344 a REQ-353).

const me = 'member-1'
const strength = makeAttributeCard()
const noOutcome = { text: '', steps: [] }

const spec = (
  id: string,
  name: string,
  effects: TEffect[]
): TSpecializationDefinition => ({
  id,
  name,
  additionalAttributes: [],
  reinforcedAttributes: [],
  effects,
})

const passive = (
  activation: TEffect['activation'],
  override: Partial<TEffect> = {}
) =>
  makeEffect({
    text: 'Passivo.',
    cost: [],
    activation,
    duration: { kind: 'whileSourceActive' },
    mark: 'buff',
    ...override,
  })

const flat = (modifier: 'attack' | 'defense', amount: number) =>
  ({ kind: 'modifierFlat', changes: [{ modifier, amount }] }) as const

type TSetup = {
  specializations: TSpecializationDefinition[]
  deckLockMet?: boolean
  player?: Partial<TPlayerState>
  weapon?: Partial<TEquipmentCard>
  enemy?: Partial<TEnemy>
  enemies?: number
  /** Um bloco por item, sobre `enemy`; troca `enemies`. */
  blocks?: Partial<TEnemy>[]
  /** Troca o combate por este evento no baralho da zona. */
  event?: TRandomEventCard
  escapeThreshold?: number
  noEscape?: boolean
  seed?: number
  /** No combate em grupo, a vez da campanha é do aliado, que já agiu no ciclo. */
  allyTurn?: boolean
}

function setup({
  specializations,
  deckLockMet = true,
  player = {},
  weapon,
  enemy = {},
  enemies = 1,
  blocks = Array.from({ length: enemies }, () => ({})),
  allyTurn = false,
  event,
  escapeThreshold,
  noEscape = false,
  seed,
}: TSetup) {
  const harbor = makeUrbanZoneCard({ zoneActions: ['startEvent'] })
  const sword = makeEquipmentCard({
    id: 'fixture.sword',
    abilities: [],
    effects: [],
    modifiers: [],
    peakRequirement: null,
    ...weapon,
  })
  const block = makeEnemy({ health: 500, abilities: [], ...enemy })
  const combatCard = makeCombatEventCard({
    escapeThreshold,
    noEscape,
    goodOutcome: noOutcome,
    badOutcome: noOutcome,
    enemies: blocks.map((override) => ({
      ...block,
      ...override,
      modifiers: {
        attack: 0,
        defense: 0,
        accuracy: 0,
        evasion: 0,
        celerity: 0,
        piercing: 0,
        reflection: 0,
        ...enemy.modifiers,
        ...override.modifiers,
      },
    })),
  })
  const dimension = makeDimensionCard({
    id: 'fixture.test-dimension',
    eventDecks: [
      {
        zoneType: 'urban',
        cards: [{ cardId: (event ?? combatCard).id, copies: 1 }],
      },
    ],
  })
  const memberId = new UniqueEntityID(me)
  const base = makePlayerState()
  let party = makeParty({
    status: 'inSession',
    members: [
      PartyMember.create(
        {
          characterName: 'Lia',
          kind: 'human',
          player: makePlayerState({
            peak: 30,
            vigor: 30,
            health: 26,
            equipment: {
              ...base.equipment,
              weapon: weapon ? sword.id : null,
            },
            specializations: specializations.map(({ id }) => ({
              playerClass: 'warrior',
              specializationId: id,
              deckLockMet,
            })),
            ...player,
          }),
        },
        memberId
      ),
    ],
    hostMemberId: memberId,
    turn: { round: 1, memberId, actionPoints: 3 },
    config: GAME_CONFIG_DEFAULTS,
    rewardDecks: [{ zoneType: 'urban', cards: [] }],
    ...(seed !== undefined && { rngState: SeededRng.fromSeed(seed).state() }),
  })
  const repository = new InMemoryPartiesRepository()
  vi.spyOn(repository, 'findById').mockImplementation(async () => party)
  vi.spyOn(repository, 'save').mockImplementation(async (updated) => {
    party = updated
  })
  const catalog = new InMemoryCardCatalog()
  const cards: TCard[] = [
    combatCard,
    dimension,
    harbor,
    strength,
    sword,
    ...(event ? [event] : []),
  ]
  catalog.cards = cards
  catalog.classes = [makeClassDefinition({ specializations })]
  const sut = new TakePartyActionUseCase(
    repository,
    fixedClock('2026-12-30T12:00:00Z'),
    catalog,
    sequentialIds()
  )
  const cardMap = new Map(cards.map((card) => [card.id, card]))
  const accept = async (body: unknown): Promise<TCombatUpdate[]> => {
    const result = await sut.execute({ partyId: party.id.toString(), body })
    if (result.isLeft())
      throw new Error(`Ação recusada: ${JSON.stringify(result.value)}`)
    return [...result.value.party.combatUpdates]
  }
  const turn = () => {
    const combat = party.combatSnapshot().combat!
    return { combatId: combat.id, turnId: combat.turn.id }
  }
  return {
    accept,
    turn,
    party: () => party,
    player: () => party.members[0].player,
    modifiers: () => party.combatPlayerModifiers(cardMap)!,
    breakdown: () =>
      party.combatPlayerModifierBreakdown(cardMap, () => undefined)!,
    /** O combate já começado vira um combate em grupo com estes aliados de IA. */
    joinAllies(...allies: Partial<TPlayerState>[]) {
      const combat = party.combatSnapshot().combat!
      const members = [
        party.members[0],
        ...allies.map((ally, index) =>
          PartyMember.create(
            {
              characterName: `Aliado ${index + 1}`,
              kind: 'aiHelper',
              player: makePlayerState({
                peak: 30,
                vigor: 30,
                health: 26,
                ...ally,
              }),
            },
            new UniqueEntityID(`ally-${index + 1}`)
          )
        ),
      ]
      const ids = members.map(({ id }) => id.toString())
      party = makeParty({
        status: 'inSession',
        members,
        hostMemberId: memberId,
        turnOrder: members.map(({ id }) => id),
        turn: {
          round: 1,
          memberId: allyTurn ? members[1].id : memberId,
          actionPoints: 2,
        },
        config: GAME_CONFIG_DEFAULTS,
        rewardDecks: [{ zoneType: 'urban', cards: [] }],
        combatZone: 'urban',
        combat: {
          ...combat,
          order: [
            ...(allyTurn ? ids.toReversed() : ids),
            ...combat.enemies.map(({ id }) => id),
          ],
          group: {
            priority: ids,
            participants: ids.map((id) => ({
              memberId: id,
              condition: 'standing' as const,
              knockedOut: false,
              revived: false,
              peakDelta: 0,
              vigorDelta: 0,
            })),
            lastAttacker: {},
          },
        },
      })
      party.loadSpecializations(catalog.classes)
    },
    effectId: () => party.describeCombat(cardMap)!.effects[0].effectId,
    clearStatuses() {
      Object.assign(party.members[0].player, { statuses: [] })
    },
    view: (index = 0) =>
      PartyPresenter.toHTTP(party, cardMap, catalog.classes).members[index]
        .player,
    /** Grava e lê pelo mapper, como fechar e reabrir a partida. */
    reopen() {
      party = DrizzlePartyMapper.toDomain({
        ...JSON.parse(JSON.stringify(DrizzlePartyMapper.toDrizzle(party))),
        createdAt: party.createdAt,
        savedAt: party.savedAt,
      } as never)
    },
    async start() {
      await accept({ type: 'startEvent' })
      await accept({
        type: 'revealEvent',
        encounterId: party.randomEventEncounter!.id,
      })
    },
    enemies: () => party.combatSnapshot().combat!.enemies,
    useAbility: (abilityId: string, target?: number) =>
      accept({
        type: 'useAbility',
        ...turn(),
        abilityId,
        equipmentSlot: 'weapon',
        ...(target !== undefined && {
          targetId: party.combatSnapshot().combat!.enemies[target].id,
        }),
      }),
    previewFight() {
      party.loadSpecializations(catalog.classes)
      return party.previewFight(combatCard, cardMap)
    },
    boostable: () =>
      party.describeCombat(cardMap, catalog.classes)!.boostableCards,
    boostPreview: (target?: number) => {
      const result = party.previewAttackBoost(
        {
          ...turn(),
          boostCopyIds: [handCopiesOf(party.members[0].player)[0].copyId],
          ...(target !== undefined && {
            targetId: party.combatSnapshot().combat!.enemies[target].id,
          }),
        },
        cardMap,
        catalog.classes
      )
      if (result.isLeft()) throw new Error(String(result.value))
      return result.value.preview
    },
    escapeThreshold: () =>
      party.describeCombat(cardMap)?.escape.threshold ??
      party.describeRandomEvent(cardMap)!.escape!.threshold,
    escape: () => accept({ type: 'escapeCombat', ...turn() }),
    forecast: () => party.combatForecast(cardMap)!,
    attackAt: (target: number) =>
      accept({
        type: 'combatAttack',
        ...turn(),
        targetId: party.combatSnapshot().combat!.enemies[target].id,
      }),
    attack: () =>
      accept({
        type: 'combatAttack',
        ...turn(),
        targetId: party
          .combatSnapshot()
          .combat!.enemies.find(({ health }) => health > 0)!.id,
      }),
    endTurn: () => accept({ type: 'endCombatTurn', ...turn() }),
  }
}

describe('REQ-344: especialização como fonte', () => {
  const guard = spec('guard', 'Guarda', [passive([flat('defense', 2)])])
  const duelist = spec('duelist', 'Duelista', [passive([flat('attack', 3)])])

  it('REQ-344: o passivo entra nos modificadores com a parcela do nome', async () => {
    const game = setup({ specializations: [guard] })
    await game.start()

    // (5 + 2) × 1,3 = 9,1
    expect(game.modifiers().defense).toBe(9)
    expect(game.breakdown().defense).toContainEqual({
      label: 'Guarda',
      operation: 'add',
      amount: 2,
    })
  })

  it('REQ-344: sem a trava, nada vale e a parcela some', async () => {
    const game = setup({ specializations: [guard], deckLockMet: false })
    await game.start()

    expect(game.modifiers().defense).toBe(6)
    expect(
      game.breakdown().defense.some(({ label }) => label === 'Guarda')
    ).toBe(false)
  })

  it('REQ-344: duas especializações ativas valem juntas', async () => {
    const game = setup({ specializations: [guard, duelist] })
    await game.start()

    expect(game.modifiers()).toMatchObject({ defense: 9, attack: 11 })
  })

  it('REQ-344: o passivo também vale fora de combate', () => {
    const { defense } = modifierBreakdown({
      modifiers: makePlayerState().modifiers,
      peak: 0,
      equipment: [],
      hasPlayerClass: true,
      specializations: [
        {
          playerClass: 'warrior',
          specializationId: 'guard',
          deckLockMet: true,
          name: guard.name,
          effects: guard.effects,
        },
      ],
    })
    expect(defense[1]).toEqual({ label: 'Guarda', operation: 'add', amount: 2 })
  })

  const reaper = spec('reaper', 'Ceifador', [
    makeEffect({
      text: 'Ao derrotar um inimigo, ganhe +1 de Ataque.',
      cost: [],
      trigger: { kind: 'onEnemyDefeated', count: 1, distinct: false },
      activation: [flat('attack', 1)],
      duration: { kind: 'untilNextCombatEnd' },
      mark: 'buff',
    }),
  ])

  it('REQ-344: o gatilho resolve no grupo do jogador e marca a origem', async () => {
    const game = setup({
      specializations: [reaper],
      enemy: { health: 1 },
      enemies: 2,
      player: {
        modifiers: { ...makePlayerState().modifiers, accuracy: 1000 },
      },
    })
    await game.start()

    const updates = await game.attack()

    expect(updates).toContainEqual(
      expect.objectContaining({
        type: 'combatEffectActivated',
        text: reaper.effects[0].text,
        cardId: null,
        actorId: me,
        targetIds: [me],
      })
    )
    expect(game.player().statuses).toEqual([
      expect.objectContaining({
        sourceCardId: null,
        sourceSpecialization: {
          classId: 'warrior',
          specializationId: 'reaper',
        },
      }),
    ])
    expect(game.breakdown().attack).toContainEqual({
      label: 'Ceifador',
      operation: 'add',
      amount: 1,
    })
  })

  it('REQ-344: dois efeitos ao mesmo tempo abrem a escolha com a origem', async () => {
    const twice = spec('reaper', 'Ceifador', [
      reaper.effects[0],
      reaper.effects[0],
    ])
    const game = setup({
      specializations: [twice],
      enemy: { health: 1 },
      enemies: 2,
      player: {
        modifiers: { ...makePlayerState().modifiers, accuracy: 1000 },
      },
    })
    await game.start()
    await game.attack()
    game.reopen()

    const choice = game.party().triggeredEffectChoice!
    expect(choice.effects.map(({ origin }) => origin)).toEqual([
      {
        type: 'specialization',
        classId: 'warrior',
        specializationId: 'reaper',
        effectIndex: 0,
      },
      {
        type: 'specialization',
        classId: 'warrior',
        specializationId: 'reaper',
        effectIndex: 1,
      },
    ])
    await game.accept({
      type: 'resolveTriggeredEffect',
      choiceId: choice.choiceId,
      effectId: choice.effects[0].effectId,
      decision: 'resolve',
    })
    expect(game.player().statuses).toHaveLength(2)
  })

  it('REQ-344 e REQ-346: o save guarda só a concessão, e reabrir refaz o efeito', async () => {
    const game = setup({ specializations: [guard] })
    await game.start()
    game.reopen()

    expect(game.player().specializations).toEqual([
      { playerClass: 'warrior', specializationId: 'guard', deckLockMet: true },
    ])
    await game.endTurn()
    expect(game.modifiers().defense).toBe(9)
  })
})

const below = (percent: number, amount: number) =>
  passive([flat('attack', amount)], {
    trigger: { kind: 'whileHealthPercent', percent, op: 'lte' },
  })
const barbarian = spec('barbarian', 'Bárbaro', [below(50, 3), below(25, 2)])
const withSword = passive(
  [{ kind: 'modifierFlat', changes: [{ modifier: 'accuracy', amount: 10 }] }],
  { trigger: { kind: 'whileEquipped', slots: ['weapon'], tags: ['espada'] } }
)

describe('REQ-349: Bárbaro', () => {
  it.each([
    [14, 7],
    [13, 11],
    [7, 11],
    [6, 14],
  ])('REQ-349: com %i de vida, o Ataque é %i', async (health, attack) => {
    const game = setup({ specializations: [barbarian], player: { health } })
    await game.start()

    expect(game.modifiers().attack).toBe(attack)
  })

  it('REQ-349: os dois efeitos somam numa parcela só', async () => {
    const game = setup({ specializations: [barbarian], player: { health: 6 } })
    await game.start()

    expect(
      game.breakdown().attack.filter(({ label }) => label === 'Bárbaro')
    ).toEqual([{ label: 'Bárbaro', operation: 'add', amount: 5 }])
  })

  it('REQ-349: vale fora de combate, e a cura acima do limite retira o bônus', () => {
    const player = makePlayerState({
      peak: 30,
      specializations: [
        {
          playerClass: 'warrior',
          specializationId: 'barbarian',
          deckLockMet: true,
          effects: barbarian.effects,
        },
      ],
    })
    const attack = (health: number) =>
      effectiveModifiers({ ...player, health, equipment: [] }).attack

    expect(attack(13)).toBe(11)
    expect(attack(14)).toBe(7)
  })
})

describe('REQ-350: Precisão do Espadachim', () => {
  const swordsman = spec('swordsman', 'Espadachim', [withSword])
  const accuracy = async (options: Partial<TSetup>) => {
    const game = setup({ specializations: [swordsman], ...options })
    await game.start()
    return game.modifiers().accuracy
  }

  it.each(['Espada', 'espada'])(
    'REQ-350: arma com a etiqueta %s dá +10 de Precisão',
    async (tag) => {
      expect(await accuracy({ weapon: { tags: [tag] } })).toBe(71)
    }
  )

  it('REQ-350: sem arma, com outra etiqueta, quebrada ou sem Pico, nada vale', async () => {
    const weapon = { tags: ['Espada'] }
    expect(await accuracy({})).toBe(58)
    expect(await accuracy({ weapon: { tags: ['Machado'] } })).toBe(58)
    expect(
      await accuracy({ weapon, player: { brokenEquipment: ['weapon'] } })
    ).toBe(58)
    expect(await accuracy({ weapon: { ...weapon, peakRequirement: 31 } })).toBe(
      58
    )
  })
})

it('REQ-352: a mesma condição vale num equipamento', async () => {
  const game = setup({
    specializations: [],
    weapon: { effects: [below(50, 3)] },
    player: { health: 13 },
  })
  await game.start()

  expect(game.modifiers().attack).toBe(11)
})

const aura = (amount: number) =>
  passive([
    { kind: 'combatAuraFlat', changes: [{ modifier: 'defense', amount }] },
  ])
const knight = spec('knight', 'Cavaleiro', [aura(2)])
const granted = (specializationId: string) => ({
  playerClass: 'warrior' as const,
  specializationId,
  deckLockMet: true,
})

describe('REQ-348: Cavaleiro', () => {
  it('REQ-348: no solo, só vale em combate', async () => {
    const game = setup({ specializations: [knight] })
    expect(game.view().effectiveModifiers.defense).toBe(6)

    await game.start()

    expect(game.modifiers().defense).toBe(9)
    expect(game.view().modifierBreakdown.defense).toContainEqual({
      label: 'Cavaleiro',
      operation: 'add',
      amount: 2,
    })
  })

  it('REQ-348: um golpe de 15 causa 6 em vez de 9', async () => {
    const hit = async (specializations: TSpecializationDefinition[]) => {
      const game = setup({
        specializations,
        enemy: {
          modifiers: {
            ...makeEnemy().modifiers,
            attack: 15,
            accuracy: 1000,
            celerity: 0,
          },
        },
        player: {
          modifiers: { ...makePlayerState().modifiers, evasion: 0 },
        },
      })
      await game.start()
      await game.endTurn()
      return 26 - game.player().health
    }
    expect(await hit([knight])).toBe(6)
    expect(await hit([])).toBe(9)
  })

  it('REQ-348: o aliado do mesmo combate recebe a parcela, e dois Cavaleiros não somam', async () => {
    const game = setup({ specializations: [knight] })
    await game.start()
    game.joinAllies({ specializations: [granted('knight')] }, {})

    expect(game.modifiers().defense).toBe(9)
    for (const ally of [1, 2]) {
      const view = game.view(ally)
      expect(view.effectiveModifiers.defense).toBe(9)
      expect(
        view.modifierBreakdown.defense.filter(
          ({ label }) => label === 'Cavaleiro'
        )
      ).toEqual([{ label: 'Cavaleiro', operation: 'add', amount: 2 }])
    }
  })

  it('REQ-348: quem não participa não recebe, e o nocaute encerra a aura', async () => {
    const game = setup({ specializations: [] })
    await game.start()
    game.joinAllies({ specializations: [granted('knight')] }, {})
    // O catálogo do teste não tem o Cavaleiro; o efeito já veio carregado.
    const { group } = game.party().combatSnapshot().combat!
    const [, knightEntry, other] = group!.participants
    const withKnight = () => {
      const [, ally] = game.party().members
      Object.assign(ally.player, {
        specializations: [
          { ...granted('knight'), name: 'Cavaleiro', effects: knight.effects },
        ],
      })
    }
    withKnight()
    expect(game.modifiers().defense).toBe(9)

    Object.assign(other, { condition: 'escaped' })
    expect(game.view(2).effectiveModifiers.defense).toBe(6)

    Object.assign(knightEntry, { condition: 'knockedOut' })
    expect(game.modifiers().defense).toBe(6)
  })

  it('REQ-348: entre auras vale a maior, e um bônus comum continua somando', async () => {
    const game = setup({
      specializations: [knight],
      weapon: { effects: [aura(1), passive([flat('defense', 1)])] },
    })
    await game.start()

    // (5 + 2 + 1) × 1,3 = 10,4
    expect(game.modifiers().defense).toBe(10)
  })
})

const swordDraw: TEffect = makeEffect({
  text: 'Compre 1 carta.',
  cost: [],
  trigger: { kind: 'onBasicAttack', tags: ['espada'], firstOfTurn: true },
  activation: [{ kind: 'drawCards', count: 1 }],
  duration: { kind: 'immediate' },
  mark: null,
  limit: { uses: 2, per: 'combat' },
})
const cycleAttack: TEffect = makeEffect({
  text: '+1 de Ataque.',
  cost: [],
  trigger: { kind: 'onCombatCycleEnd' },
  activation: [flat('attack', 1)],
  duration: { kind: 'untilNextCombatEnd' },
  mark: 'buff',
  limit: { uses: 4, per: 'combat' },
})
const activated = (updates: readonly TCombatUpdate[]) =>
  updates.filter(({ type }) => type === 'combatEffectActivated')

describe('REQ-347 e REQ-350: compra do Espadachim', () => {
  const swordsman = spec('swordsman', 'Espadachim', [withSword, swordDraw])
  const weapon = { tags: ['Espada'] }

  it('REQ-350: compra no 1º e no 2º turno, nunca no 3º, mesmo reabrindo', async () => {
    const game = setup({ specializations: [swordsman], weapon })
    await game.start()
    const hands = [game.player().hand.length]
    const notices: number[] = []
    for (let turn = 0; turn < 3; turn++) {
      notices.push(activated(await game.attack()).length)
      hands.push(game.player().hand.length)
      game.reopen()
    }

    expect(hands).toEqual([7, 8, 9, 9])
    expect(notices).toEqual([1, 1, 0])
  })

  it('REQ-350: também compra quando o ataque erra', async () => {
    const game = setup({
      specializations: [swordsman],
      weapon,
      player: {
        modifiers: { ...makePlayerState().modifiers, accuracy: -10 },
      },
    })
    await game.start()

    const updates = await game.attack()

    expect(updates).toContainEqual(
      expect.objectContaining({ type: 'combatDamageResolved', hit: false })
    )
    expect(game.player().hand).toHaveLength(8)
  })

  it('REQ-350: o ataque extra do mesmo turno não compra', async () => {
    const game = setup({
      specializations: [swordsman],
      weapon: {
        ...weapon,
        effects: [
          makeEffect({
            cost: [{ kind: 'spendVigor', amount: 1 }],
            activation: [{ kind: 'extraAttack', count: 1 }],
            duration: { kind: 'immediate' },
          }),
        ],
      },
    })
    await game.start()
    await game.accept({
      type: 'activateCombatEffect',
      ...game.turn(),
      effectId: game.effectId(),
    })

    const turnId = game.turn().turnId
    await game.attack()
    expect(game.turn().turnId).toBe(turnId)
    expect(game.player().hand).toHaveLength(8)
    await game.attack()
    expect(game.player().hand).toHaveLength(8)
  })

  it('REQ-350: sem espada, com ela quebrada ou sem a trava, não compra', async () => {
    for (const options of [
      {},
      { weapon: { tags: ['Machado'] } },
      { weapon, player: { brokenEquipment: ['weapon' as const] } },
      { weapon: { ...weapon, peakRequirement: 31 } },
      { weapon, deckLockMet: false },
    ]) {
      const game = setup({ specializations: [swordsman], ...options })
      await game.start()
      await game.attack()
      expect(game.player().hand).toHaveLength(7)
    }
  })

  it('REQ-347: o limite por turno volta no turno seguinte', async () => {
    const everyTurn = {
      ...swordDraw,
      limit: { uses: 1, per: 'combatTurn' as const },
    }
    const game = setup({
      specializations: [spec('swordsman', 'Espadachim', [everyTurn])],
      weapon,
    })
    await game.start()
    for (let turn = 0; turn < 3; turn++) await game.attack()

    expect(game.player().hand).toHaveLength(10)
  })
})

describe('REQ-351: Gladiador', () => {
  const gladiator = spec('gladiator', 'Gladiador', [cycleAttack])

  it('REQ-351: 7, 9, 10, 11, 13 e 13, num status só que cresce', async () => {
    const game = setup({ specializations: [gladiator] })
    await game.start()
    const attacks = [game.modifiers().attack]
    const notices: number[] = []
    const ids = new Set<string>()
    for (let cycle = 0; cycle < 5; cycle++) {
      notices.push(activated(await game.endTurn()).length)
      attacks.push(game.modifiers().attack)
      const { statuses } = game.player()
      expect(statuses).toHaveLength(1)
      ids.add(statuses[0].statusId)
      game.reopen()
    }

    expect(attacks).toEqual([7, 9, 10, 11, 13, 13])
    expect(notices).toEqual([1, 1, 1, 1, 0])
    expect(ids.size).toBe(1)
    expect(game.player().statuses[0]).toMatchObject({
      sourceCardId: null,
      sourceSpecialization: {
        classId: 'warrior',
        specializationId: 'gladiator',
      },
      text: cycleAttack.text,
      activation: [flat('attack', 4)],
    })
  })

  it('REQ-351: removido, recomeça em +1 só com os usos que restam', async () => {
    const game = setup({ specializations: [gladiator] })
    await game.start()
    for (let cycle = 0; cycle < 3; cycle++) await game.endTurn()
    expect(game.modifiers().attack).toBe(11)

    game.clearStatuses()
    const attacks: number[] = [game.modifiers().attack]
    for (let cycle = 0; cycle < 2; cycle++) {
      await game.endTurn()
      attacks.push(game.modifiers().attack)
    }
    expect(attacks).toEqual([7, 9, 9])
  })

  it('REQ-351: o combate seguinte começa sem bônus e com os 4 usos', async () => {
    const game = setup({
      specializations: [gladiator],
      enemy: { health: 1 },
      player: {
        modifiers: { ...makePlayerState().modifiers, accuracy: 1000 },
      },
    })
    await game.start()
    await game.endTurn()
    expect(game.modifiers().attack).toBe(9)
    await game.attack()
    expect(game.party().combatSnapshot().combat).toBeNull()
    expect(game.player().statuses).toEqual([])

    await game.start()
    expect(game.modifiers().attack).toBe(7)
    expect(game.party().combatSnapshot().combat!.effectUsage).toBeUndefined()
  })

  it('REQ-351 e REQ-353: em grupo, cada Gladiador cresce, e a vez da IA não para', async () => {
    const game = setup({ specializations: [gladiator] })
    await game.start()
    game.joinAllies({ specializations: [granted('gladiator')] })

    const updates = await game.endTurn()

    expect(activated(updates)).toHaveLength(2)
    expect(game.party().combatSnapshot().combat!.cycle).toBe(2)
    expect(game.party().triggeredEffectChoice).toBeNull()
    for (const { player } of game.party().members)
      expect(player.statuses).toEqual([
        expect.objectContaining({ activation: [flat('attack', 1)] }),
      ])
    const order = updates.map(({ type }) => type)
    expect(order.lastIndexOf('combatTurnStarted')).toBeGreaterThan(
      order.lastIndexOf('combatEffectActivated')
    )
  })

  const twice = spec('twice', 'Dupla', [cycleAttack, cycleAttack])

  it('REQ-353: em grupo, o ajudante resolve sozinho os dois efeitos dele', async () => {
    const game = setup({
      specializations: [twice],
      player: { specializations: [] },
    })
    await game.start()
    game.joinAllies({ specializations: [granted('twice')] })

    const updates = await game.endTurn()

    expect(activated(updates)).toHaveLength(2)
    expect(game.party().triggeredEffectChoice).toBeNull()
    expect(game.party().combatSnapshot().combat!.cycle).toBe(2)
  })

  it('REQ-353: na vez de campanha do ajudante, a escolha é do jogador que reagiu', async () => {
    const game = setup({ specializations: [twice], allyTurn: true })
    await game.start()
    game.joinAllies({ specializations: [] })
    await game.endTurn()

    const choice = game.party().triggeredEffectChoice!
    expect(choice.memberId).toBe(me)
    await game.accept({
      type: 'resolveTriggeredEffect',
      choiceId: choice.choiceId,
      effectId: choice.effects[0].effectId,
      decision: 'resolve',
    })
    expect(game.party().triggeredEffectChoice).toBeNull()
    expect(game.party().combatSnapshot().combat!.cycle).toBe(2)
    expect(game.player().statuses).toHaveLength(2)
  })

  it('REQ-344: duas resoluções no mesmo fim de ciclo abrem escolha e o ciclo segue', async () => {
    const game = setup({
      specializations: [spec('twice', 'Dupla', [cycleAttack, cycleAttack])],
    })
    await game.start()
    await game.endTurn()
    game.reopen()

    const choice = game.party().triggeredEffectChoice!
    expect(choice.effects).toHaveLength(2)
    await game.accept({
      type: 'resolveTriggeredEffect',
      choiceId: choice.choiceId,
      effectId: choice.effects[0].effectId,
      decision: 'resolve',
    })
    expect(game.party().combatSnapshot().combat).toMatchObject({
      cycle: 2,
      turn: { actorId: me, phase: 'prepare' },
    })
    expect(game.modifiers().attack).toBe(10)
  })
})

const against = (amount: number, ...enemyTypes: TEnemyType[]) =>
  passive([flat('attack', amount)], {
    trigger: { kind: 'whileTargetEnemyType', enemyTypes },
  })
const ability = (
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility => ({
  id: 'strike',
  name: 'Golpe',
  text: 'Golpe.',
  form: 'targeted',
  element: null,
  cost: [],
  power: 0,
  effects: [],
  cooldown: 0,
  timing: 'combat',
  classRestriction: [],
  specializationRestriction: [],
  usesPerTurn: 1,
  target: 'opponent',
  duration: null,
  channel: null,
  amplify: null,
  telegraphed: false,
  ...override,
})
/** Ataque 5 (4 × 1,3) e acerto certo contra Esquiva 0. */
const caster = (override: Partial<TPlayerState['modifiers']> = {}) => ({
  modifiers: { ...makePlayerState().modifiers, attack: 4, ...override },
})
const damages = (updates: readonly TCombatUpdate[]) =>
  updates.flatMap((update) =>
    update.type === 'combatDamageResolved' && update.actorId === me
      ? [update.damage]
      : []
  )
const undead: Partial<TEnemy> = { enemyTypes: ['undead'] }
const beast: Partial<TEnemy> = { enemyTypes: ['beast'] }

describe('REQ-354 a REQ-356: bônus contra um tipo de inimigo', () => {
  const necromancer = spec('necromancer', 'Necromante', [against(3, 'undead')])
  const exorcist = spec('exorcist', 'Exorcista', [
    against(4, 'spirit', 'demon', 'undead'),
  ])

  it('REQ-355: 9 no Morto-vivo e 5 na Fera do mesmo combate', async () => {
    const game = setup({
      specializations: [necromancer],
      player: caster(),
      blocks: [undead, beast],
    })
    await game.start()

    expect(damages(await game.attackAt(0))).toEqual([9])
    expect(damages(await game.attackAt(1))).toEqual([5])
  })

  it.each<[TEnemyType[], number]>([
    [['spirit'], 10],
    [['demon'], 10],
    [['undead'], 10],
    [['undead', 'demon'], 10],
    [['beast'], 5],
  ])('REQ-356: contra %j causa %i', async (enemyTypes, damage) => {
    const game = setup({
      specializations: [exorcist],
      player: caster(),
      blocks: [{ enemyTypes }],
    })
    await game.start()

    expect(damages(await game.attack())).toEqual([damage])
  })

  it('REQ-354: fica fora dos modificadores, da composição e dos status', async () => {
    const game = setup({
      specializations: [necromancer],
      player: caster(),
      blocks: [undead],
    })
    await game.start()

    const { effectiveModifiers, modifierBreakdown, statuses } = game.view()
    expect(effectiveModifiers.attack).toBe(5)
    expect(
      modifierBreakdown.attack.some(({ label }) => label === 'Necromante')
    ).toBe(false)
    expect(statuses).toEqual([])
  })

  it('REQ-354: sem a trava, nada vale', async () => {
    const game = setup({
      specializations: [necromancer],
      deckLockMet: false,
      player: caster(),
      blocks: [undead],
    })
    await game.start()

    expect(damages(await game.attack())).toEqual([5])
  })

  it('REQ-354: na Área, cada alvo usa o próprio valor, com o Poder', async () => {
    const game = setup({
      specializations: [necromancer],
      player: caster(),
      weapon: {
        abilities: [
          ability({ form: 'area', target: 'allOpponents', power: 10 }),
        ],
      },
      blocks: [undead, beast],
    })
    await game.start()

    // (4 + 3 + 10) × 1,3 = 22,1 e (4 + 10) × 1,3 = 18,2; metade em Área.
    expect(damages(await game.useAbility('strike'))).toEqual([11, 9])
  })

  it('REQ-354: o dano de efeito não muda', async () => {
    const game = setup({
      specializations: [necromancer],
      player: caster(),
      weapon: {
        abilities: [
          ability({
            power: null,
            effects: [
              makeEffect({
                cost: [],
                activation: [{ kind: 'effectDamage', amount: 7 }],
              }),
            ],
          }),
        ],
      },
      blocks: [undead],
    })
    await game.start()

    expect(damages(await game.useAbility('strike', 0))).toEqual([7])
  })

  it('REQ-354: vale num equipamento, em Precisão e Perfuração', async () => {
    const game = setup({
      specializations: [],
      player: caster({ accuracy: 0 }),
      weapon: {
        effects: [
          passive(
            [
              {
                kind: 'modifierFlat',
                changes: [
                  { modifier: 'accuracy', amount: 10 },
                  { modifier: 'piercing', amount: 2 },
                ],
              },
            ],
            {
              trigger: { kind: 'whileTargetEnemyType', enemyTypes: ['undead'] },
            }
          ),
        ],
      },
      enemy: {
        modifiers: { ...makeEnemy().modifiers, evasion: 0, defense: 2 },
      },
      blocks: [undead, beast],
    })
    await game.start()

    // Perfuração 2 × 1,3 = 2 anula a Defesa; contra a Fera, Precisão 0 erra.
    expect(damages(await game.attackAt(0))).toEqual([5])
    expect(damages(await game.attackAt(1))).toEqual([0])
  })

  it('REQ-354: a prévia do Reforço inclui o bônus só com o alvo do tipo', async () => {
    const game = setup({
      specializations: [necromancer],
      player: caster(),
      blocks: [undead, beast],
    })
    await game.start()

    expect(game.boostPreview(0).attack).toBe(9)
    expect(game.boostPreview(1).attack).toBe(5)
    expect(game.boostPreview().attack).toBe(5)
    // (4 + 3) × 1,3 × 1,2 = 10,92
    expect(game.boostPreview(0).boostedAttack).toBe(10)
  })

  it('REQ-354: vale para o ajudante que entrou, e a simulação usa o mesmo valor', async () => {
    const game = setup({
      specializations: [necromancer],
      player: { ...caster(), specializations: [] },
      blocks: [undead, beast],
    })
    await game.start()
    game.joinAllies({ ...caster(), specializations: [granted('necromancer')] })

    const { state, fighters } = game.forecast()
    const dealt = (memberId: string, target: number) =>
      combatEstimate(
        { ...state, memberId },
        fighters,
        GAME_CONFIG_DEFAULTS
      )({ targetId: state.enemies[target].id, outgoingOnly: true }).dealt
    expect([dealt(me, 0), dealt('ally-1', 0), dealt('ally-1', 1)]).toEqual([
      5, 9, 5,
    ])
  })
})

const easierEscape = (amount: number) =>
  passive([{ kind: 'fleeTargetModifier', amount }])

describe('REQ-358: Mestre das Sombras', () => {
  const shadow = spec('shadow-master', 'Mestre das Sombras', [
    passive([
      { kind: 'modifierFlat', changes: [{ modifier: 'evasion', amount: 8 }] },
    ]),
    easierEscape(-3),
  ])
  const monk = caster({ evasion: 26 })
  const event = makeRandomEventCard({
    requirements: [{ id: 'gold', text: '10', kind: 'payGold', amount: 10 }],
    goodOutcome: noOutcome,
    badOutcome: noOutcome,
    escapeThreshold: null,
  })

  it('REQ-358: Esquiva 44 com a parcela dele, e 33 sem a trava', async () => {
    const game = setup({ specializations: [shadow], player: monk })
    await game.start()
    expect(game.modifiers().evasion).toBe(44)
    expect(game.breakdown().evasion).toContainEqual({
      label: 'Mestre das Sombras',
      operation: 'add',
      amount: 8,
    })

    const locked = setup({
      specializations: [shadow],
      deckLockMet: false,
      player: monk,
    })
    await locked.start()
    expect(locked.modifiers().evasion).toBe(33)
    expect(locked.escapeThreshold()).toBe(10)
  })

  it('REQ-358: o valor para fugir é 7 em combate e em evento', async () => {
    const combat = setup({ specializations: [shadow] })
    await combat.start()
    expect(combat.escapeThreshold()).toBe(7)

    const encounter = setup({ specializations: [shadow], event })
    await encounter.start()
    expect(encounter.escapeThreshold()).toBe(7)
  })

  it('REQ-358: total 7 falha e 8 foge, com o mesmo custo em Vigor', async () => {
    const outcomes = new Map<number, boolean>()
    for (let seed = 1; seed <= 200 && outcomes.size < 20; seed++) {
      const game = setup({ specializations: [shadow], seed })
      await game.start()
      const attempt = (await game.escape()).find(
        (update) => update.type === 'combatEscapeAttempted'
      )!
      expect(attempt).toMatchObject({ threshold: 7, vigorSpent: 6 })
      outcomes.set(attempt.total!, attempt.succeeded)
    }
    expect(outcomes.get(7)).toBe(false)
    expect(outcomes.get(8)).toBe(true)
  })

  it('REQ-358: "Sem fuga" continua valendo', async () => {
    const game = setup({ specializations: [shadow], noEscape: true })
    await game.start()

    await expect(game.escape()).rejects.toThrow('escapeForbidden')
  })

  it('REQ-358: um valor fixo ativo troca o resultado depois do passivo', async () => {
    const game = setup({
      specializations: [shadow],
      player: {
        statuses: [
          {
            statusId: 'fixed',
            sourceCardId: 'fixture.sword',
            effectIndex: 0,
            text: 'Fugir pede 5.',
            mark: 'buff',
            activation: [{ kind: 'fleeTargetOverride', value: 5 }],
            duration: { kind: 'infinite' },
            remaining: null,
          },
        ],
      },
    })
    await game.start()

    expect(game.escapeThreshold()).toBe(5)
  })

  it('REQ-360: no equipamento em uso, soma com o da especialização; quebrado, não', async () => {
    const weapon = { effects: [easierEscape(3)] }
    const game = setup({ specializations: [shadow], weapon })
    await game.start()
    expect(game.escapeThreshold()).toBe(10)

    const broken = setup({
      specializations: [shadow],
      weapon,
      player: { brokenEquipment: ['weapon'] },
    })
    await broken.start()
    expect(broken.escapeThreshold()).toBe(7)
  })
})

describe('REQ-357: Elementalista', () => {
  const stronger = (percent: number) =>
    passive([{ kind: 'elementalAdvantageOverride', percent }])
  const elementalist = spec('elementalist', 'Elementalista', [stronger(50)])
  /** 20 de dano antes do elemento: Ataque 0 e efeito, ou (0 + 16) × 1,3 = 20. */
  const burn = async (
    element: TEnemy['element'],
    options: Partial<TSetup> & { byEffect?: boolean } = {}
  ) => {
    const { byEffect, weapon, ...rest } = options
    const game = setup({
      specializations: [elementalist],
      player: caster({ attack: 0 }),
      enemy: { element },
      ...rest,
      weapon: {
        abilities: [
          ability({
            element: 'fire',
            power: byEffect ? null : 16,
            effects: byEffect
              ? [
                  makeEffect({
                    cost: [],
                    activation: [{ kind: 'effectDamage', amount: 20 }],
                  }),
                ]
              : [],
          }),
        ],
        ...weapon,
      },
    })
    await game.start()
    const { state, fighters } = game.forecast()
    const { dealt } = combatEstimate(
      state,
      fighters,
      GAME_CONFIG_DEFAULTS
    )({
      targetId: state.enemies[0].id,
      element: 'fire',
      amounts: [20],
      outgoingOnly: true,
    })
    const [damage] = damages(await game.useAbility('strike', 0))
    // A simulação da IA chega ao mesmo dano.
    expect(dealt).toBe(damage)
    return damage
  }

  it('REQ-357: 30 com vantagem, 20 neutro e 15 com desvantagem', async () => {
    expect(await burn('frost')).toBe(30)
    expect(await burn('electric')).toBe(20)
    expect(await burn('water')).toBe(15)
  })

  it('REQ-357: vale no dano de efeito e some sem a trava', async () => {
    expect(await burn('frost', { byEffect: true })).toBe(30)
    expect(await burn('frost', { deckLockMet: false })).toBe(25)
  })

  it('REQ-357: entre passivos e status, vale o maior', async () => {
    const equipped = (percent: number) => ({
      weapon: { effects: [stronger(percent)] },
    })
    expect(await burn('frost', equipped(75))).toBe(35)
    expect(await burn('frost', equipped(10))).toBe(30)

    const status = (statusId: string, percent: number) => ({
      statusId,
      sourceCardId: 'fixture.sword',
      effectIndex: 0,
      text: 'Vantagem.',
      mark: 'buff' as const,
      activation: [{ kind: 'elementalAdvantageOverride' as const, percent }],
      duration: { kind: 'infinite' as const },
      remaining: null,
    })
    expect(
      await burn('frost', {
        player: {
          ...caster({ attack: 0 }),
          statuses: [status('high', 100), status('low', 10)],
        },
      })
    ).toBe(40)
  })

  it('REQ-357: o bônus de elemento do equipamento continua somando', async () => {
    expect(
      await burn('frost', {
        player: {
          ...caster({ attack: 0 }),
          equipmentStates: {
            weapon: {
              refinement: 0,
              enchantments: [
                {
                  enchantment: {
                    id: 'ember',
                    name: 'Brasa',
                    kind: 'element',
                    element: 'fire',
                    bonusPercent: 10,
                    materials: [],
                  },
                  zoneId: 'fixture.gray-harbor',
                  slotIndex: null,
                },
              ],
              repairMarks: 0,
              primaryModifierIndex: 0,
              realigned: false,
            },
          },
        },
      })
    ).toBe(32)
  })
})

const vigorOnDefeat = makeEffect({
  text: 'Restaure 5 de Vigor.',
  cost: [],
  trigger: { kind: 'onEnemyDefeated', count: 1, distinct: false },
  activation: [{ kind: 'restoreVigor', amount: 5 }],
})
const celestialHeal = makeEffect({
  text: 'Cure 3 de vida.',
  cost: [],
  trigger: { kind: 'onElementAbilityDamage', element: 'celestial' },
  activation: [{ kind: 'heal', amount: 3 }],
})
const specialized = (updates: readonly TCombatUpdate[]) =>
  updates.filter(
    (update) =>
      update.type === 'combatEffectActivated' && update.cardId === null
  )

describe('REQ-355: Vigor do Necromante', () => {
  const necromancer = spec('necromancer', 'Necromante', [vigorOnDefeat])
  const weak = { health: 1 }
  const sweep = {
    abilities: [ability({ form: 'area', target: 'allOpponents', power: 10 })],
  }

  it.each([
    [20, 25],
    [28, 30],
  ])('REQ-355: Vigor %i vai a %i, com o aviso', async (vigor, expected) => {
    const game = setup({
      specializations: [necromancer],
      player: { ...caster(), vigor },
      enemy: weak,
      enemies: 2,
    })
    await game.start()

    const updates = await game.attack()

    expect(game.player().vigor).toBe(expected)
    expect(specialized(updates)).toEqual([
      expect.objectContaining({ actorId: me, targetIds: [me] }),
    ])
  })

  it('REQ-355: uma Área que derrota três restaura uma vez', async () => {
    const game = setup({
      specializations: [necromancer],
      player: { ...caster(), vigor: 20 },
      weapon: sweep,
      enemy: weak,
      blocks: [{}, {}, {}, { health: 500 }],
    })
    await game.start()
    await game.useAbility('strike')

    expect(game.enemies().filter(({ health }) => health === 0)).toHaveLength(3)
    expect(game.player().vigor).toBe(25)
  })

  it('REQ-355: vale no golpe que encerra o combate, básico ou de habilidade', async () => {
    for (const finish of ['attack', 'ability'] as const) {
      const game = setup({
        specializations: [necromancer],
        player: { ...caster(), vigor: 20 },
        weapon: sweep,
        enemy: weak,
        enemies: finish === 'attack' ? 1 : 3,
      })
      await game.start()
      await (finish === 'attack' ? game.attack() : game.useAbility('strike'))

      expect(game.party().combatSnapshot().combat).toBeNull()
      expect(game.player().vigor).toBe(25)
    }
  })

  it('REQ-355: a derrota causada por um aliado não restaura', async () => {
    const game = setup({
      specializations: [necromancer],
      player: { ...caster(), vigor: 20, specializations: [] },
      // O ajudante joga em seguida e não derrota o segundo.
      blocks: [weak, { health: 500 }],
    })
    await game.start()
    game.joinAllies({
      vigor: 20,
      specializations: [granted('necromancer')],
    })
    const updates = await game.attack()

    expect(game.enemies().some(({ health }) => health === 0)).toBe(true)
    expect(specialized(updates)).toEqual([])
    expect(game.party().members[1].player.vigor).toBe(20)
  })
})

describe('REQ-359: Celestial', () => {
  const celestial = spec('celestial', 'Celestial', [celestialHeal])
  const effectDamage = (amount: number) =>
    makeEffect({ cost: [], activation: [{ kind: 'effectDamage', amount }] })
  const cast = async (
    override: Partial<TExecutableAbility>,
    options: Partial<TSetup> = {}
  ) => {
    const game = setup({
      specializations: [celestial],
      enemies: 3,
      ...options,
      player: { ...caster(), health: 20, ...options.player },
      weapon: {
        abilities: [ability({ element: 'celestial', ...override })],
      },
    })
    await game.start()
    const self = ['self', 'allOpponents'].includes(override.target ?? '')
    const updates = await game.useAbility('strike', self ? undefined : 0)
    return { game, updates, health: game.player().health }
  }

  it('REQ-359: cura 3 ao tirar vida, com o aviso e a mudança de vida', async () => {
    const { health, updates } = await cast({})

    expect(health).toBe(23)
    expect(specialized(updates)).toHaveLength(1)
    expect(updates).toContainEqual(
      expect.objectContaining({
        type: 'combatHealthChanged',
        targetId: me,
        amount: 3,
        targetHealth: 23,
      })
    )
  })

  it('REQ-359: uma vez por uso, mesmo com vários alvos', async () => {
    const area = { form: 'area', target: 'allOpponents', power: 10 } as const
    expect((await cast(area)).health).toBe(23)
  })

  it('REQ-359: o dano de efeito aplicado no uso também cura', async () => {
    expect(
      (await cast({ power: null, effects: [effectDamage(4)] })).health
    ).toBe(23)
  })

  it('REQ-359: não passa da vida máxima', async () => {
    expect((await cast({}, { player: { health: 25 } })).health).toBe(26)
  })

  it('REQ-359: erro, dano 0, sem dano, outro elemento e sem a trava não curam', async () => {
    const results = [
      await cast({}, { player: caster({ accuracy: 0 }) }),
      await cast({}, { player: caster({ attack: 0 }) }),
      await cast({ power: null, effects: [] }),
      await cast({ target: 'self', power: null, effects: [] }),
      await cast({ element: 'fire' }),
      await cast({ element: null }),
      await cast({}, { deckLockMet: false }),
    ]
    expect(results.map(({ health }) => health)).toEqual(Array(7).fill(20))
    expect(results.flatMap(({ updates }) => specialized(updates))).toEqual([])
  })

  it('REQ-359: vale o elemento que a habilidade tem ao resolver', async () => {
    const changed = (element: 'celestial' | 'fire') => ({
      player: {
        statuses: [
          {
            statusId: 'element',
            sourceCardId: 'fixture.sword',
            effectIndex: 0,
            text: 'Troca o elemento.',
            mark: 'buff' as const,
            activation: [
              { kind: 'changeNextAbilityElement' as const, element },
            ],
            duration: { kind: 'infinite' as const },
            remaining: null,
          },
        ],
      },
    })
    expect((await cast({ element: 'fire' }, changed('celestial'))).health).toBe(
      23
    )
    expect((await cast({}, changed('fire'))).health).toBe(20)
  })

  it('REQ-359: o ataque básico não cura', async () => {
    const game = setup({
      specializations: [celestial],
      player: { ...caster(), health: 20 },
    })
    await game.start()
    await game.attack()

    expect(game.player().health).toBe(20)
  })
})

const minstrel = spec('minstrel', 'Menestrel', [
  passive([
    {
      kind: 'combatAuraFlat',
      changes: [
        { modifier: 'attack', amount: 1 },
        { modifier: 'celerity', amount: 3 },
      ],
    },
  ]),
])
const bardic = {
  modifiers: { ...makePlayerState().modifiers, attack: 4, celerity: 11 },
}

describe('REQ-362: Menestrel', () => {
  it('REQ-362: 5 e 14 fora de combate, 6 e 18 em combate, com as parcelas', async () => {
    const game = setup({ specializations: [minstrel], player: bardic })
    expect(game.view().effectiveModifiers).toMatchObject({
      attack: 5,
      celerity: 14,
    })

    await game.start()

    expect(game.modifiers()).toMatchObject({ attack: 6, celerity: 18 })
    const { attack, celerity } = game.view().modifierBreakdown
    expect(attack).toContainEqual({
      label: 'Menestrel',
      operation: 'add',
      amount: 1,
    })
    expect(celerity).toContainEqual({
      label: 'Menestrel',
      operation: 'add',
      amount: 3,
    })
  })

  it('REQ-362: em grupo o aliado recebe, e dois Menestréis não somam', async () => {
    const game = setup({ specializations: [minstrel], player: bardic })
    await game.start()
    game.joinAllies({
      ...bardic,
      specializations: [granted('minstrel')],
    })

    const ally = game.view(1)
    expect(ally.effectiveModifiers).toMatchObject({ attack: 6, celerity: 18 })
    expect(
      ally.modifierBreakdown.celerity.filter(
        ({ label }) => label === 'Menestrel'
      )
    ).toHaveLength(1)
  })

  it('REQ-362: a aura já vale na ordem do primeiro ciclo', async () => {
    const first = async (deckLockMet: boolean) => {
      const game = setup({
        specializations: [minstrel],
        deckLockMet,
        player: bardic,
        enemy: { modifiers: { ...makeEnemy().modifiers, celerity: 16 } },
      })
      await game.start()
      return game.party().combatSnapshot().combat!.order[0]
    }
    expect(await first(true)).toBe(me)
    expect(await first(false)).not.toBe(me)
  })
})

const emptyHand = passive([flat('defense', 3)], {
  trigger: { kind: 'whileHandCount', count: 0, op: 'eq' },
})
const lightPack = (distinct = false) =>
  passive(
    [{ kind: 'modifierFlat', changes: [{ modifier: 'evasion', amount: 6 }] }],
    {
      trigger: {
        kind: 'whileInventoryResourceCount',
        count: 2,
        op: 'lte',
        distinct,
      },
    }
  )
const ascetic = spec('ascetic', 'Asceta', [emptyHand, lightPack()])

describe('REQ-365: Asceta', () => {
  const monastic = (override: Partial<TPlayerState> = {}) => ({
    modifiers: { ...makePlayerState().modifiers, defense: 2, evasion: 26 },
    ...override,
  })
  const slots = (...quantities: number[]) =>
    quantities.map((quantity, index) => ({
      cardId: `fixture.item-${index}`,
      quantity,
    }))

  it.each([
    [0, 6],
    [1, 2],
  ])(
    'REQ-365: com %i cartas na mão, Defesa %i dentro e fora de combate',
    async (count, defense) => {
      const game = setup({
        specializations: [ascetic],
        player: monastic({ hand: Array<string>(count).fill(strength.id) }),
      })
      expect(game.view().effectiveModifiers.defense).toBe(defense)

      await game.start()
      expect(game.modifiers().defense).toBe(defense)
      expect(
        game
          .view()
          .modifierBreakdown.defense.filter(({ label }) => label === 'Asceta')
      ).toEqual(count ? [] : [{ label: 'Asceta', operation: 'add', amount: 3 }])
    }
  )

  it.each([
    [[], 41],
    [[1, 1], 41],
    [[2], 41],
    [[3], 33],
    [[1, 1, 1], 33],
  ])(
    'REQ-365: inventário com as quantidades %j dá Esquiva %i',
    async (quantities, evasion) => {
      const game = setup({
        specializations: [ascetic],
        player: monastic({ inventory: slots(...quantities) }),
      })
      expect(game.view().effectiveModifiers.evasion).toBe(evasion)

      await game.start()
      expect(game.modifiers().evasion).toBe(evasion)
    }
  )

  it('REQ-365: `distinct` conta cartas diferentes, e o inventário da montaria não conta', () => {
    const evasion = (distinct: boolean) => {
      const player = makePlayerState({
        ...monastic({ inventory: slots(3), peak: 30 }),
        mount: {
          cardId: 'fixture.plow-horse',
          inventory: slots(1, 1, 1),
          tcgFolder: [],
        },
      })
      return effectiveModifiers({
        ...player,
        equipment: [],
        mountCard: makeMountCard({ effects: [lightPack(distinct)] }),
      }).evasion
    }
    expect(evasion(true)).toBe(41)
    expect(evasion(false)).toBe(33)
  })

  it('REQ-369: na montaria e no equipamento, a condição da mão também vale', () => {
    const defense = (hand: string[]) =>
      effectiveModifiers({
        ...makePlayerState({ ...monastic({ hand }), peak: 30 }),
        equipment: [
          makeEquipmentCard({
            modifiers: [],
            peakRequirement: null,
            effects: [emptyHand],
          }),
        ],
        mountCard: makeMountCard({ effects: [emptyHand] }),
      }).defense
    // (2 + 3 + 3) × 1,3 = 10,4
    expect(defense([])).toBe(10)
    expect(defense([strength.id])).toBe(2)
  })

  it('REQ-369: a condição da mão vale na aura, e não em ativação sem suporte', async () => {
    const game = setup({
      specializations: [
        spec('empty', 'Vazio', [
          { ...aura(2), trigger: emptyHand.trigger },
          { ...easierEscape(-3), trigger: emptyHand.trigger },
        ]),
      ],
      player: { hand: [] },
    })
    await game.start()

    expect(game.modifiers().defense).toBe(9)
    expect(game.escapeThreshold()).toBe(10)
  })
})

const onlyAttack = (amount: number, trigger: TEffect['trigger']) =>
  passive([flat('attack', amount)], { trigger })
const hunter = spec('hunter', 'Caçador', [
  against(3, 'beast'),
  onlyAttack(2, { kind: 'whileTargetHealthPercent', percent: 50, op: 'lte' }),
])
const assassin = spec('assassin', 'Assassino', [
  onlyAttack(8, { kind: 'whileFirstStrike' }),
])
/** Ataque 6 (5 × 1,3). */
const striker = caster({ attack: 5 })
const instant = (activation: TEffect['activation'][number]) =>
  makeEffect({ cost: [], activation: [activation] })
/** Fere todos os alvos sem contar como ataque. */
const wound = (amount: number) =>
  ability({
    id: 'wound',
    power: null,
    target: 'allOpponents',
    form: 'area',
    effects: [instant({ kind: 'effectDamage', amount })],
  })

describe('REQ-363: bônus pela vida do alvo', () => {
  it('REQ-363: 10 na Fera, 9 com metade da vida, 13 com as duas e 6 sem nenhuma', async () => {
    const blocks = [beast, undead]
    const healthy = setup({
      specializations: [hunter],
      player: striker,
      blocks,
    })
    await healthy.start()
    expect(damages(await healthy.attackAt(0))).toEqual([10])
    expect(damages(await healthy.attackAt(1))).toEqual([6])

    const hurt = setup({
      specializations: [hunter],
      player: striker,
      weapon: { abilities: [wound(250)] },
      blocks,
    })
    await hurt.start()
    await hurt.useAbility('wound')
    expect(damages(await hurt.attackAt(0))).toEqual([13])
    expect(damages(await hurt.attackAt(1))).toEqual([9])
  })

  it('REQ-363: vale na metade exata, não acima, e mede antes do golpe', async () => {
    const hit = async (health: number, amount: number) => {
      const game = setup({
        specializations: [hunter],
        player: striker,
        weapon: { abilities: [wound(amount)] },
        blocks: [{ ...undead, health }],
      })
      await game.start()
      await game.useAbility('wound')
      return damages(await game.attack())
    }
    expect(await hit(101, 50)).toEqual([6])
    expect(await hit(101, 51)).toEqual([9])
    expect(await hit(100, 50)).toEqual([9])
  })

  it('REQ-363: na Área cada alvo usa a própria vida, e a prévia segue o alvo', async () => {
    const game = setup({
      specializations: [hunter],
      player: striker,
      weapon: {
        abilities: [
          ability({ form: 'area', target: 'allOpponents', power: 10 }),
          ability({
            id: 'jab',
            power: null,
            effects: [instant({ kind: 'effectDamage', amount: 300 })],
          }),
        ],
      },
      blocks: [undead, undead],
    })
    await game.start()
    await game.useAbility('jab', 0)

    expect(game.boostPreview(0).attack).toBe(9)
    expect(game.boostPreview(1).attack).toBe(6)
    expect(game.boostPreview().attack).toBe(6)
    // (5 + 2 + 10) × 1,3 = 22,1 e (5 + 10) × 1,3 = 19,5; metade em Área.
    expect(damages(await game.useAbility('strike'))).toEqual([11, 9])
  })
})

describe('REQ-364: primeiro ataque', () => {
  const stun = ability({
    id: 'stun',
    form: 'area',
    target: 'allOpponents',
    power: null,
    effects: [instant({ kind: 'skipEnemyTurn', count: 1 })],
  })
  const start = async (options: Partial<TSetup> = {}) => {
    const game = setup({
      specializations: [assassin],
      player: striker,
      ...options,
    })
    await game.start()
    return game
  }
  const hit = async (game: Awaited<ReturnType<typeof start>>, target = 0) =>
    damages(await game.attackAt(target))

  it('REQ-364: 16 no primeiro ataque e 6 no seguinte, mesmo em outro alvo', async () => {
    const game = await start({ enemies: 2 })

    expect(game.boostPreview(0).attack).toBe(16)
    expect(game.boostPreview().attack).toBe(6)
    expect(game.view().effectiveModifiers.attack).toBe(6)
    expect(await hit(game)).toEqual([16])
    expect(game.boostPreview(1).attack).toBe(6)
    expect(await hit(game, 1)).toEqual([6])
  })

  it('REQ-364: 6 contra quem já agiu, e 16 contra quem ainda não', async () => {
    const blocks = [
      {
        modifiers: { ...makeEnemy().modifiers, defense: 0, celerity: 50 },
      },
      {},
    ]
    expect(await hit(await start({ blocks }), 0)).toEqual([6])
    expect(await hit(await start({ blocks }), 1)).toEqual([16])
  })

  it('REQ-364: errar gasta o bônus, mesmo que o alvo ainda não tenha agido', async () => {
    const game = await start({
      player: caster({ attack: 5, accuracy: 0 }),
      weapon: { abilities: [stun] },
    })
    await game.useAbility('stun')
    expect(await hit(game)).toEqual([0])
    expect(game.boostPreview(0).attack).toBe(6)
  })

  it('REQ-364: habilidade com Poder usa e gasta; sem Poder, não gasta', async () => {
    const powered = await start({
      weapon: {
        abilities: [
          ability({ form: 'area', target: 'allOpponents', power: 10 }),
        ],
      },
      enemies: 2,
    })
    // (5 + 8 + 10) × 1,3 = 29,9; metade em Área, nos dois alvos.
    expect(damages(await powered.useAbility('strike'))).toEqual([14, 14])
    expect(await hit(powered)).toEqual([6])

    const plain = await start({ weapon: { abilities: [wound(1)] } })
    await plain.useAbility('wound')
    expect(await hit(plain)).toEqual([16])
  })

  it('REQ-364: perder o turno não é agir; o ataque livre é', async () => {
    const game = await start({ weapon: { abilities: [stun] } })
    await game.useAbility('stun')
    await game.endTurn()
    expect(await hit(game)).toEqual([16])

    const fled = await start({
      weapon: { abilities: [stun] },
      escapeThreshold: 20,
    })
    await fled.useAbility('stun')
    await fled.escape()
    expect(await hit(fled)).toEqual([6])
  })

  it('REQ-364: resiste a reabrir a sessão', async () => {
    const game = await start()
    game.reopen()
    expect(await hit(game)).toEqual([16])
    game.reopen()
    expect(await hit(game)).toEqual([6])
  })

  it('REQ-364: o combate seguinte começa de novo', async () => {
    const game = await start({ blocks: [{ health: 10 }] })
    expect(await hit(game)).toEqual([16])

    // O Pico foi a 31 com a vitória: (5 + 8) × 1,31 = 17,03.
    await game.start()
    expect(await hit(game)).toEqual([17])
  })

  it('REQ-364: combate salvo antes do registro conta como já feito', async () => {
    const game = await start()
    delete (game.party().combatSnapshot().combat as { struck?: unknown }).struck
    game.reopen()

    expect(await hit(game)).toEqual([6])
  })

  it('REQ-364: em grupo cada um tem o seu, e a simulação usa o mesmo valor', async () => {
    const game = await start()
    game.joinAllies({ ...striker, specializations: [granted('assassin')] })
    const dealt = (memberId: string) => {
      const { state, fighters } = game.forecast()
      return combatEstimate(
        { ...state, memberId },
        fighters,
        GAME_CONFIG_DEFAULTS
      )({ targetId: state.enemies[0].id, outgoingOnly: true }).dealt
    }
    expect([dealt(me), dealt('ally-1')]).toEqual([16, 16])
    // O ajudante ataca em seguida, ainda antes do inimigo.
    const updates = await game.attack()
    expect(
      updates.flatMap((update) =>
        update.type === 'combatDamageResolved'
          ? [[update.actorId, update.damage]]
          : []
      )
    ).toEqual(
      expect.arrayContaining([
        [me, 16],
        ['ally-1', 16],
      ])
    )
    expect([dealt(me), dealt('ally-1')]).toEqual([6, 6])
  })

  it('REQ-369: a condição vale num equipamento', async () => {
    const game = await start({
      specializations: [],
      weapon: { effects: assassin.effects },
    })
    expect(await hit(game)).toEqual([16])
  })
})

const martialMaster = spec('martial-master', 'Mestre Marcial', [
  passive([{ kind: 'extraAttack', count: 1 }], {
    trigger: { kind: 'whileSlotEmpty', slots: ['weapon'] },
  }),
])

describe('REQ-366: ataque a mais', () => {
  const start = async (options: Partial<TSetup> = {}) => {
    const game = setup({
      specializations: [martialMaster],
      player: caster(),
      ...options,
    })
    await game.start()
    return game
  }
  type Game = Awaited<ReturnType<typeof start>>
  const left = (game: Game) =>
    game.party().combatSnapshot().combat!.turn.attacksRemaining

  it('REQ-366: o turno começa com 2, e o 1º ataque deixa 1 no mesmo turno', async () => {
    const game = await start()
    expect(left(game)).toBe(2)

    const { turnId } = game.turn()
    await game.attack()
    game.reopen()
    expect(game.turn().turnId).toBe(turnId)
    expect(left(game)).toBe(1)

    await game.attack()
    expect(game.turn().turnId).not.toBe(turnId)
    expect(left(game)).toBe(2)
  })

  it('REQ-366: também quando o inimigo começa', async () => {
    const game = await start({
      enemy: { modifiers: { ...makeEnemy().modifiers, celerity: 50 } },
    })
    expect(left(game)).toBe(2)
  })

  it('REQ-366: a arma ocupa o slot mesmo quebrada ou sem o Pico', async () => {
    expect(left(await start({ weapon: {} }))).toBe(1)
    expect(
      left(await start({ weapon: {}, player: { brokenEquipment: ['weapon'] } }))
    ).toBe(1)
    expect(left(await start({ weapon: { peakRequirement: 31 } }))).toBe(1)
    expect(left(await start({ deckLockMet: false }))).toBe(1)
  })

  it('REQ-366: os dois ataques aceitam Reforço', async () => {
    const game = await start()
    const boosted = async () =>
      (
        await game.accept({
          type: 'combatAttack',
          ...game.turn(),
          targetId: game.enemies()[0].id,
          boostCopyIds: [game.boostable()[0].copyId],
        })
      ).filter(({ type }) => type === 'combatAttackBoosted')

    expect(await boosted()).toHaveLength(1)
    expect(await boosted()).toHaveLength(1)
  })

  it('REQ-366: encerrar antes do 2º ataque é aceito, e a fuga que falha tira os dois', async () => {
    const ended = await start()
    await ended.attack()
    expect(damages(await ended.endTurn())).toEqual([])
    expect(left(ended)).toBe(2)

    const fled = await start({ escapeThreshold: 20 })
    const { turnId } = fled.turn()
    await fled.escape()
    expect(fled.turn().turnId).not.toBe(turnId)
  })

  it('REQ-366: a condição é a do começo do turno, e os ataques somam', async () => {
    const fury = spec('fury', 'Fúria', [
      passive([{ kind: 'extraAttack', count: 2 }], {
        trigger: { kind: 'whileHealthPercent', percent: 50, op: 'lte' },
      }),
    ])
    const game = await start({
      specializations: [martialMaster, fury],
      player: { ...caster(), health: 13 },
    })
    expect(left(game)).toBe(4)
  })

  it('REQ-366 e REQ-370: o ajudante faz os dois ataques, e a simulação conta os dois', async () => {
    const game = await start({ player: { ...caster(), specializations: [] } })
    game.joinAllies({
      ...caster(),
      specializations: [granted('martial-master')],
    })
    const { state, fighters } = game.forecast()
    const dealt = (memberId: string) =>
      combatEstimate(
        { ...state, memberId },
        fighters,
        GAME_CONFIG_DEFAULTS
      )({ targetId: state.enemies[0].id, outgoingOnly: true }).dealt
    expect([dealt(me), dealt('ally-1')]).toEqual([5, 10])

    const updates = await game.attack()
    expect(
      updates.filter(
        (update) =>
          update.type === 'combatDamageResolved' && update.actorId === 'ally-1'
      )
    ).toHaveLength(2)
  })

  it('REQ-369: o slot vazio também condiciona um modificador, na ficha e no combate', async () => {
    const bare = spec('bare', 'Mãos Nuas', [
      passive([flat('defense', 2)], {
        trigger: { kind: 'whileSlotEmpty', slots: ['weapon', 'shield'] },
      }),
    ])
    const free = setup({ specializations: [bare] })
    expect(free.view().effectiveModifiers.defense).toBe(9)
    await free.start()
    expect(free.modifiers().defense).toBe(9)

    const armed = setup({
      specializations: [bare],
      weapon: {},
      player: { brokenEquipment: ['weapon'] },
    })
    expect(armed.view().effectiveModifiers.defense).toBe(6)
  })
})

const bloodPrice = makeEffect({
  text: '+2 de Ataque.',
  cost: [],
  trigger: { kind: 'onLifeCostPaid' },
  activation: [flat('attack', 2)],
  duration: { kind: 'untilNextCombatEnd' },
  mark: 'buff',
  limit: { uses: 3, per: 'combat' },
})

describe('REQ-367: custo pago com vida', () => {
  const demonologist = spec('demonologist', 'Demonologista', [bloodPrice])
  const life = (amount: number) => ({ kind: 'donateLife', amount }) as const
  const rite = (override: Partial<TExecutableAbility> = {}) =>
    ability({
      id: 'rite',
      target: 'self',
      power: null,
      cost: [life(1)],
      usesPerTurn: 9,
      ...override,
    })
  const start = async (
    abilities: TExecutableAbility[],
    options: Partial<TSetup> = {}
  ) => {
    const game = setup({
      specializations: [demonologist],
      player: striker,
      ...options,
      weapon: { abilities, ...options.weapon },
    })
    await game.start()
    return game
  }

  it('REQ-367: 6, 9, 11, 14 e 14, num status só, com um aviso por uso', async () => {
    const game = await start([rite()])
    const attacks = [game.modifiers().attack]
    const notices: number[] = []
    for (let use = 0; use < 4; use++) {
      notices.push(specialized(await game.useAbility('rite')).length)
      attacks.push(game.modifiers().attack)
      game.reopen()
    }

    expect(attacks).toEqual([6, 9, 11, 14, 14])
    expect(notices).toEqual([1, 1, 1, 0])
    expect(game.player().statuses).toHaveLength(1)
  })

  it('REQ-367: a habilidade que pagou não recebe; o ataque seguinte, sim', async () => {
    const game = await start([ability({ cost: [life(2)], power: 10 })])

    // (5 + 10) × 1,3 = 19,5
    expect(damages(await game.useAbility('strike', 0))).toEqual([19])
    expect(damages(await game.attack())).toEqual([9])
  })

  it('REQ-367: o custo de uma ativação e o do Amplificar contam, uma vez por uso', async () => {
    const amplified = rite({
      amplify: {
        unitCost: [life(1)],
        maxUnits: 3,
        powerPerUnit: 0,
        effectsPerUnit: [],
        text: 'Doe 1 de vida.',
      },
      cost: [],
    })
    const game = await start([amplified])
    await game.useAbility('rite')
    expect(game.modifiers().attack).toBe(6)
    await game.accept({
      type: 'useAbility',
      ...game.turn(),
      abilityId: 'rite',
      equipmentSlot: 'weapon',
      amplify: { units: 3 },
    })
    expect(game.modifiers().attack).toBe(9)

    const inner = await start([
      rite({
        cost: [life(1)],
        effects: [
          makeEffect({
            cost: [life(1)],
            activation: [{ kind: 'gainGold', amount: 1 }],
          }),
        ],
      }),
    ])
    await inner.useAbility('rite')
    expect(inner.modifiers().attack).toBe(9)
  })

  it('REQ-367: conta o efeito ativado e o efeito com gatilho pagos com vida', async () => {
    const pay = (trigger: TEffect['trigger']) =>
      makeEffect({
        trigger,
        cost: [life(1)],
        activation: [{ kind: 'gainGold', amount: 1 }],
      })
    const active = await start([], { weapon: { effects: [pay(null)] } })
    await active.accept({
      type: 'activateCombatEffect',
      ...active.turn(),
      effectId: active.effectId(),
    })
    expect(active.modifiers().attack).toBe(9)

    const triggered = await start([], {
      weapon: {
        effects: [pay({ kind: 'onBasicAttack', tags: [], firstOfTurn: false })],
      },
    })
    await triggered.attack()
    const choice = triggered.party().triggeredEffectChoice!
    await triggered.accept({
      type: 'resolveTriggeredEffect',
      choiceId: choice.choiceId,
      effectId: choice.effects[0].effectId,
      decision: 'pay',
    })
    expect(triggered.modifiers().attack).toBe(9)
  })

  it('REQ-367: outro custo, perder vida e dano recebido não contam', async () => {
    const game = await start([
      rite({ id: 'vigor', cost: [{ kind: 'spendVigor', amount: 1 }] }),
      rite({ id: 'nothing', cost: [life(0)] }),
      rite({
        id: 'loss',
        cost: [],
        effects: [
          makeEffect({
            cost: [],
            activation: [{ kind: 'loseLife', amount: 2 }],
          }),
        ],
      }),
    ])
    for (const id of ['vigor', 'nothing', 'loss']) await game.useAbility(id)
    expect(game.player().health).toBe(24)
    expect(game.modifiers().attack).toBe(6)
  })

  it('REQ-367: o combate seguinte começa sem o bônus e com os 3 usos', async () => {
    const game = await start([rite()], { enemy: { health: 1 } })
    await game.useAbility('rite')
    await game.attack()
    expect(game.player().statuses).toEqual([])

    await game.start()
    for (let use = 0; use < 3; use++) await game.useAbility('rite')
    // (5 + 6) × 1,31
    expect(game.modifiers().attack).toBe(14)
  })

  it('REQ-367: se o custo derrubar o jogador, nada resolve', async () => {
    const game = await start([rite({ cost: [life(1)] })], {
      player: { ...striker, health: 1 },
    })
    expect(specialized(await game.useAbility('rite'))).toEqual([])
  })
})

const enemyAura = (amount: number) =>
  passive([
    { kind: 'enemyAuraFlat', changes: [{ modifier: 'accuracy', amount }] },
  ])
const illusionist = spec('illusionist', 'Ilusionista', [
  enemyAura(-4),
  easierEscape(-3),
])

describe('REQ-368: redução nos inimigos', () => {
  const accurate = (accuracy: number): Partial<TEnemy> => ({
    modifiers: { ...makeEnemy().modifiers, accuracy, celerity: 0 },
  })
  type Game = ReturnType<typeof setup>
  const accuracies = (game: Game) =>
    game.enemies().map(({ effectiveModifiers }) => effectiveModifiers.accuracy)

  it('REQ-368: todos perdem 4, com mínimo 0, sem status e mesmo reabrindo', async () => {
    const game = setup({
      specializations: [illusionist],
      blocks: [accurate(12), accurate(3)],
    })
    await game.start()
    expect(accuracies(game)).toEqual([8, 0])
    expect(game.enemies().flatMap(({ statuses }) => statuses)).toEqual([])
    expect(game.escapeThreshold()).toBe(7)

    game.reopen()
    await game.endTurn()
    expect(accuracies(game)).toEqual([8, 0])
  })

  it('REQ-368: sem a trava, nada muda', async () => {
    const game = setup({
      specializations: [illusionist],
      deckLockMet: false,
      enemy: accurate(12),
    })
    await game.start()
    expect(accuracies(game)).toEqual([12])
  })

  it('REQ-368: a redução de Celeridade já vale na primeira ordem', async () => {
    const slow = spec('slow', 'Lentidão', [
      passive([
        {
          kind: 'enemyAuraFlat',
          changes: [{ modifier: 'celerity', amount: -20 }],
        },
      ]),
    ])
    const enemy = {
      modifiers: { ...makeEnemy().modifiers, attack: 0, celerity: 25 },
    }
    const order = async (specializations: TSpecializationDefinition[]) => {
      const game = setup({ specializations, enemy })
      await game.start()
      return game.party().combatSnapshot().combat!.order[0] === me
    }
    expect(await order([])).toBe(false)
    expect(await order([slow])).toBe(true)
  })

  it('REQ-368: entre auras vale a maior redução; outro debuff soma', async () => {
    const debuff = makeEffect({
      text: '−2 de Precisão.',
      cost: [],
      activation: [
        {
          kind: 'enemyModifierFlat',
          changes: [{ modifier: 'accuracy', amount: -2 }],
        },
      ],
      duration: { kind: 'untilNextCombatEnd' },
      mark: 'debuff',
    })
    const game = setup({
      specializations: [illusionist],
      weapon: {
        effects: [enemyAura(-3)],
        abilities: [ability({ id: 'blind', power: null, effects: [debuff] })],
      },
      enemy: accurate(12),
    })
    await game.start()
    expect(accuracies(game)).toEqual([8])
    await game.useAbility('blind', 0)
    expect(accuracies(game)).toEqual([6])
  })

  it('REQ-368: a habilidade do inimigo também perde a Precisão', async () => {
    const accuracyUsed = async (
      specializations: TSpecializationDefinition[]
    ) => {
      const game = setup({
        specializations,
        enemy: accurate(12),
      })
      await game.start()
      const state = game.party().combatSnapshot().combat!
      const [actor] = state.enemies
      return prepareEnemyAbility(
        state,
        actor,
        { ability: ability(), paid: actor, wounded: undefined },
        0,
        GAME_CONFIG_DEFAULTS
      ).strike!.modifiers.accuracy
    }
    expect(await accuracyUsed([])).toBe(12)
    expect(await accuracyUsed([illusionist])).toBe(8)
  })

  it('REQ-368: a fase nova do inimigo mantém a redução', async () => {
    const game = setup({
      specializations: [illusionist],
      player: caster({ attack: 50 }),
      enemy: {
        ...accurate(12),
        health: 100,
        phases: [
          {
            healthBelowPercent: 90,
            modifiers: { accuracy: 20 },
          },
        ],
      },
    })
    await game.start()
    await game.attack()
    expect(game.enemies()[0].phase).toBe(1)
    expect(accuracies(game)).toEqual([28])
  })

  it('REQ-368: em grupo, dois não somam, e o nocaute dos donos encerra', async () => {
    const game = setup({
      specializations: [illusionist],
      enemy: accurate(12),
    })
    await game.start()
    game.joinAllies({ specializations: [granted('illusionist')] })
    await game.endTurn()
    expect(accuracies(game)).toEqual([8])

    const { group } = game.party().combatSnapshot().combat!
    Object.assign(group!.participants[0], { condition: 'knockedOut' })
    expect(accuracies(game)).toEqual([8])
  })

  it('REQ-368: quando o dono foge, os inimigos recuperam a Precisão', async () => {
    const game = setup({
      specializations: [illusionist],
      player: { specializations: [] },
      enemy: accurate(12),
    })
    await game.start()
    game.joinAllies({ specializations: [granted('illusionist')] })
    await game.endTurn()
    expect(accuracies(game)).toEqual([8])

    const { group } = game.party().combatSnapshot().combat!
    Object.assign(group!.participants[1], { condition: 'escaped' })
    await game.endTurn()
    expect(accuracies(game)).toEqual([12])
  })

  it('REQ-368: quando o dono cai, os inimigos recuperam a Precisão', async () => {
    const game = setup({
      specializations: [illusionist],
      player: { specializations: [] },
      noEscape: true,
      enemy: {
        combatRules: { targetPriority: ['lowestHealth'] },
        modifiers: {
          ...makeEnemy().modifiers,
          attack: 20,
          accuracy: 1000,
          celerity: 0,
        },
      },
    })
    await game.start()
    game.joinAllies({ health: 1, specializations: [granted('illusionist')] })
    await game.endTurn()
    expect(
      game.party().combatSnapshot().combat!.group!.participants[1].condition
    ).toBe('knockedOut')
    expect(accuracies(game)).toEqual([1000])
  })

  it('REQ-368 e REQ-370: a prévia da luta já conta a redução', () => {
    const game = setup({
      specializations: [illusionist],
      enemy: accurate(12),
    })
    expect(
      game.previewFight().state.enemies[0].effectiveModifiers.accuracy
    ).toBe(8)
  })
})

it('REQ-344: o nocaute retomado de um save antigo lê os efeitos da especialização', async () => {
  const steady = spec('steady', 'Firme', [
    passive([{ kind: 'keepPeakOnKnockout' }]),
  ])
  const memberId = new UniqueEntityID(me)
  const party = makeParty({
    members: [
      PartyMember.create(
        {
          characterName: 'Lia',
          kind: 'human',
          player: makePlayerState({
            peak: 30,
            health: 0,
            down: true,
            specializations: [granted('steady')],
          }),
        },
        memberId
      ),
    ],
    hostMemberId: memberId,
    turn: { round: 1, memberId, actionPoints: 1 },
    config: GAME_CONFIG_DEFAULTS,
    lastCombatResult: {
      combatId: 'combat-1',
      memberId: me,
      playerDown: true,
    } as never,
  })
  const catalog = new InMemoryCardCatalog()
  catalog.classes = [makeClassDefinition({ specializations: [steady] })]

  const resumed = await new ResumeLegacyKnockout(
    catalog,
    sequentialIds()
  ).execute(party, new Date('2026-12-30T12:00:00Z'))

  expect(resumed).toBe(true)
  expect(party.members[0].player.peak).toBe(30)
})

it('REQ-346: o conteúdo de fábrica traz os mesmos efeitos testados aqui', async () => {
  const classes = JSON.parse(
    await readFile('content/base/class.json', 'utf8')
  ) as { playerClass: string; specializations: TSpecializationDefinition[] }[]
  const rules = (effects: readonly TEffect[]) =>
    effects.map((effect) => ({ ...effect, text: '' }))
  const warrior = classes.find(({ playerClass }) => playerClass === 'warrior')!

  expect(
    warrior.specializations.map(({ id, effects }) => [id, rules(effects)])
  ).toEqual([
    ['knight', rules(knight.effects)],
    ['barbarian', rules(barbarian.effects)],
    ['swordsman', rules([withSword, swordDraw])],
    ['gladiator', rules([cycleAttack])],
  ])
})
