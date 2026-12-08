import type { SeededRng } from '@/core/rng/seeded-rng'
import { isClassActive } from '@/domain/catalog/enterprise/class-lock'
import {
  classifyAttributeArt,
  type TAttributeCard,
  type TClassDefinition,
  type TModifier,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'

import {
  emptyEquipment,
  maxHealthOf,
  type TPlayerState,
} from '../entities/party-member'
import { noExpansions } from '../markets'
import { shuffle } from '../shuffle'
import { emptyVault } from '../vault'

export type TStartingPlayerInput = Readonly<{
  config: TGameConfigValues
  classDefinition: TClassDefinition
  /** Cartas de atributo do `starterDeck` (as que não vierem não contam na trava). */
  attributeCards: readonly TAttributeCard[]
  /** A build escolhida no Novo jogo (REQ-232); ausente = o `starterDeck` da classe. */
  starterDeck?: readonly { cardId: string; copies: number }[]
  startingCityZoneId: string
  rng: SeededRng
}>

/** Modificadores quando a trava da classe não é cumprida (README 8.2, 8.7). */
export function defaultModifiers(
  config: TGameConfigValues
): Record<TModifier, number> {
  return {
    attack: config.defaultAttack,
    defense: config.defaultDefense,
    accuracy: config.defaultAccuracy,
    evasion: config.defaultEvasion,
    celerity: config.defaultCelerity,
    piercing: config.defaultPiercing,
    reflection: config.defaultReflection,
  }
}

/**
 * Estado inicial do jogador (README 4.4, 7.4, 8.2, 9.1, 20.1; REQ-34). O deck
 * é a build expandida na ordem do `starterDeck` e embaralhada; a mão são as
 * `initialHandSize` primeiras (saem do deck).
 */
export function createStartingPlayer({
  config,
  classDefinition,
  attributeCards,
  starterDeck = classDefinition.starterDeck,
  startingCityZoneId,
  rng,
}: TStartingPlayerInput): TPlayerState {
  // O sorteio expande na ordem do `starterDeck`; a build guardada vai em ordem de `cardId` (REQ-62).
  const starter = starterDeck.map(({ cardId, copies }) => ({
    cardId,
    copies,
  }))
  const build = sortedByCardId(starter)
  const deckLockMet = isClassActive({
    build: starter.flatMap(({ cardId, copies }) => {
      const card = attributeCards.find((c) => c.id === cardId)
      return card ? [{ card, copies }] : []
    }),
    essentialAttributes: classDefinition.essentialAttributes,
    lockOneEssential: config.lockOneEssential,
    lockTwoEssentials: config.lockTwoEssentials,
  })

  const shuffled = shuffle(
    starter.flatMap(({ cardId, copies }) =>
      Array.from({ length: copies }, () => cardId)
    ),
    rng
  )
  const hand = shuffled.slice(0, config.initialHandSize)
  const deck = shuffled.slice(hand.length)

  const standardIds = new Set(
    attributeCards
      .filter((card) => classifyAttributeArt(card) === 'standard')
      .map(({ id }) => id)
  )
  const saveStarter =
    build.length > 0 && build.every(({ cardId }) => standardIds.has(cardId))

  const baseHealth = config.baseHealth
  const peak = config.initialPeak

  return {
    playerClasses: [{ playerClass: classDefinition.playerClass, deckLockMet }],
    build,
    tcgFolder: [],
    // README 9.1: primeira aventura sem equipamentos nem recursos (REQ-70).
    inventory: [],
    completionItems: [],
    equipment: emptyEquipment(),
    mount: null,
    vault: { ...emptyVault(), decks: saveStarter ? [build] : [] },
    expansions: noExpansions(),
    lastScavenge: null,
    statuses: [],
    deck,
    hand,
    discard: [],
    // README 5.3: o que passa da bolsa é perdido (REQ-70).
    gold: Math.min(config.initialGold, config.purseCapacity),
    baseHealth,
    health: maxHealthOf({ baseHealth, peak }),
    peak,
    vigor: config.initialVigor,
    modifiers: deckLockMet
      ? { ...classDefinition.baseModifiers }
      : defaultModifiers(config),
    zoneId: startingCityZoneId,
    respawnZoneId: startingCityZoneId,
    lastKnockout: null,
    skipNextTurn: false,
  }
}

/** Ordem de `cardId` por comparação de código (determinística, sem locale). */
export function sortedByCardId<T extends { cardId: string }>(
  entries: readonly T[]
): T[] {
  return [...entries].sort((a, b) =>
    a.cardId < b.cardId ? -1 : a.cardId > b.cardId ? 1 : 0
  )
}
