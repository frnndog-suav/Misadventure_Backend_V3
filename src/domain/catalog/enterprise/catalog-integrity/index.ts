import {
  checkBlacksmith,
  checkEquipmentForge,
  checkRecipe,
  type TBlacksmithIssueReason,
} from '@/domain/catalog/enterprise/blacksmith-content'
import {
  checkEffects,
  checkEnemyAbilityExecution,
  checkAbilityBoostBan,
  checkAbilityReveal,
  checkAbilityDurations,
  checkAbilitySourcedEffects,
  checkAbilityPaymentRestrictions,
  checkEventCost,
  checkEventOutcomeEffect,
  type TEffectIssueReason,
} from '@/domain/catalog/enterprise/effect-rules'
import {
  type TBuildEntry,
  isClassActive,
} from '@/domain/catalog/enterprise/class-lock'
import {
  AMPLIFY_COST_KINDS,
  AMPLIFY_MAX_UNIT_COST_ITEMS,
  AMPLIFY_MAX_UNITS,
  ARROW_SIDES,
  ATTRIBUTES,
  CLASS_TEXT_LIST_ITEM_MAX_LENGTH,
  CLASS_TEXT_LIST_MAX_ITEMS,
  deriveArrowLayout,
  MODIFIERS,
  type TAbility,
  type TAttributeCard,
  type TCardArt,
  type TCard,
  type TClassDefinition,
  type TCollection,
  type TCombatEventCard,
  type TDimensionCard,
  type TEquipmentCard,
  type TExecutableAbility,
  type TItemCard,
  type TMountCard,
  type TRandomEventCard,
  type TRandomEventOutcomeStep,
  type TQuestCombat,
  type TZoneCard,
  type TZoneQuestCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'

/**
 * Motivos de um problema de integridade (REQ-15). Não trafega para o
 * frontend: vira o relatório de REQ-11 no infra (que acrescenta o arquivo).
 */
export type TCatalogIssueReason =
  | 'unknownCompletionZone'
  | 'completionItemRequired'
  | 'invalidGrandPrizeCard'
  | 'invalidFinalBossEnemy'
  | 'duplicateId'
  | 'unknownCollection'
  | 'invalidIdFormat'
  | 'duplicateTitle'
  | 'outOfRange'
  | 'urbanZoneRequiresFourArrows'
  | 'missingRequiredAction'
  | 'actionOnlyInUrbanZone'
  | 'basicAttributeCount'
  | 'enhancedAttributeCount'
  | 'synergyAttributeCount'
  | 'duplicateValue'
  | 'effectsNotAllowed'
  | 'effectsRequired'
  | 'assetNotFound'
  | 'standardArtOnlyForBasic'
  | 'assetNotAllowedForStandardArt'
  | 'onlyForWeapons'
  | 'empty'
  // REQ-26
  | 'arrowLayoutRequired'
  | 'arrowLayoutNotAllowed'
  // REQ-239
  | 'arrowSidesCount'
  | 'arrowSidesInvalid'
  | 'urbanZoneRequiresFourSides'
  | 'arrowLayoutMismatch'
  | 'tooManyDimensions'
  | 'duplicateName'
  | 'essentialAttributeCount'
  | 'duplicateEssentials'
  | 'unknownCard'
  | 'notAnAttributeCard'
  | 'starterDeckSize'
  | 'starterDeckLockNotMet'
  // REQ-61
  | 'starterDeckCopyLimit'
  // REQ-81
  | 'toolKindOnlyForTools'
  | 'scavengeZoneTypesRequired'
  | 'scavengeZoneTypesNotAllowed'
  | 'notKebabCase'
  // REQ-82
  | 'notARewardCard'
  | 'notAnEventCard'
  | 'randomEventNotExecutable'
  | 'combatEventNotExecutable'
  | 'combatOutcomeEventDuration'
  | 'questZoneTitleMissing'
  | 'questZoneTypeMissing'
  | 'questEventInvalid'
  | 'questCardInvalid'
  | 'questRewardEffectInvalid'
  | 'specializationCount'
  // REQ-229
  | 'affinityEssentialMismatch'
  | 'specializationReinforcementInvalid'
  | 'invalidAbility'
  | 'unknownAbility'
  // REQ-272
  | 'notTextList'
  | 'tooManyItems'
  | 'emptyText'
  | 'textTooLong'
  // REQ-312
  | 'hintTooLong'
  // REQ-250
  | 'amplifyNotAllowed'
  | 'amplifyCostKindInvalid'
  | 'amplifyGainRequired'
  | 'amplifyPowerRequired'
  | 'amplifyEffectInvalid'
  // REQ-99
  | TEffectIssueReason
  // REQ-136
  | 'priceMultiplierInvalid'
  | 'stockPriceNotAllowed'
  | 'stockQuantityRequiresStockPrice'
  | 'boosterCollectionRequired'
  | 'boosterCollectionNotAllowed'
  | 'marketMismatch'
  | 'stockItemWithoutPrice'
  | 'duplicateStockItem'
  // REQ-155
  | 'mountTypesInvalid'
  | 'creatureRequired'
  | 'stableNotAllowed'
  | 'notAMount'
  | 'duplicateMount'
  // REQ-263
  | 'unknownSpecialization'
  // REQ-145
  | TBlacksmithIssueReason

export type TCatalogIssue = {
  collectionId: string
  /** `null` para problema da coleção ou de uma classe. */
  cardId: string | null
  /** Só em problema de classe (REQ-26): a classe que o tem. */
  playerClass?: string
  /** Caminho do campo na carta ou na classe, ex.: `enemies[0].health`. */
  field: string
  reason: TCatalogIssueReason
}

/** Classe com a situação (ausente = `published`, D-47); rascunho só confere o formato (D-57b). */
export type TClassEntry = TClassDefinition & {
  readonly status?: 'draft' | 'published'
}

export type TCatalogContent = {
  collections: readonly TCollection[]
  cards: readonly TCard[]
  /** Classes (D-40); ausente = nenhuma. */
  classes?: readonly TClassEntry[]
  /**
   * Cartas de fora do conjunto conferido, só para achar as citadas em
   * `rewardDecks` (REQ-82, D-91); elas mesmas não são conferidas.
   */
  referenceCards?: readonly TCard[]
  /**
   * Coleções existentes além de `collections`, só para o
   * `boosterCollectionId` (REQ-136); elas mesmas não são conferidas.
   */
  referenceCollectionIds?: readonly string[]
  /**
   * REQ-208: ids dos assets existentes. Presente = o `artAssetId` de cada
   * carta precisa estar aqui; ausente = a arte não é conferida.
   */
  assetIds?: ReadonlySet<string>
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

type TReport = (field: string, reason: TCatalogIssueReason) => void

/**
 * Regras de integridade que o tipo não expressa (REQ-15, D-23): unicidade,
 * faixas e regras entre campos. A pertinência aos enums é garantida pelo
 * tipo e conferida pelo schema no infra. Devolve os problemas na ordem das
 * coleções e das cartas recebidas; lista vazia = conteúdo íntegro.
 */
export function checkCatalogIntegrity({
  collections,
  cards,
  classes = [],
  referenceCards = [],
  referenceCollectionIds = [],
  assetIds,
}: TCatalogContent): TCatalogIssue[] {
  const issues: TCatalogIssue[] = []

  const collectionIds = new Set<string>()
  for (const collection of collections) {
    if (collectionIds.has(collection.id)) {
      issues.push({
        collectionId: collection.id,
        cardId: null,
        field: 'id',
        reason: 'duplicateId',
      })
    }
    // D-22: kebab-case, sem `.`, para o prefixo das cartas não ser ambíguo.
    if (!SLUG.test(collection.id)) {
      issues.push({
        collectionId: collection.id,
        cardId: null,
        field: 'id',
        reason: 'invalidIdFormat',
      })
    }
    collectionIds.add(collection.id)
  }

  const knownCollectionIds = new Set([
    ...collectionIds,
    ...referenceCollectionIds,
  ])
  const cardIds = new Set<string>()
  const zoneTitles = new Set<string>()
  const dimensionCollections = new Set<string>()
  const releaseOrders = new Set<number>()
  const cardsById = new Map(
    [...referenceCards, ...cards].map((card) => [card.id, card])
  )

  for (const card of cards) {
    const report: TReport = (field, reason) =>
      issues.push({
        collectionId: card.collectionId,
        cardId: card.id,
        field,
        reason,
      })

    if (cardIds.has(card.id)) report('id', 'duplicateId')
    cardIds.add(card.id)

    if (assetIds && card.artAssetId != null && !assetIds.has(card.artAssetId)) {
      report('artAssetId', 'assetNotFound')
    }

    if (!collectionIds.has(card.collectionId)) {
      report('collectionId', 'unknownCollection')
    }

    const prefix = `${card.collectionId}.`
    if (
      !card.id.startsWith(prefix) ||
      !SLUG.test(card.id.slice(prefix.length))
    ) {
      report('id', 'invalidIdFormat')
    }

    switch (card.type) {
      case 'zone': {
        const titleKey = JSON.stringify([card.collectionId, card.title])
        if (zoneTitles.has(titleKey)) report('title', 'duplicateTitle')
        zoneTitles.add(titleKey)
        checkZone(card, report)
        checkMarket(card, cardsById, report)
        checkBlacksmith(card, cardsById, report)
        checkQuestDeck(card, cardsById, report)
        checkEffects(card, report)
        break
      }
      case 'attribute':
        checkAttribute(card, report)
        checkEffects(card, report)
        checkPriceMultiplier(card.priceMultiplier, report)
        break
      case 'equipment':
        checkEquipment(card, report, classes)
        checkEquipmentForge(card, cardsById, report)
        checkEffects(card, report)
        break
      case 'item':
        checkNoDuplicates(card.tags, 'tags', report)
        checkTool(card, report)
        checkKebab(card.scavengeTool, 'scavengeTool', report)
        checkEffects(card, report)
        checkItemMarket(card, knownCollectionIds, report)
        checkRecipe(card, cardsById, report)
        break
      case 'randomEvent':
        checkRandomEvent(card, cardsById, report)
        break
      case 'combatEvent':
        checkCombatEvent(card, report)
        for (const field of ['goodOutcome', 'badOutcome'] as const) {
          card[field].steps?.forEach((step, index) => {
            if (
              step.type === 'effect' &&
              (step.effect.duration.kind === 'untilEventPhaseEnd' ||
                step.effect.duration.kind === 'untilEventEnd')
            ) {
              report(
                `${field}.steps.${index}.effect.duration`,
                'combatOutcomeEventDuration'
              )
            }
          })
        }
        break
      case 'zoneQuest':
        checkZoneQuest(card, cardsById, report)
        break
      case 'dimension':
        // REQ-26: a composição é conferida fora daqui (REQ-36).
        if (dimensionCollections.has(card.collectionId)) {
          report('type', 'tooManyDimensions')
        }
        dimensionCollections.add(card.collectionId)
        if (!isIntegerBetween(card.releaseOrder, 1, Infinity)) {
          report('releaseOrder', 'outOfRange')
        } else if (releaseOrders.has(card.releaseOrder)) {
          report('releaseOrder', 'duplicateValue')
        }
        releaseOrders.add(card.releaseOrder)
        checkZoneDecks(card.rewardDecks, 'rewardDecks', cardsById, report)
        checkDimensionCompletion(card, cardsById, report)
        checkZoneDecks(card.eventDecks ?? [], 'eventDecks', cardsById, report)
        checkEffects(card, report)
        break
      case 'mount':
        checkMount(card, report)
        checkAbilities(card.abilities, 'abilities', report)
        checkEffects(card, report)
        break
      default: {
        const _exhaustive: never = card
        void _exhaustive
      }
    }
  }

  checkClasses(classes, cards, issues, assetIds)

  return issues
}

/** README 8.5 a 8.7, 4.4 (REQ-26), com os padrões da `GameConfig` (D-40). */
function checkClasses(
  classes: readonly TClassEntry[],
  cards: readonly TCard[],
  issues: TCatalogIssue[],
  assetIds: ReadonlySet<string> | undefined
): void {
  const cardsById = new Map(cards.map((card) => [card.id, card]))
  const playerClasses = new Set<string>()
  const names = new Set<string>()
  const essentialSets = new Set<string>()

  for (const definition of classes) {
    const report: TReport = (field, reason) =>
      issues.push({
        collectionId: definition.collectionId,
        cardId: null,
        playerClass: definition.playerClass,
        field,
        reason,
      })

    if (playerClasses.has(definition.playerClass)) {
      report('playerClass', 'duplicateId')
    }
    playerClasses.add(definition.playerClass)

    if (names.has(definition.name)) report('name', 'duplicateName')
    names.add(definition.name)

    const essentials = definition.essentialAttributes
    const essentialsValid =
      essentials.length >= 1 &&
      essentials.length <= 2 &&
      new Set(essentials).size === essentials.length
    if (essentials.length < 1 || essentials.length > 2) {
      report('essentialAttributes', 'essentialAttributeCount')
    }
    checkNoDuplicates(essentials, 'essentialAttributes', report)
    // Só as publicadas disputam o conjunto de essenciais (README 8.5, D-57b).
    const published = definition.status !== 'draft'
    const essentialKey = JSON.stringify([...new Set(essentials)].sort())
    if (published) {
      if (essentialsValid && essentialSets.has(essentialKey)) {
        report('essentialAttributes', 'duplicateEssentials')
      }
      essentialSets.add(essentialKey)
    }

    for (const modifier of MODIFIERS) {
      if (!isIntegerBetween(definition.baseModifiers[modifier], 0, Infinity)) {
        report(`baseModifiers.${modifier}`, 'outOfRange')
      }
    }

    checkStarterDeck(definition, cardsById, essentialsValid, published, report)
    checkSpecializations(definition, report)
    checkClassPresentation(definition, assetIds, report)
  }
}

/** Limite da dica de um item de conclusão (REQ-312). */
const COMPLETION_HINT_MAX_LENGTH = 200

/** Limite de `description` (REQ-228). */
const DESCRIPTION_MAX_LENGTH = 600

/** REQ-229: textos, afinidade de atributos e arte da classe. */
function checkClassPresentation(
  definition: TClassDefinition,
  assetIds: ReadonlySet<string> | undefined,
  report: TReport
): void {
  if ((definition.description?.length ?? 0) > DESCRIPTION_MAX_LENGTH) {
    report('description', 'outOfRange')
  }
  definition.specializations?.forEach((option, index) => {
    if ((option.description?.length ?? 0) > DESCRIPTION_MAX_LENGTH) {
      report(`specializations.${index}.description`, 'outOfRange')
    }
  })

  if (definition.attributeAffinity) {
    for (const attribute of ATTRIBUTES) {
      const isEssential = definition.essentialAttributes.includes(attribute)
      const isMarked = definition.attributeAffinity[attribute] === 'essential'
      if (isEssential !== isMarked) {
        report(`attributeAffinity.${attribute}`, 'affinityEssentialMismatch')
      }
    }
  }

  if (
    assetIds &&
    definition.artAssetId != null &&
    !assetIds.has(definition.artAssetId)
  ) {
    report('artAssetId', 'assetNotFound')
  }

  checkTextList('strengths', definition.strengths, report)
  checkTextList('weaknesses', definition.weaknesses, report)
}

/**
 * REQ-272: lista de 0–6 textos de 1–160 caracteres, contados sem os espaços
 * das pontas. O valor chega como `unknown` porque o formato do Zod só apara
 * (D-217 b). O problema da lista sai antes dos dos itens.
 */
function checkTextList(
  field: 'strengths' | 'weaknesses',
  value: unknown,
  report: TReport
): void {
  if (value === undefined) return
  if (!Array.isArray(value)) {
    report(field, 'notTextList')
    return
  }
  if (value.length > CLASS_TEXT_LIST_MAX_ITEMS) report(field, 'tooManyItems')
  value.forEach((item: unknown, index) => {
    const text = typeof item === 'string' ? item.trim() : ''
    if (!text) report(`${field}.${index}`, 'emptyText')
    else if (text.length > CLASS_TEXT_LIST_ITEM_MAX_LENGTH) {
      report(`${field}.${index}`, 'textTooLong')
    }
  })
}

function checkSpecializations(
  definition: TClassDefinition,
  report: TReport
): void {
  const options = definition.specializations ?? []
  if (options.length !== 0 && options.length !== 4) {
    report('specializations', 'specializationCount')
  }
  const ids = new Set<string>()
  options.forEach((option, index) => {
    const path = `specializations.${index}`
    if (!option.id.trim()) report(`${path}.id`, 'empty')
    if (ids.has(option.id)) report(`${path}.id`, 'duplicateValue')
    ids.add(option.id)
    if (!option.name.trim()) report(`${path}.name`, 'empty')
    if (option.additionalAttributes.length > 2) {
      report(`${path}.additionalAttributes`, 'outOfRange')
    }
    checkNoDuplicates(
      option.additionalAttributes,
      `${path}.additionalAttributes`,
      report
    )
    checkNoDuplicates(
      option.reinforcedAttributes,
      `${path}.reinforcedAttributes`,
      report
    )
    if (
      option.reinforcedAttributes.some(
        (attribute) => !definition.essentialAttributes.includes(attribute)
      )
    ) {
      report(
        `${path}.reinforcedAttributes`,
        'specializationReinforcementInvalid'
      )
    }
    checkEffects(
      { type: 'specialization', effects: option.effects },
      (field, reason) => report(`${path}.${field}`, reason)
    )
  })
}

function checkStarterDeck(
  definition: TClassDefinition,
  cardsById: ReadonlyMap<string, TCard>,
  essentialsValid: boolean,
  published: boolean,
  report: TReport
): void {
  const deck = definition.starterDeck
  checkNoDuplicates(
    deck.map((entry) => entry.cardId),
    'starterDeck',
    report
  )

  const build: TBuildEntry[] = []
  const overLimit: string[] = []
  let valid = true
  deck.forEach((entry, index) => {
    const path = `starterDeck[${index}]`
    const card = cardsById.get(entry.cardId)
    if (!card) {
      report(`${path}.cardId`, 'unknownCard')
      valid = false
    } else if (card.type !== 'attribute') {
      report(`${path}.cardId`, 'notAnAttributeCard')
      valid = false
    } else {
      build.push({ card, copies: entry.copies })
      if (
        card.attributeKind !== 'basic' &&
        entry.copies > GAME_CONFIG_DEFAULTS.maxCopiesPerCard
      ) {
        overLimit.push(path)
      }
    }
    if (!isIntegerBetween(entry.copies, 1, Infinity)) {
      report(`${path}.copies`, 'outOfRange')
      valid = false
    }
  })

  // Tamanho e trava só fazem sentido com todas as entradas válidas e só valem
  // para a classe publicada (D-57b).
  if (!valid || !published) return

  // README 4.3 (REQ-61): o limite de cópias de sinérgica e aprimorada.
  for (const path of overLimit) report(path + '.copies', 'starterDeckCopyLimit')

  const total = deck.reduce((sum, entry) => sum + entry.copies, 0)
  if (total !== GAME_CONFIG_DEFAULTS.minDeckSize) {
    report('starterDeck', 'starterDeckSize')
  }
  // A trava depende das essenciais: com elas inválidas, o problema já está lá.
  if (
    essentialsValid &&
    !isClassActive({
      build,
      essentialAttributes: definition.essentialAttributes,
      lockOneEssential: GAME_CONFIG_DEFAULTS.lockOneEssential,
      lockTwoEssentials: GAME_CONFIG_DEFAULTS.lockTwoEssentials,
    })
  ) {
    report('starterDeck', 'starterDeckLockNotMet')
  }
}

/**
 * REQ-239, D-196 (d): tamanho → lado/ordem → Urbana → forma; cada passo só
 * com o anterior válido. Devolve se os lados estão bem formados: então a
 * forma é conferida aqui, contra a derivada (D-196 h).
 */
function checkArrowSides(
  card: TZoneCard,
  isUrban: boolean,
  report: TReport
): boolean {
  const sides = card.arrowSides
  if (sides.length !== card.connectionArrows) {
    report('arrowSides', 'arrowSidesCount')
    return false
  }
  const indexes = sides.map((side) => ARROW_SIDES.indexOf(side))
  if (
    indexes.some((index, i) => index < 0 || (i > 0 && index <= indexes[i - 1]))
  ) {
    report('arrowSides', 'arrowSidesInvalid')
    return false
  }
  if (isUrban && sides.length < 4) {
    report('arrowSides', 'urbanZoneRequiresFourSides')
  }
  if (card.arrowLayout !== deriveArrowLayout(sides)) {
    report('arrowSides', 'arrowLayoutMismatch')
  }
  return true
}

/** README 3.4 */
function checkZone(card: TZoneCard, report: TReport): void {
  const isUrban = card.zoneType === 'urban'

  if (!isIntegerBetween(card.connectionArrows, 1, 4)) {
    report('connectionArrows', 'outOfRange')
  } else {
    if (isUrban && card.connectionArrows !== 4) {
      report('connectionArrows', 'urbanZoneRequiresFourArrows')
    }
    // D-37: só conferida com as setas na faixa (`outOfRange` tem precedência);
    // com os lados bem formados, a forma já saiu em arrowSides (D-196 h).
    const sidesValid = checkArrowSides(card, isUrban, report)
    if (sidesValid) {
      // forma conferida contra os lados
    } else if (card.connectionArrows === 2 && card.arrowLayout === null) {
      report('arrowLayout', 'arrowLayoutRequired')
    } else if (card.connectionArrows !== 2 && card.arrowLayout !== null) {
      report('arrowLayout', 'arrowLayoutNotAllowed')
    }
  }

  const required = isUrban
    ? (['startEvent', 'useVault', 'saveRespawnPoint'] as const)
    : (['startEvent'] as const)
  for (const action of required) {
    if (!card.zoneActions.includes(action)) {
      report(`zoneActions.${action}`, 'missingRequiredAction')
    }
  }

  if (!isUrban && card.zoneActions.includes('saveRespawnPoint')) {
    report('zoneActions.saveRespawnPoint', 'actionOnlyInUrbanZone')
  }
}

/** README 4.3 */
function checkAttribute(
  card: TAttributeCard & TCardArt,
  report: TReport
): void {
  if (card.attributeArt === 'standard') {
    if (card.attributeKind !== 'basic')
      report('attributeArt', 'standardArtOnlyForBasic')
    if (card.artAssetId != null)
      report('artAssetId', 'assetNotAllowedForStandardArt')
  }
  // Um motivo por tipo, para o texto pt-BR dizer a regra certa (D-49).
  const count = card.attributes.length
  switch (card.attributeKind) {
    case 'basic':
      if (count !== 1) report('attributes', 'basicAttributeCount')
      break
    case 'enhanced':
      if (count !== 1) report('attributes', 'enhancedAttributeCount')
      break
    case 'synergy':
      if (count < 2 || count > 4) report('attributes', 'synergyAttributeCount')
      break
    default: {
      const _exhaustive: never = card.attributeKind
      void _exhaustive
    }
  }

  checkNoDuplicates(card.attributes, 'attributes', report)

  if (card.attributeKind === 'enhanced') {
    if (card.effects.length === 0) report('effects', 'effectsRequired')
  } else if (card.effects.length > 0) {
    report('effects', 'effectsNotAllowed')
  }
}

/** README 5.1 */
function checkEquipment(
  card: TEquipmentCard,
  report: TReport,
  classes: readonly TClassEntry[]
): void {
  checkAbilities(card.abilities, 'abilities', report)
  // REQ-263: a especialização citada precisa existir na classe.
  card.specializationRestriction?.forEach((ref, index) => {
    const exists = classes.some(
      (definition) =>
        definition.playerClass === ref.classId &&
        (definition.specializations ?? []).some(
          ({ id }) => id === ref.specializationId
        )
    )
    if (!exists) {
      report(`specializationRestriction[${index}]`, 'unknownSpecialization')
    }
  })
  if (card.blocksShield && card.slot !== 'weapon') {
    report('blocksShield', 'onlyForWeapons')
  }

  checkPriceMultiplier(card.priceMultiplier, report)

  checkNoDuplicates(card.tags, 'tags', report)
  checkKebab(card.scavengeTool, 'scavengeTool', report)
}

/** README 12.6, D-86: ferramenta = item `tool` com `toolKind` e zonas. */
function checkTool(card: TItemCard, report: TReport): void {
  if (card.breakOnScavenge && (card.itemCategory !== 'tool' || !card.toolKind))
    report('breakOnScavenge', 'toolKindOnlyForTools')
  if (card.toolKind !== null && card.itemCategory !== 'tool') {
    report('toolKind', 'toolKindOnlyForTools')
  }
  checkKebab(card.toolKind, 'toolKind', report)
  if (card.toolKind === null && card.scavengeZoneTypes.length > 0) {
    report('scavengeZoneTypes', 'scavengeZoneTypesNotAllowed')
  } else if (card.toolKind !== null && card.scavengeZoneTypes.length === 0) {
    report('scavengeZoneTypes', 'scavengeZoneTypesRequired')
  }
  checkNoDuplicates(card.scavengeZoneTypes, 'scavengeZoneTypes', report)
}

/** REQ-136: 0,8 a 1,5 com até 2 casas (tolerância de ponto flutuante). */
function checkPriceMultiplier(value: number, report: TReport): void {
  const cents = value * 100
  if (
    !(value >= 0.8 && value <= 1.5) ||
    Math.abs(Math.round(cents) - cents) >= 1e-9
  ) {
    report('priceMultiplier', 'priceMultiplierInvalid')
  }
}

const STOCK_CATEGORIES: readonly TItemCard['itemCategory'][] = [
  'consumable',
  'material',
  'tool',
]

/** README 5.2, 24 (REQ-136, D-114): estoque, lote e booster do item. */
function checkItemMarket(
  card: TItemCard,
  collectionIds: ReadonlySet<string>,
  report: TReport
): void {
  checkPriceMultiplier(card.priceMultiplier, report)

  if (card.stockPrice !== null) {
    if (!STOCK_CATEGORIES.includes(card.itemCategory)) {
      report('stockPrice', 'stockPriceNotAllowed')
    } else if (!isIntegerBetween(card.stockPrice, 1, Infinity)) {
      report('stockPrice', 'outOfRange')
    }
  }

  if (!isIntegerBetween(card.stockQuantity, 1, Infinity)) {
    report('stockQuantity', 'outOfRange')
  } else if (card.stockQuantity > 1 && card.stockPrice === null) {
    report('stockQuantity', 'stockQuantityRequiresStockPrice')
  }

  if (card.itemCategory === 'booster') {
    if (
      card.boosterCollectionId === null ||
      !collectionIds.has(card.boosterCollectionId)
    ) {
      report('boosterCollectionId', 'boosterCollectionRequired')
    }
  } else if (card.boosterCollectionId !== null) {
    report('boosterCollectionId', 'boosterCollectionNotAllowed')
  }
}

/** README 3.4 (REQ-136, D-114): o mercado da zona e o seu estoque. */
function checkMarket(
  card: TZoneCard,
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  if ((card.market !== null) !== card.zoneActions.includes('visitMarket')) {
    report('market', 'marketMismatch')
  }
  const seen = new Set<string>()
  card.market?.stock.forEach((id, index) => {
    const path = `market.stock.${index}`
    const cited = cardsById.get(id)
    if (!cited) report(path, 'unknownCard')
    else if (cited.type !== 'item' || cited.stockPrice === null) {
      report(path, 'stockItemWithoutPrice')
    } else if (seen.has(id)) report(path, 'duplicateStockItem')
    seen.add(id)
  })
  // REQ-155 (README 24.5): Estábulo só em zona Rural ou Habitada.
  const mounts = card.market?.mounts ?? []
  if (
    mounts.length > 0 &&
    card.zoneType !== 'rural' &&
    card.zoneType !== 'inhabited'
  ) {
    report('market.mounts', 'stableNotAllowed')
  }
  const seenMounts = new Set<string>()
  mounts.forEach((id, index) => {
    const path = `market.mounts.${index}`
    const cited = cardsById.get(id)
    if (!cited) report(path, 'unknownCard')
    else if (cited.type !== 'mount') report(path, 'notAMount')
    else if (seenMounts.has(id)) report(path, 'duplicateMount')
    seenMounts.add(id)
  })
}

/** REQ-155 (README 26): tipos sem repetição e criatura. */
function checkMount(card: TMountCard, report: TReport): void {
  if (
    card.mountTypes.length === 0 ||
    new Set(card.mountTypes).size !== card.mountTypes.length
  ) {
    report('mountTypes', 'mountTypesInvalid')
  }
  if (card.creature.trim() === '') report('creature', 'creatureRequired')
}

function checkKebab(value: string | null, field: string, report: TReport) {
  if (value !== null && !SLUG.test(value)) report(field, 'notKebabCase')
}

/** README 3.4, D-74 (REQ-82). As cartas citadas são procuradas em `cardsById`. */
function checkZoneDecks(
  decks: TDimensionCard['rewardDecks'],
  field: 'rewardDecks' | 'eventDecks',
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  const zoneTypes = new Set<string>()
  decks.forEach((deck, index) => {
    const path = `${field}[${index}]`
    if (zoneTypes.has(deck.zoneType))
      report(`${path}.zoneType`, 'duplicateValue')
    zoneTypes.add(deck.zoneType)
    if (deck.cards.length === 0) report(`${path}.cards`, 'empty')
    checkNoDuplicates(
      deck.cards.map((entry) => entry.cardId),
      `${path}.cards`,
      report
    )
    deck.cards.forEach((entry, cardIndex) => {
      const entryPath = `${path}.cards[${cardIndex}]`
      const cited = cardsById.get(entry.cardId)
      if (!cited) {
        report(`${entryPath}.cardId`, 'unknownCard')
      } else if (field === 'rewardDecks' && !isRewardCard(cited)) {
        report(`${entryPath}.cardId`, 'notARewardCard')
      } else if (
        field === 'eventDecks' &&
        cited.type !== 'randomEvent' &&
        cited.type !== 'combatEvent'
      ) {
        report(`${entryPath}.cardId`, 'notAnEventCard')
      } else if (
        field === 'eventDecks' &&
        cited.type === 'randomEvent' &&
        cited.escapeThreshold === undefined
      ) {
        report(`${entryPath}.cardId`, 'randomEventNotExecutable')
      }
      if (!isIntegerBetween(entry.copies, 1, Infinity)) {
        report(`${entryPath}.copies`, 'outOfRange')
      }
    })
  })
}

export function isEventDeckCard(card: TCard): boolean {
  return (
    card.type === 'combatEvent' ||
    (card.type === 'randomEvent' && card.escapeThreshold !== undefined)
  )
}

export function checkDimensionCompletion(
  card: TDimensionCard,
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  const completion = card.completion
  if (!completion) return

  const { zoneTitle, requirement, grandPrize, finalBoss } = completion
  if (
    ![...cardsById.values()].some(
      (zone) =>
        zone.type === 'zone' &&
        zone.collectionId === card.collectionId &&
        zone.title === zoneTitle
    )
  ) {
    report('completion.zoneTitle', 'unknownCompletionZone')
  }

  if (requirement.length === 0) report('completion.requirement', 'empty')
  const seen = new Set<string>()
  requirement.forEach(({ cardId, count, hint }, index) => {
    const path = `completion.requirement.${index}`
    const item = cardsById.get(cardId)
    if (item?.type !== 'item' || !item.completionItem) {
      report(`${path}.cardId`, 'completionItemRequired')
    }
    if (seen.has(cardId)) report(`${path}.cardId`, 'duplicateValue')
    seen.add(cardId)
    if (!isIntegerBetween(count, 1, Infinity))
      report(`${path}.count`, 'outOfRange')
    if (hint && hint.length > COMPLETION_HINT_MAX_LENGTH)
      report(`${path}.hint`, 'hintTooLong')
  })

  grandPrize.cards.forEach(({ cardId, copies }, index) => {
    const path = `completion.grandPrize.cards.${index}`
    const prize = cardsById.get(cardId)
    if (
      prize?.type !== 'attribute' &&
      prize?.type !== 'equipment' &&
      prize?.type !== 'mount' &&
      !(prize?.type === 'item' && !prize.completionItem)
    ) {
      report(`${path}.cardId`, 'invalidGrandPrizeCard')
    }
    if (!isIntegerBetween(copies, 1, Infinity))
      report(`${path}.copies`, 'outOfRange')
  })
  if (!isIntegerBetween(grandPrize.gold, 0, Infinity)) {
    report('completion.grandPrize.gold', 'outOfRange')
  }

  if (finalBoss === null) return
  if (finalBoss.title.trim() === '')
    report('completion.finalBoss.title', 'empty')
  const outcome = { text: '', steps: [] }
  for (const field of combatExecutionFields({
    ...finalBoss,
    goodOutcome: outcome,
    badOutcome: outcome,
  })) {
    report(`completion.finalBoss.${field}`, 'invalidFinalBossEnemy')
  }
}

export function isExecutableCombatEvent(
  card: TCard | undefined
): card is TCombatEventCard {
  return (
    card?.type === 'combatEvent' && combatExecutionFields(card).length === 0
  )
}

export function combatExecutionFields(
  card: TCombatEventCard | TQuestCombat
): string[] {
  const fields = new Set<string>()
  checkCombatEvent(card, (field) =>
    fields.add(field.replace(/\[(\d+)\]/g, '.$1'))
  )
  for (const field of ['goodOutcome', 'badOutcome'] as const) {
    const outcome = card[field]
    if (outcome.steps === undefined) {
      // REQ-242: `text` vazio sem passos é «sem desfecho»; só texto é legado.
      if (outcome.text !== '') fields.add(field)
      continue
    }
    outcome.steps.forEach((step, index) => {
      if (step.type === 'effect') {
        checkEventOutcomeEffect(
          step.effect,
          `${field}.steps.${index}.effect`,
          (path) => fields.add(path.replace(/\[(\d+)\]/g, '.$1'))
        )
      }
    })
  }
  card.enemies.forEach(({ abilities }, index) => {
    abilities.forEach((ability, abilityIndex) => {
      const path = `enemies.${index}.abilities.${abilityIndex}`
      if (!ability.id) fields.add(`${path}.id`)
      else {
        if (ability.timing === 'outsideCombat') fields.add(`${path}.timing`)
        checkEnemyAbilityExecution(ability, path, (field) => fields.add(field))
      }
    })
  })
  return [...fields]
}

function checkRandomEvent(
  card: TRandomEventCard,
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  if (card.requirements.length === 0) report('requirements', 'empty')
  const executable = card.escapeThreshold !== undefined
  const ids = new Set<string>()
  card.requirements.forEach((requirement, index) => {
    const path = `requirements[${index}]`
    if (!('kind' in requirement)) {
      if (executable) report(path, 'randomEventNotExecutable')
      return
    }
    if (!executable) report('escapeThreshold', 'randomEventNotExecutable')
    if (requirement.id.trim() === '') report(`${path}.id`, 'empty')
    if (requirement.text.trim() === '') report(`${path}.text`, 'empty')
    if (ids.has(requirement.id)) report(`${path}.id`, 'duplicateValue')
    ids.add(requirement.id)
    if (
      requirement.kind === 'attributes' &&
      requirement.any +
        Object.values(requirement.specific).reduce(
          (sum, count) => sum + count,
          0
        ) ===
        0
    ) {
      report(path, 'empty')
    }
    if (requirement.kind !== 'attributes' && requirement.kind !== 'minimum') {
      checkEventCost(requirement, path, report)
    }
  })
  for (const field of ['goodOutcome', 'badOutcome'] as const) {
    const outcome = card[field]
    if (!('steps' in outcome)) {
      if (executable) report(field, 'randomEventNotExecutable')
      continue
    }
    if (!executable) report('escapeThreshold', 'randomEventNotExecutable')
    outcome.steps.forEach((step, index) => {
      if (step.type === 'effect') {
        checkEventOutcomeEffect(
          step.effect,
          `${field}.steps[${index}].effect`,
          report
        )
      }
      if (step.type !== 'grantReward' && step.type !== 'searchReward') return
      const cited = cardsById.get(step.cardId)
      const path = `${field}.steps[${index}].cardId`
      if (!cited) report(path, 'unknownCard')
      else if (!isRewardCard(cited)) report(path, 'notARewardCard')
    })
  }
}

export function checkQuestReferences(
  card: TZoneCard | TZoneQuestCard,
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  if (card.type === 'zone') {
    const deck = card.questDeck ?? []
    deck.forEach((id, index) => {
      const quest = cardsById.get(id)
      if (
        quest?.type !== 'zoneQuest' ||
        quest.collectionId !== card.collectionId
      ) {
        report(`questDeck.${index}`, 'questCardInvalid')
      }
    })
    return
  }

  const zones = [...cardsById.values()].filter(
    (entry): entry is TZoneCard =>
      entry.type === 'zone' && entry.collectionId === card.collectionId
  )
  card.stages.forEach((stage, index) => {
    const path = `stages.${index}`
    const location = stage.location
    if (
      location.type === 'zoneTitle' &&
      !zones.some((zone) => zone.title === location.title)
    ) {
      report(`${path}.location.title`, 'questZoneTitleMissing')
    }
    if (
      location.type === 'zoneType' &&
      !zones.some((zone) => zone.zoneType === location.zoneType)
    ) {
      report(`${path}.location.zoneType`, 'questZoneTypeMissing')
    }
    if (stage.type === 'randomEvent') {
      const event = cardsById.get(stage.eventCardId)
      if (!isQuestRandomEvent(event, card.collectionId, cardsById)) {
        report(`${path}.eventCardId`, 'questEventInvalid')
      }
    }
    if (stage.type === 'combatEvent') {
      checkQuestRewardReferences(
        stage.combat.goodOutcome.steps,
        `${path}.combat.goodOutcome.steps`,
        card.collectionId,
        cardsById,
        report
      )
      checkQuestRewardReferences(
        stage.combat.badOutcome.steps,
        `${path}.combat.badOutcome.steps`,
        card.collectionId,
        cardsById,
        report
      )
    }
  })
  checkQuestRewardReferences(
    card.rewards,
    'rewards',
    card.collectionId,
    cardsById,
    report
  )
}

function isQuestRandomEvent(
  card: TCard | undefined,
  collectionId: string,
  cardsById: ReadonlyMap<string, TCard>
): boolean {
  if (
    card?.type !== 'randomEvent' ||
    card.collectionId !== collectionId ||
    card.escapeThreshold === undefined
  ) {
    return false
  }
  let valid = true
  checkRandomEvent(card, cardsById, () => {
    valid = false
  })
  return valid
}

function checkQuestRewardReferences(
  steps: readonly TRandomEventOutcomeStep[],
  path: string,
  collectionId: string,
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  steps.forEach((step, index) => {
    if (step.type !== 'searchReward' && step.type !== 'grantReward') return
    const reward = cardsById.get(step.cardId)
    if (!reward || reward.collectionId !== collectionId)
      report(`${path}.${index}.cardId`, 'unknownCard')
    else if (!isRewardCard(reward))
      report(`${path}.${index}.cardId`, 'notARewardCard')
  })
}

export function questReferenceIds(card: TZoneQuestCard): string[] {
  const rewards = [...card.rewards]
  const references = new Set<string>()
  for (const stage of card.stages) {
    if (stage.type === 'randomEvent') references.add(stage.eventCardId)
    if (stage.type === 'combatEvent') {
      rewards.push(
        ...stage.combat.goodOutcome.steps,
        ...stage.combat.badOutcome.steps
      )
    }
  }
  for (const step of rewards) {
    if (step.type === 'searchReward' || step.type === 'grantReward')
      references.add(step.cardId)
  }
  return [...references]
}

function checkQuestDeck(
  card: TZoneCard,
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  const seen = new Set<string>()
  const deck = card.questDeck ?? []
  deck.forEach((id, index) => {
    if (seen.has(id)) report(`questDeck.${index}`, 'duplicateValue')
    seen.add(id)
  })
  checkQuestReferences(card, cardsById, report)
}

function checkZoneQuest(
  card: TZoneQuestCard,
  cardsById: ReadonlyMap<string, TCard>,
  report: TReport
): void {
  checkQuestReferences(card, cardsById, report)
  if (!card.stages.length) report('stages', 'empty')
  card.stages.forEach((stage, index) => {
    if (stage.type !== 'combatEvent') return
    for (const field of combatExecutionFields(stage.combat)) {
      report(`stages.${index}.combat.${field}`, 'combatEventNotExecutable')
    }
  })
  card.rewards.forEach((step, index) => {
    if (step.type !== 'effect') return
    const path = `rewards.${index}.effect`
    checkEventOutcomeEffect(step.effect, path, report)
    if (
      step.effect.duration.kind !== 'immediate' ||
      step.effect.activation.some(
        ({ kind }) => kind !== 'gainGold' && kind !== 'gainPeak'
      )
    ) {
      report(path, 'questRewardEffectInvalid')
    }
  })
}

/** Tipos que entram em deck de recompensas (REQ-82). */
export function isRewardCard(card: TCard): boolean {
  return (
    card.type === 'attribute' ||
    card.type === 'equipment' ||
    card.type === 'item' ||
    card.type === 'mount'
  )
}

/** README 14.1, 18.1 */
function checkCombatEvent(
  card: TCombatEventCard | TQuestCombat,
  report: TReport
): void {
  if (card.enemies.length === 0) report('enemies', 'empty')

  card.enemies.forEach((enemy, index) => {
    const path = `enemies[${index}]`
    checkAbilities(enemy.abilities, `${path}.abilities`, report, true)
    enemy.abilities.forEach((ability, abilityIndex) => {
      if (ability.id !== undefined && ability.classRestriction.length > 0) {
        report(
          `${path}.abilities[${abilityIndex}].classRestriction`,
          'invalidAbility'
        )
      }
    })
    enemy.combatRules?.preferredAbilityIds?.forEach((id, preferredIndex) => {
      if (!enemy.abilities.some((ability) => ability.id === id)) {
        report(
          `${path}.combatRules.preferredAbilityIds[${preferredIndex}]`,
          'unknownAbility'
        )
      }
    })

    if (enemy.enemyTypes.length === 0) {
      report(`${path}.enemyTypes`, 'empty')
    }
    checkNoDuplicates(enemy.enemyTypes, `${path}.enemyTypes`, report)
    if (!isIntegerBetween(enemy.health, 1, Infinity)) {
      report(`${path}.health`, 'outOfRange')
    }
    for (const modifier of MODIFIERS) {
      if (!isIntegerBetween(enemy.modifiers[modifier], 0, Infinity)) {
        report(`${path}.modifiers.${modifier}`, 'outOfRange')
      }
    }
    if (enemy.vigor !== null && !isIntegerBetween(enemy.vigor, 0, Infinity)) {
      report(`${path}.vigor`, 'outOfRange')
    }
  })
}

function checkAbilities(
  abilities: readonly TAbility[],
  path: string,
  report: TReport,
  ofEnemy = false
): void {
  const ids = new Set<string>()
  abilities.forEach((ability, index) => {
    if (ability.id === undefined) return
    const field = `${path}[${index}]`
    checkAbility(ability, field, report, ofEnemy)
    if (ids.has(ability.id)) report(`${field}.id`, 'duplicateValue')
    ids.add(ability.id)
  })
}

/** As regras de uma habilidade sozinha (FEAT-13, FEAT-42); `field` vazio = a raiz. */
function checkAbility(
  ability: TExecutableAbility,
  field: string,
  report: TReport,
  ofEnemy: boolean
): void {
  if (
    checkAbilityReveal(ability, field, report) &&
    ('holder' in ability ? ability.holder !== 'player' : ofEnemy)
  )
    report(field + '.holder', 'invalidAbility')
  checkAbilityBoostBan(ability, ofEnemy, field, report)
  checkAbilityPaymentRestrictions(ability, field, report)
  checkAbilityDurations(ability, field, report)
  checkAbilitySourcedEffects(ability, field, report)
  if ((ability.form === 'channeled') !== (ability.channel !== null)) {
    report(`${field}.channel`, 'invalidAbility')
  }
  if ((ability.form === 'continuous') === (ability.duration === null)) {
    report(`${field}.duration`, 'invalidAbility')
  }
  if (ability.form === 'passive' && ability.cost.length > 0) {
    report(`${field}.cost`, 'invalidAbility')
  }
  if (
    (ability.form === 'area' || ability.channel?.releaseForm === 'area') &&
    ability.power !== null &&
    ability.target !== 'allOpponents'
  ) {
    report(`${field}.target`, 'invalidAbility')
  }
  checkAbilityAmplify(ability, field, ofEnemy, report)
}

/** REQ-259: as regras da habilidade da lista global, com o caminho a partir da raiz dela. */
export function abilityRuleIssues(
  ability: TExecutableAbility,
  ofEnemy: boolean
): { field: string; reason: TCatalogIssueReason }[] {
  const issues: { field: string; reason: TCatalogIssueReason }[] = []
  checkAbility(
    ability,
    '',
    (field, reason) => issues.push({ field: field.replace(/^\./, ''), reason }),
    ofEnemy
  )
  return issues
}

/** REQ-250 (README 17.2 regra 8, D-203). */
function checkAbilityAmplify(
  ability: TExecutableAbility,
  field: string,
  ofEnemy: boolean,
  report: TReport
): void {
  const amplify = ability.amplify
  if (amplify === null || amplify === undefined) return
  const path = `${field}.amplify`
  if (ofEnemy || ability.form === 'passive') {
    report(path, 'amplifyNotAllowed')
    return
  }

  if (amplify.unitCost.length === 0) {
    report(`${path}.unitCost`, 'empty')
  } else if (amplify.unitCost.length > AMPLIFY_MAX_UNIT_COST_ITEMS) {
    report(`${path}.unitCost`, 'outOfRange')
  }
  amplify.unitCost.forEach((cost, index) => {
    const costPath = `${path}.unitCost[${index}]`
    if (!(AMPLIFY_COST_KINDS as readonly string[]).includes(cost.kind)) {
      report(`${costPath}.kind`, 'amplifyCostKindInvalid')
    } else if (
      (cost.kind === 'donateLife' || cost.kind === 'payGold') &&
      (typeof cost.amount !== 'number' ||
        !isIntegerBetween(cost.amount, 1, Infinity))
    ) {
      report(`${costPath}.amount`, 'outOfRange')
    }
  })

  if (!isIntegerBetween(amplify.maxUnits, 1, AMPLIFY_MAX_UNITS)) {
    report(`${path}.maxUnits`, 'outOfRange')
  }
  if (!isIntegerBetween(amplify.powerPerUnit, 0, Infinity)) {
    report(`${path}.powerPerUnit`, 'outOfRange')
  } else if (
    amplify.powerPerUnit === 0 &&
    amplify.effectsPerUnit.length === 0
  ) {
    report(`${path}.powerPerUnit`, 'amplifyGainRequired')
  } else if (amplify.powerPerUnit > 0 && ability.power === null) {
    report(`${path}.powerPerUnit`, 'amplifyPowerRequired')
  }
  if (amplify.text.trim() === '') report(`${path}.text`, 'empty')
  amplify.effectsPerUnit.forEach((effect, index) => {
    const effectPath = `${path}.effectsPerUnit[${index}]`
    if (effect.trigger !== null) {
      report(`${effectPath}.trigger`, 'amplifyEffectInvalid')
    }
    if (effect.cost.length > 0) {
      report(`${effectPath}.cost`, 'amplifyEffectInvalid')
    }
  })
}

function checkNoDuplicates(
  values: readonly string[],
  field: string,
  report: TReport
): void {
  if (new Set(values).size !== values.length) report(field, 'duplicateValue')
}

function isIntegerBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max
}
