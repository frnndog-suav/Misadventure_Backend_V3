import { vi } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { SeededRng } from '@/core/rng/seeded-rng'
import { type TCombatUpdate } from '@/domain/campaign/enterprise/combat'
import { handCopiesOf } from '@/domain/campaign/enterprise/random-event'
import {
  PartyMember,
  type TPlayerState,
} from '@/domain/campaign/enterprise/entities/party-member'
import {
  ATTRIBUTES,
  type TAttribute,
  TCard,
  TEnemy,
  TEquipmentCard,
  TExecutableAbility,
  TModifier,
  TRandomEventCard,
  TSpecializationDefinition,
  TZoneCard,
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
  makeUrbanZoneCard,
  makeZoneCard,
} from './make-card'
import { makeParty, makePlayerState } from './make-party'
import { fixedClock } from '../fakes/fixed-clock'
import { InMemoryCardCatalog } from '../fakes/in-memory-card-catalog'
import { sequentialIds } from '../fakes/sequential-ids'
import { InMemoryPartiesRepository } from '../repositories/in-memory-parties-repository'
import { TakePartyActionUseCase } from '@/domain/campaign/application/use-cases/take-party-action'
import { PartyPresenter } from '@/infra/http/presenters/party-presenter'
import { DrizzlePartyMapper } from '@/infra/database/drizzle/mappers/drizzle-party-mapper'

/** Partida curta para os efeitos das especializações (FEAT-60). */

export const me = 'member-1'
export const strength = makeAttributeCard()
export const noOutcome = { text: '', steps: [] }

export const spec = (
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

export const passive = (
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

export const flat = (modifier: TModifier, amount: number) =>
  ({ kind: 'modifierFlat', changes: [{ modifier, amount }] }) as const

export type TSetup = {
  specializations: TSpecializationDefinition[]
  deckLockMet?: boolean
  player?: Partial<TPlayerState>
  weapon?: Partial<TEquipmentCard>
  /** Cartas a mais no catálogo. */
  cards?: TCard[]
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
  /** Muda a zona em que a partida começa. */
  zone?: Partial<TZoneCard>
  /** Muda a zona vizinha (`neighbor`). */
  nextZone?: Partial<TZoneCard>
  /** Ajudantes no grupo desde o começo, fora de combate. */
  helpers?: Partial<TPlayerState>[]
  /** Deck de recompensas da zona em que a partida começa. */
  reward?: string[]
  actionPoints?: number
}

export const neighbor = 'fixture.old-mine'

export function setup({
  specializations,
  deckLockMet = true,
  player = {},
  weapon,
  cards: extra = [],
  enemy = {},
  enemies = 1,
  blocks = Array.from({ length: enemies }, () => ({})),
  allyTurn = false,
  event,
  escapeThreshold,
  noEscape = false,
  seed,
  zone = {},
  nextZone = {},
  helpers = [],
  reward = [],
  actionPoints = 3,
}: TSetup) {
  const harbor = makeUrbanZoneCard({ zoneActions: ['startEvent'], ...zone })
  const mine = makeZoneCard({
    id: neighbor,
    zoneActions: ['startEvent'],
    ...nextZone,
  })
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
    eventDecks: [...new Set([harbor.zoneType, mine.zoneType])].map(
      (zoneType) => ({
        zoneType,
        cards: [{ cardId: (event ?? combatCard).id, copies: 1 }],
      })
    ),
    ...(reward.length && {
      rewardDecks: [
        {
          zoneType: harbor.zoneType,
          cards: [...new Set(reward)].map((cardId) => ({ cardId, copies: 1 })),
        },
      ],
    }),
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
      ...helpers.map((helper, index) =>
        PartyMember.create(
          {
            characterName: `Ajudante ${index + 1}`,
            kind: 'aiHelper',
            player: makePlayerState({
              peak: 30,
              vigor: 30,
              health: 26,
              ...helper,
            }),
          },
          new UniqueEntityID(`helper-${index + 1}`)
        )
      ),
    ],
    turnOrder: [
      memberId,
      ...helpers.map((_, index) => new UniqueEntityID(`helper-${index + 1}`)),
    ],
    hostMemberId: memberId,
    turn: { round: 1, memberId, actionPoints },
    config: GAME_CONFIG_DEFAULTS,
    rewardDecks: [...new Set([harbor.zoneType, mine.zoneType])].map(
      (zoneType) => ({
        zoneType,
        cards: zoneType === harbor.zoneType ? reward : [],
      })
    ),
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
    mine,
    strength,
    sword,
    ...(event ? [event] : []),
    ...extra,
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
        rewardDecks: [{ zoneType: harbor.zoneType, cards: [] }],
        combatZone: harbor.zoneType,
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
    /** Troca o deck inteiro por cartas básicas deste atributo. */
    adjustDeck(attribute: TAttribute) {
      // Todas, para o deck antigo não virar carta de coleção.
      const cards = ATTRIBUTES.map((entry) =>
        makeAttributeCard({
          id: `fixture.basic-${entry}`,
          attributes: [entry],
        })
      )
      const result = party.adjustDeck(
        [{ cardId: `fixture.basic-${attribute}`, copies: 60 }],
        { cards, classes: catalog.classes },
        fixedClock('2026-12-30T12:00:00Z').now()
      )
      if (result.isLeft()) throw new Error(JSON.stringify(result.value))
    },
    move: (zoneId = neighbor) => accept({ type: 'move', zoneId }),
    async start() {
      await accept({ type: 'startEvent' })
      await accept({
        type: 'revealEvent',
        encounterId: party.randomEventEncounter!.id,
      })
    },
    combat: () => party.describeCombat(cardMap, catalog.classes)!,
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

export const granted = (specializationId: string) => ({
  playerClass: 'warrior' as const,
  specializationId,
  deckLockMet: true,
})

export const activated = (updates: readonly TCombatUpdate[]) =>
  updates.filter(({ type }) => type === 'combatEffectActivated')

export const ability = (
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
export const caster = (override: Partial<TPlayerState['modifiers']> = {}) => ({
  modifiers: { ...makePlayerState().modifiers, attack: 4, ...override },
})
export const damages = (updates: readonly TCombatUpdate[]) =>
  updates.flatMap((update) =>
    update.type === 'combatDamageResolved' && update.actorId === me
      ? [update.damage]
      : []
  )
export const specialized = (updates: readonly TCombatUpdate[]) =>
  updates.filter(
    (update) =>
      update.type === 'combatEffectActivated' && update.cardId === null
  )
