import { isClassActive } from '@/domain/catalog/enterprise/class-lock'
import type { TBuildEntry } from '@/domain/catalog/enterprise/build-input'
import {
  ATTRIBUTES,
  classifyAttributeArt,
  type TAttribute,
  type TAttributeCard,
  type TCard,
  type TClassDefinition,
} from '@/domain/catalog/enterprise/value-objects/card'

export type TBuildIssueReason =
  'unknownCard' | 'notStandardBasic' | 'deckTooSmall' | 'deckLockNotMet'

export type TBuildIssue = Readonly<{
  reason: TBuildIssueReason
  /** pt-BR. */
  message: string
  cardId?: string
}>

/** CONTRATO FEAT-39, `BuildCheck`. */
export type TBuildCheck = Readonly<{
  buildSize: number
  minDeckSize: number
  deckLockMet: boolean
  lockMinimums: Partial<Record<TAttribute, number>>
  issues: TBuildIssue[]
  standardBasics: Partial<Record<TAttribute, string>>
}>

export type TCheckStartingBuildInput = Readonly<{
  build: readonly TBuildEntry[]
  /** Todo o conteúdo publicado. */
  cards: readonly TCard[]
  classDefinition: TClassDefinition
  config: Readonly<{
    minDeckSize: number
    lockOneEssential: number
    lockTwoEssentials: number
  }>
}>

/**
 * Conferência da build escolhida no Novo jogo (REQ-231, D-185 a; README 4.4,
 * 8.2). Função pura usada pelo `build-check` e pelo `CreatePartyUseCase`.
 * Ordem das `issues`: `unknownCard`, `notStandardBasic`, `deckTooSmall`,
 * `deckLockNotMet`. Entradas com `copies: 0` são ignoradas.
 */
export function checkStartingBuild({
  build,
  cards,
  classDefinition,
  config,
}: TCheckStartingBuildInput): TBuildCheck {
  const entries = build.filter(({ copies }) => copies > 0)
  const byId = new Map(cards.map((card) => [card.id, card]))
  const buildSize = entries.reduce((sum, { copies }) => sum + copies, 0)

  const unknown: TBuildIssue[] = []
  const notStandard: TBuildIssue[] = []
  const lockBuild: { card: TAttributeCard; copies: number }[] = []
  for (const { cardId, copies } of entries) {
    const card = byId.get(cardId)
    if (!card) {
      unknown.push({
        reason: 'unknownCard',
        message: `A carta ${cardId} não existe.`,
        cardId,
      })
      continue
    }
    if (card.type !== 'attribute' || !isStandardBasic(card)) {
      notStandard.push({
        reason: 'notStandardBasic',
        message: `A carta ${cardId} não é uma básica padrão.`,
        cardId,
      })
    }
    if (card.type === 'attribute') lockBuild.push({ card, copies })
  }

  const { essentialAttributes } = classDefinition
  const required =
    essentialAttributes.length === 1
      ? config.lockOneEssential
      : config.lockTwoEssentials
  const lockMinimums = Object.fromEntries(
    essentialAttributes.map((attribute) => [attribute, required])
  ) as Partial<Record<TAttribute, number>>
  const deckLockMet = isClassActive({
    build: lockBuild,
    essentialAttributes,
    lockOneEssential: config.lockOneEssential,
    lockTwoEssentials: config.lockTwoEssentials,
  })

  const issues: TBuildIssue[] = [...unknown, ...notStandard]
  if (buildSize < config.minDeckSize) {
    issues.push({
      reason: 'deckTooSmall',
      message: `A build tem ${buildSize} cartas; o mínimo é ${config.minDeckSize}.`,
    })
  }
  if (!deckLockMet) {
    issues.push({
      reason: 'deckLockNotMet',
      message: 'A build não cumpre a trava da classe.',
    })
  }

  return {
    buildSize,
    minDeckSize: config.minDeckSize,
    deckLockMet,
    lockMinimums,
    issues,
    standardBasics: standardBasicsOf(cards, classDefinition.collectionId),
  }
}

function isStandardBasic(card: TAttributeCard & TCard): boolean {
  return (
    card.attributeKind === 'basic' && classifyAttributeArt(card) === 'standard'
  )
}

/**
 * Para cada atributo, a básica padrão da coleção da classe; sem ela, a de
 * menor `id`. Atributo sem nenhuma fica de fora.
 */
function standardBasicsOf(
  cards: readonly TCard[],
  collectionId: string
): Partial<Record<TAttribute, string>> {
  const result: Partial<Record<TAttribute, string>> = {}
  for (const attribute of ATTRIBUTES) {
    const candidates = cards
      .filter(
        (card): card is TAttributeCard & TCard =>
          card.type === 'attribute' &&
          isStandardBasic(card) &&
          card.attributes.includes(attribute)
      )
      .sort((a, b) => (a.id < b.id ? -1 : Number(a.id > b.id)))
    const chosen =
      candidates.find((card) => card.collectionId === collectionId) ??
      candidates[0]
    if (chosen) result[attribute] = chosen.id
  }
  return result
}
