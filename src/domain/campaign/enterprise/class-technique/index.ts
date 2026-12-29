import { left, right, type Either } from '@/core/error/either'
import { SeededRng, type RngState } from '@/core/rng/seeded-rng'
import type {
  TAttribute,
  TCard,
  TClassDefinition,
  TPlayerClass,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import { discardHand } from '../combat/payment'
import { missingReason } from '../combat/unavailable'
import { ATTRIBUTE_NAMES } from '../effect-payment/hand-payment'
import type { TPlayerState } from '../entities/party-member'
import {
  blockedCardAttributes,
  paymentRestrictionsOf,
  type TPaymentRestricted,
} from '../payment-restrictions'
import { handCopiesOf, reconcileHand } from '../random-event'
import { shuffle } from '../shuffle'

type TCards = ReadonlyMap<string, TCard>
type TTechniqueConfig = Pick<
  TGameConfigValues,
  'techniqueDiscardCount' | 'techniqueVigorPercent' | 'techniqueUsesPerTurn'
>

/** CONTRATO FEAT-53, entrada de `classTechniques`. */
export type TClassTechnique = {
  playerClass: TPlayerClass
  attribute: TAttribute
  name: string
  text: string
  discardCount: number
  vigorCost: number
  available: boolean
  unavailableReason: string | null
}

/** Por que o uso da Técnica foi recusado, na ordem de REQ-323. */
export type TClassTechniqueRefusal =
  | 'sessionNotActive'
  | 'techniqueUnavailable'
  | 'wrongCardCount'
  | 'notInHand'
  | TPaymentRestricted

const RESTRICTED = 'Pagamento proibido por um efeito.'

/** Nome e texto da Técnica do atributo (README 8.9), com os valores da configuração. */
export function describeTechnique(
  attribute: TAttribute,
  { techniqueDiscardCount: count, techniqueVigorPercent }: TTechniqueConfig
): { name: string; text: string } {
  const label = ATTRIBUTE_NAMES[attribute]
  const cards = count === 1 ? '1 carta' : `${count} cartas`
  return {
    name: `Técnica de ${label}`,
    text: `Descarte ${cards} da mão e pague ${techniqueVigorPercent}% do Pico em Vigor: busque 1 carta básica de ${label} no deck e embaralhe-o.`,
  }
}

/** As Técnicas de uma classe, uma por essencial (REQ-320). */
export function techniquesOfClass(
  { essentialAttributes }: TClassDefinition,
  config: TTechniqueConfig
) {
  return essentialAttributes.map((attribute) => ({
    attribute,
    ...describeTechnique(attribute, config),
    discardCount: config.techniqueDiscardCount,
    vigorPercent: config.techniqueVigorPercent,
    usesPerTurn: config.techniqueUsesPerTurn,
  }))
}

/** A escolha vale só para a classe inicial; as outras usam o primeiro essencial (README 8.9). */
function techniqueAttributeOf(
  player: TPlayerState,
  { playerClass, essentialAttributes }: TClassDefinition
): TAttribute | undefined {
  const chosen = player.techniqueAttribute
  return chosen !== undefined &&
    player.playerClasses[0]?.playerClass === playerClass &&
    essentialAttributes.includes(chosen)
    ? chosen
    : essentialAttributes[0]
}

const vigorCostOf = (
  player: TPlayerState,
  { techniqueVigorPercent }: TTechniqueConfig
) => Math.max(1, Math.floor((player.peak * techniqueVigorPercent) / 100))

/** Posição da primeira básica do atributo a partir do topo; -1 se não houver. */
const basicIndex = (
  { deck }: TPlayerState,
  attribute: TAttribute,
  cards: TCards
) =>
  deck.findIndex((cardId) => {
    const card = cards.get(cardId)
    return (
      card?.type === 'attribute' &&
      card.attributeKind === 'basic' &&
      card.attributes.includes(attribute)
    )
  })

/** Motivos do próprio jogador, sem as restrições de pagamento, na ordem de REQ-321. */
function playerBlock(
  player: TPlayerState,
  playerClass: TPlayerClass,
  attribute: TAttribute,
  config: TTechniqueConfig,
  cards: TCards
): string | null {
  const { techniqueDiscardCount: count, techniqueUsesPerTurn: limit } = config
  if (player.down) return 'Você está nocauteado.'
  if (limit === 0) return 'Desativada na configuração do grupo.'
  if ((player.classTechniqueUses ?? 0) >= limit) return 'Já usada nesta vez.'
  if (
    !player.playerClasses.some(
      (entry) => entry.playerClass === playerClass && entry.deckLockMet
    )
  )
    return 'A classe não está ativa.'
  if (basicIndex(player, attribute, cards) < 0)
    return `Sem carta básica de ${ATTRIBUTE_NAMES[attribute]} no deck.`
  if (player.hand.length < count)
    return `Precisa de ${count} ${count === 1 ? 'carta' : 'cartas'} na mão.`
  const shortage = vigorCostOf(player, config) - player.vigor
  return shortage > 0 ? missingReason(shortage, 'Vigor') : null
}

/** Alguma restrição torna o custo impagável com qualquer escolha de cartas? */
function costRestricted(
  player: TPlayerState,
  config: TTechniqueConfig,
  cards: TCards
): boolean {
  const { costKinds, attributes } = paymentRestrictionsOf(player, cards)
  return (
    costKinds.includes('spendVigor') ||
    costKinds.includes('discardFromHand') ||
    player.hand.filter(
      (cardId) => !blockedCardAttributes(cardId, cards, attributes).length
    ).length < config.techniqueDiscardCount
  )
}

/**
 * As Técnicas das classes do jogador (REQ-321). `stateBlock` é o motivo que vem
 * do estado do grupo e tem precedência sobre os do jogador.
 */
export function classTechniquesOf(
  player: TPlayerState,
  stateBlock: string | null,
  config: TTechniqueConfig,
  cards: TCards,
  classes: readonly TClassDefinition[]
): TClassTechnique[] {
  return player.playerClasses.flatMap(({ playerClass }) => {
    const definition = classes.find(
      (entry) => entry.playerClass === playerClass
    )
    const attribute = definition && techniqueAttributeOf(player, definition)
    if (!attribute) return []
    const unavailableReason =
      stateBlock ??
      playerBlock(player, playerClass, attribute, config, cards) ??
      (costRestricted(player, config, cards) ? RESTRICTED : null)
    return [
      {
        playerClass,
        attribute,
        ...describeTechnique(attribute, config),
        discardCount: config.techniqueDiscardCount,
        vigorCost: vigorCostOf(player, config),
        available: unavailableReason === null,
        unavailableReason,
      },
    ]
  })
}

/** Usa a Técnica já conferida no estado do grupo (REQ-322, REQ-323). */
export function applyClassTechnique(
  player: TPlayerState,
  playerClass: TPlayerClass,
  discardCopyIds: readonly string[],
  config: TTechniqueConfig,
  cards: TCards,
  classes: readonly TClassDefinition[],
  rngState: RngState
): Either<
  Exclude<TClassTechniqueRefusal, 'sessionNotActive'>,
  {
    player: TPlayerState
    rngState: RngState
    discardedCardIds: string[]
    foundCardId: string
    vigorSpent: number
  }
> {
  const definition = classes.find((entry) => entry.playerClass === playerClass)
  const attribute = definition && techniqueAttributeOf(player, definition)
  if (
    !attribute ||
    playerBlock(player, playerClass, attribute, config, cards) !== null
  )
    return left('techniqueUnavailable')
  if (discardCopyIds.length !== config.techniqueDiscardCount)
    return left('wrongCardCount')

  const copies = handCopiesOf(player)
  const discardedCardIds = discardCopyIds.flatMap((id) =>
    copies.filter(({ copyId }) => copyId === id).map(({ cardId }) => cardId)
  )
  if (discardedCardIds.length !== discardCopyIds.length)
    return left('notInHand')

  const restrictions = paymentRestrictionsOf(player, cards)
  const costKinds = (['spendVigor', 'discardFromHand'] as const).filter(
    (kind) => restrictions.costKinds.includes(kind)
  )
  const attributes = [
    ...new Set(
      discardedCardIds.flatMap((cardId) =>
        blockedCardAttributes(cardId, cards, restrictions.attributes)
      )
    ),
  ]
  if (costKinds.length || attributes.length)
    return left({ reason: 'paymentRestricted', costKinds, attributes })

  const index = basicIndex(player, attribute, cards)
  const foundCardId = player.deck[index]
  const vigorSpent = vigorCostOf(player, config)
  const rng = SeededRng.fromState(rngState)
  const paid = discardHand(player, discardCopyIds)
  return right({
    player: reconcileHand(paid, {
      ...paid,
      hand: [...paid.hand, foundCardId],
      deck: shuffle(
        player.deck.filter((_, position) => position !== index),
        rng
      ),
      vigor: player.vigor - vigorSpent,
      classTechniqueUses: (player.classTechniqueUses ?? 0) + 1,
    }),
    rngState: rng.state(),
    discardedCardIds,
    foundCardId,
    vigorSpent,
  })
}
