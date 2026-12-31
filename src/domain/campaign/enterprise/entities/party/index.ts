import { addToInventory } from '../../inventory'
import {
  boostOptions,
  boostBonus,
  type TAttackBoostPreview,
} from '../../combat/boost'
import type { TAutomaticTurnEvent } from '../../ai-turn/public-events'
import type { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { type Either, left, right } from '@/core/error/either'
import { AggregateRoot } from '@/core/pattern/aggregate-root'
import type { IdGenerator } from '@/core/ports/id-generator'
import { type RngState, SeededRng } from '@/core/rng/seeded-rng'
import {
  parseBuild,
  type TBuildEntry,
  type TBuildFieldReason,
} from '@/domain/catalog/enterprise/build-input'
import {
  checkStartingBuild,
  type TBuildIssueReason,
} from '@/domain/catalog/enterprise/check-starting-build'
import { commercialCollectionsOf } from '@/domain/catalog/enterprise/commercial-collections'
import {
  isClassActive,
  isSpecializationActive,
} from '@/domain/catalog/enterprise/class-lock'
import {
  combatExecutionFields,
  isExecutableCombatEvent,
} from '@/domain/catalog/enterprise/catalog-integrity'
import { checkDimensionComposition } from '@/domain/catalog/enterprise/dimension-composition'
import { questReferenceIds } from '@/domain/catalog/enterprise/catalog-integrity'
import type {
  TAttribute,
  TAttributeCard,
  TCard,
  TClassDefinition,
  TPlayerClass,
  TDimensionCard,
  TElement,
  TEquipmentCard,
  TEquipmentSlot,
  TCombatEventCard,
  TExecutableAbility,
  TItemCard,
  TMountCard,
  TRandomEventOutcomeStep,
  TStarterDeckEntry,
  TZoneAction,
  TZoneCard,
  TZoneQuestCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  classifyAttributeArt,
  ELEMENTS,
  EQUIPMENT_SLOTS,
} from '@/domain/catalog/enterprise/value-objects/card'
import { ENEMY_INFO } from '@/domain/catalog/enterprise/value-objects/effect'
import type {
  TEffect,
  TTrigger,
  TZoneEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'
import {
  combatAurasOf,
  strongestAuras,
  dependsOnTarget,
  type TCombatAura,
  wearsMatching,
  type TUsedAbility,
} from '@/domain/campaign/enterprise/passive-effects'
import {
  boostedEffect,
  hitsAllEnemies,
  servesAllies,
} from '@/domain/campaign/enterprise/effect-bonus'
import {
  passiveActivationsOf,
  passiveSourcesOf,
} from '@/domain/campaign/enterprise/passive-effects/sources'
import {
  activeSpecializations,
  artistBonus,
  registerTurnUse,
  specializationKey,
  type TSpecializationSource,
  type TStatusSource,
  turnEffectKey,
  withSpecializationContent,
} from '@/domain/campaign/enterprise/specializations'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'

import {
  isExecutableActivation,
  isStatusDuration,
  prepareEffect,
  type TActivateRefusal,
  type TActivatableEffect,
} from '../../activatable-effects'
import { moveRoutes } from '../../connected-zones'
import {
  attackTarget,
  attacksPerTurn,
  combatAttackTargets,
  combatBoostTargets,
  combatActiveStatuses,
  combatAbilityUsage,
  usageMatchesSlot,
  combatIsTerminal,
  combatTurnStarted,
  createCombat,
  currentEnemyBlock,
  cycleOrder,
  nextCombatTurn,
  enemyWithModifiers,
  withEnemyAura,
  type CombatGroupParticipant,
  enemyDefeatNotices,
  registerCombatAbility,
  releasesCharges,
  effectLimitReached,
  registerEffectUse,
  tickPoison,
  applyEnemyEffect,
  resolvePlayerAbility,
  resolveCombatTurn,
  enemyTarget,
  type TCombatRefusal,
  type TCombatState,
  type CombatNotice,
  type TCombatUpdate,
  healthReporter,
} from '../../combat'
import {
  abilitySlotOf,
  adventureAbilityKey,
  abilityWithModifiers,
  usedAbilityOf,
  amplifiedAbility,
  abilityEffectDuration,
  abilityEffectStatus,
  applyAbilityEffect,
  equippedAbility,
  matchesAbilityUse,
  type TAbilitySlot,
} from '../../combat/abilities'
import { debuffBoostOf } from '../../combat/debuff-boost'
import {
  cooldownReason,
  costBlockReason,
  peakReason,
  UNAVAILABLE_REASONS,
} from '../../combat/unavailable'
import {
  describeAbilityPayment,
  describeAmplify,
  payAbility,
  payAbilityAmplified,
  discardHand,
} from '../../combat/payment'
import {
  abilityMatchesOwner,
  abilitySourceWorks,
  effectiveModifiers,
  equipmentWorks,
  mountAbilitiesWork,
  modifierBreakdown,
  type TEffectiveModifiersInput,
} from '../../effective-modifiers'
import {
  applyClassTechnique,
  classTechniquesOf,
  type TClassTechnique,
  type TClassTechniqueRefusal,
} from '../../class-technique'
import { applyActivations } from '../../effect-activation'
import type { TPartyEvent } from '../../events/party-events'
import {
  applyEquipmentState,
  copySlot,
  elementBonusesOf,
  withWornState,
  wornStateOf,
} from '../../equipment-state'
import {
  chosenOptions,
  type TEffectChoice,
  type TEffectChoiceRefusal,
} from '../../effect-choice'
import { zoneMomentEffects, type TZoneMoment } from '../../zone-moments'
import { helperAvatarId } from '../../helper-avatar'
import type { TInventorySlot } from '../../inventory'
import {
  holdingsIn,
  mountCardOf,
  adjustFolders,
  freeFolderCopies,
  receiveCapacitiesOf,
  receiveCard,
  transferMount,
  type TReceiveSpace,
  type TMountLimboEntry,
  type TMountLimboSink,
} from '../../mount'
import {
  missingCompletionItems,
  simulateTrade,
  validTradeOffer,
  type TPendingTrade,
  type TTradeContext,
  type TTradeOffer,
  type TTradeOutcome,
  type TTradeRefusal,
  type TTradeResolution,
} from '../../trade'
import {
  applyBlacksmithOperations,
  artificerActive,
  describeBlacksmith,
  type TBlacksmithRefusal,
  type TBlacksmithView,
} from '../../blacksmith'
import { assembleMap, type TMapZone, type TPartyMap } from '../../map-assembly'
import {
  applyMarketOperations,
  describeMarket,
  type TMarketRefusal,
  type TMarketView,
} from '../../market-trade'
import {
  capacitiesOf,
  decayMarkets,
  drawMarkets,
  marketZonesOf,
  marketCandidatesOf,
  type TMarket,
  type TMarketCandidate,
  type TMarketPoolEntry,
} from '../../markets'
import {
  acceptsGenericQuests,
  describeGenericQuest,
  describeZoneQuest,
  orderedQuestIds,
  questBoard,
  questDrawPile,
  questOffer,
  zoneQuest,
  type TGenericQuestAction,
  type TOpenGenericQuest,
  type TQuestAction,
  type TQuestRefusal,
  type TOpenZoneQuest,
  type TZoneQuestAttempt,
  type TZoneQuestChoice,
} from '../../zone-quests'
import type {
  TPrepareOperation,
  TRecoverOption,
  TBlacksmithOperation,
  TMarketOperation,
  TVaultOperation,
  TRandomEventAction,
  TClassTechniqueIntent,
  TCombatAction,
  TCombatTechniqueAction,
  TPartyAction,
  TResolveEffectChoiceAction,
  TResolveTriggeredEffectAction,
} from '../../party-action'
import {
  eventPayment,
  failedMinimums,
  handCopiesOf,
  isExecutableEvent,
  reconcileHand,
  requirementProgress,
  type TEscapeReceipt,
  type TEventDeck,
  type TEventEncounter,
  type TEventRefusal,
  type TEventResult,
  type TExecutableEvent,
} from '../../random-event'
import type { TPartyTurn } from '../../party-turn'
import {
  countPlayTime,
  playTimeSeconds,
  settlePlayTime,
  type TPlayTime,
  type TPlayTimeState,
} from '../../play-time'
import {
  combatStatusesAfterEnd,
  combatStatusesAfterTurn,
  growRepeatedStatus,
  renewStatus,
  statusAfterTurn,
  statusesAfterAbility,
  type TPlayerStatus,
} from '../../player-status'
import {
  drawReserve,
  rewardSpaces,
  type TPendingReward,
  type TResolveRewardAction,
  type TRewardDelivery,
  type TRewardDiscard,
  type TRewardOrigin,
  type TRewardRefusal,
} from '../../rewards'
import { shuffle } from '../../shuffle'
import {
  createStartingPlayer,
  defaultModifiers,
  sortedByCardId,
} from '../../starting-player'
import {
  assembleRewardDecks,
  scavengeTargets,
  type TPartyRewardDeck,
} from '../../scavenge'
import { rollTurnOrder } from '../../turn-order'
import {
  applyVaultOperations,
  removeFromInventory,
  type TVaultRefusal,
} from '../../vault'
import {
  boosterCandidatesOf,
  drawBoosterCards,
  isBooster,
  placeBoosterInPrepare,
} from '../../booster'
import {
  maxHealthOf,
  PartyMember,
  type TPlayerState,
  type TScavengeExtra,
} from '../party-member'
import {
  paymentRestrictionsOf,
  restrictedDebit,
  type TPaymentRestricted,
} from '../../payment-restrictions'

/** Slots de onde saem habilidades: os de equipamento e a montaria (REQ-157). */
const ABILITY_SLOTS: readonly TAbilitySlot[] = [...EQUIPMENT_SLOTS, 'mount']

/** A montaria não tem etiquetas (D-150 b). */
const tagsOf = (card: TEquipmentCard | TMountCard) =>
  card.type === 'equipment' ? card.tags : []

/** Limites de CONTRATO FEAT-05 (`CreatePartyRequest`, D-30). */
export const PARTY_NAME_MAX_LENGTH = 40
export const CHARACTER_NAME_MAX_LENGTH = 24

/** Máquina de estados do save (D-27); `frozen` entra na FEAT-19. */
export type TPartyStatus = 'idle' | 'inSession' | 'frozen'

/** Motivos de CONTRATO FEAT-05/FEAT-06 (`PartyInvalidDetails`). */
export type TPartyIssue =
  | { field: null; reason: 'invalidBody' }
  | {
      field: 'name' | 'characterName'
      reason: 'required' | 'notString' | 'blank' | 'tooLong'
    }
  | { field: 'playerClass'; reason: 'required' | 'notString' | 'unknownClass' }
  | { field: 'techniqueAttribute'; reason: 'notString' | 'notEssential' }
  | { field: 'avatarId'; reason: 'notString' | 'unknownAvatar' }
  /** FEAT-39: `build` ou `build.N.campo` (a forma, de `parseBuild`) e `build` (as regras). */
  | {
      field: string
      reason: TBuildFieldReason | TBuildIssueReason
    }
  | {
      field: 'aiHelperCount'
      reason:
        'notInteger' | 'outOfRange' | 'belowMinPlayers' | 'aboveMaxPlayers'
    }

/** Por que a criação falhou: dados do pedido (REQ-17, REQ-35) ou conteúdo (REQ-36). */
export type TCreatePartyFailure =
  | { type: 'invalid'; issues: TPartyIssue[] }
  | {
      type: 'dimensionInvalid'
      dimensionCardId: string | null
      problems: string[]
    }

/** Por que o Ajustar deck foi recusado (REQ-66; D-71). */
export type TAdjustDeckRefusal =
  | TPaymentRestricted
  | 'sessionNotActive'
  | 'noActionPoints'
  | { reason: 'notOwned' | 'copyLimitExceeded'; cardId: string }
  | 'buildBelowMinimum'
  | 'tcgFolderFull'

/** Por que o Preparar foi recusado (REQ-74; D-79). */
export type TPrepareRefusal =
  | 'sessionNotActive'
  | TActivateRefusal
  | {
      cardId?: never
      reason:
        | 'notInInventory'
        | 'notEquipment'
        | 'peakRequirementNotMet'
        | 'classRestricted'
        | 'shieldBlocked'
        | 'inventoryFull'
        | 'slotEmpty'
        | 'notBooster'
        | 'tcgFolderFull'
        | 'boosterEmpty'
        | 'noMount'
        | 'notOwned'
    }

/** Por que o Usar cofre foi recusado (REQ-88; D-82). */
export type TUseVaultRefusal =
  | TPaymentRestricted
  | 'sessionNotActive'
  | 'noActionPoints'
  | 'zoneActionUnavailable'
  | TVaultRefusal

/** Por que o Ir ao Mercado foi recusado (REQ-140; D-118). */
export type TVisitMarketRefusal =
  | TPaymentRestricted
  | 'sessionNotActive'
  | 'noActionPoints'
  | 'zoneActionUnavailable'
  | TMarketRefusal

/** Por que o Ir ao Ferreiro foi recusado (REQ-149; D-132). */
export type TVisitBlacksmithRefusal =
  | TPaymentRestricted
  | 'sessionNotActive'
  | 'noActionPoints'
  | 'zoneActionUnavailable'
  | TBlacksmithRefusal

/** Por que a Oficina do Artífice foi recusada (REQ-153). */
export type TArtificerWorkshopRefusal =
  | TPaymentRestricted
  | 'sessionNotActive'
  | 'noActionPoints'
  | 'artificerInactive'
  | TBlacksmithRefusal

/** Por que o Vasculhar foi recusado (REQ-92; D-88). */
export type TScavengeRefusal =
  | TPaymentRestricted
  | 'sessionNotActive'
  | 'noActionPoints'
  | 'zoneActionUnavailable'
  | 'notScavengeable'
  | 'inventoryFull'

/** Doação do laboratório já resolvida no catálogo (REQ-77; D-78, D-79). */
export type TLabGrant =
  | {
      type: 'card'
      card: TEquipmentCard | TItemCard | TAttributeCard | TMountCard
      quantity: number
    }
  | { type: 'gold'; amount: number }

/** Dimensão do grupo (D-42; CONTRATO `PartyDimension`). */
export type TPartyDimension = Readonly<{
  dimensionCardId: string
  commercialCollectionIds?: readonly string[]
  startingCityZoneId: string
  map: TPartyMap
}>

type TPartyDimensionSuccessor = {
  dimension: TDimensionCard
  cards: readonly TCard[]
  marketCards?: readonly TCard[]
}

type EquipmentEffectOrigin = {
  type: 'equipment'
  cardId: string
  equipmentSlot: TEquipmentSlot
}

type TriggerSourceOrigin =
  | EquipmentEffectOrigin
  | (Omit<EquipmentEffectOrigin, 'type'> & {
      type: 'equipmentAbility'
      abilityId: string
    })
  | { type: 'inventory'; cardId: string }
  /** A carta da montaria e suas habilidades (REQ-157; CONTRATO FEAT-18 v0.89). */
  | { type: 'mount'; cardId: string }
  | { type: 'mountAbility'; cardId: string; abilityId: string }
  /** Especialização com a trava cumprida (REQ-344; CONTRATO FEAT-60). */
  | ({ type: 'specialization' } & TSpecializationSource)

const originCardId = (origin: TriggerSourceOrigin) =>
  origin.type === 'specialization' ? null : origin.cardId

const originSource = (origin: TriggerSourceOrigin): TStatusSource =>
  origin.type === 'specialization'
    ? { classId: origin.classId, specializationId: origin.specializationId }
    : origin.cardId

const limitKey = ({
  sourceKey,
  effectIndex,
}: Pick<PendingTriggeredEffect, 'sourceKey' | 'effectIndex'>) =>
  `${sourceKey}:${effectIndex}`

type UsedTriggerAbility = {
  slot: TAbilitySlot
  abilityId: string
  includeOwnEffects: boolean
  hitTargets?: readonly string[]
  advantageTargets?: readonly string[]
}

type PendingTriggeredEffect = {
  sourceKey: string
  effectIndex: number
  effectId: string
  usedAbility?: { slot: TAbilitySlot; abilityId: string }
  targetIds?: readonly string[]
}

type EligibleTriggeredEffect = PendingTriggeredEffect & {
  origin: TriggerSourceOrigin
  effect: TEffect | TZoneEffect
  ability?: TExecutableAbility
}

type TriggeredEffectOption = {
  effectId: string
  origin: TriggerSourceOrigin & { effectIndex: number }
  text: string
} & (
  | { mode: 'automatic'; paymentCosts: [] }
  | {
      mode: 'optional'
      paymentCosts: NonNullable<
        ReturnType<typeof describeAbilityPayment>
      >['paymentCosts']
      canPay: boolean
    }
)

type TriggeredEffectChoice = {
  choiceId: string
  memberId: string
  decisionDeadlineAt: null
  effects: TriggeredEffectOption[]
}

type TriggerContinuation =
  | { type: 'combatTurn' | 'combatEscape' }
  | {
      type: 'combatEntry'
      id: string
      card: TCombatEventCard
      finalBoss?: true
    }

type CombatRecruitmentEntry = {
  combatId: string
  card: TCombatEventCard
  initiatorMemberId: string
  finalBoss?: true
}

type CombatRecruitmentDecision = {
  id: string
  combatId: string
  memberId: string
} & (
  | { type: 'roster'; candidateMemberIds: string[] }
  | { type: 'invite'; initiatorMemberId: string; cardTitle: string }
)

type CombatOrderDecision = {
  type: 'order'
  id: string
  combatId: string
  memberId: string
  defaultMemberIds: string[]
  alternativeMemberOrders: string[][]
}

type CombatRecruitment = CombatRecruitmentEntry &
  (
    | {
        phase: 'recruiting'
        decision: CombatRecruitmentDecision
        answers: CombatInviteAnswer[]
      }
    | {
        phase: 'confirmed'
        participantMemberIds: string[]
        decision?: CombatOrderDecision
      }
  )

type CombatInviteAnswer = { memberId: string; accept: boolean }

type CombatRecruitmentPause<T extends CombatRecruitmentDecision['type']> =
  Extract<CombatRecruitment, { phase: 'recruiting' }> & {
    decision: Extract<CombatRecruitmentDecision, { type: T }>
  }

type CombatRecruitmentRefusal =
  | 'combatCandidateIneligible'
  | 'combatDecisionExpired'
  | 'combatDecisionNotOwned'
  | 'combatRecruitmentClosed'
  | 'combatOrderInvalid'

type CombatEntryMode = 'recruit' | 'solo'

type PendingTriggeredEffects = {
  effects: PendingTriggeredEffect[]
  choice: TriggeredEffectChoice
  continuation?: TriggerContinuation
  defeats?: CombatNotice[]
}

function extraAttacksOf(activations: TEffect['activation']) {
  return activations.reduce(
    (count, entry) =>
      entry.kind === 'extraAttack' ? count + entry.count : count,
    0
  )
}

/** Um dos custos era doar vida, e a vida caiu de fato (REQ-367). */
function lifeCostNotices(
  costs: TEffect['cost'],
  before: number,
  after: number
): CombatNotice[] {
  return after < before && costs.some(({ kind }) => kind === 'donateLife')
    ? [{ type: 'lifeCostPaid' }]
    : []
}

function triggeredEffectEnemyCount(
  battle?: TCombatState,
  continuation?: TriggerContinuation
) {
  if (battle) return battle.enemies.filter(({ health }) => health > 0).length
  return continuation?.type === 'combatEntry'
    ? continuation.card.enemies.length
    : 0
}

export type TTriggeredEffectRefusal =
  | TPaymentRestricted
  | 'staleTriggeredEffectChoice'
  | 'triggeredEffectUnavailable'
  | 'choicePending'
  | 'paymentInvalid'

export type TCombatResult = {
  finalBoss?: boolean
  combatId: string
  cardId: string
  memberId: string
  resolution: 'victory' | 'defeat' | 'escaped'
  cause: 'enemiesDefeated' | 'playerDown' | 'escapeSucceeded' | 'cycleLimit'
  playerDown: boolean
  peakDelta: number
  participants?: readonly (CombatGroupParticipant & {
    goldGranted: number
    rewardIds: string[]
    respawned: boolean
    skipsNextTurn: boolean
  })[]
}

type OutcomeCursor = { nextStep: number; nextCopy?: number }
export type BoosterQueue = {
  boosterCardId: string
  remaining: readonly string[]
}
type QuestRewardDelivery = {
  steps: readonly TRandomEventOutcomeStep[]
  zoneType: TEventDeck['zoneType']
  cursor: OutcomeCursor
}

type CombatOutcome = {
  card: TCombatEventCard
  zoneType: TEventDeck['zoneType']
  cursor: OutcomeCursor
  startingPeak: number
  victoryPeak: number
  group?: { recipients: string[]; nextRecipient: number }
}

export type TDimensionCompletionResult = {
  completedDimensionCardId: string
  completedDimensionName: string
  completedByMemberId: string
  finalBossDefeated: boolean
  members: {
    memberId: string
    peakDelta: number
    gold: number
    cards: {
      cardId: string
      copies: number
      destination: TReceiveSpace | 'mount'
    }[]
  }[]
  next:
    | { type: 'nextDimension'; dimensionCardId: string; name: string }
    | { type: 'frozen' }
  completedAt: string
  /** `null` = já visto (REQ-304); ausente = conclusão anterior à FEAT-48. */
  playTimeSeconds?: number | null
}

export type TCompletedDimension = Readonly<{
  dimensionCardId: string
  name: string
  completedAt: string
}>

export interface TPartyProps {
  completedDimensions?: readonly TCompletedDimension[]
  /** Tempo na dimensão atual (D-229); ausente = 0, sem marca. */
  playTime?: TPlayTime
  revision?: number
  name: string
  members: PartyMember[]
  hostMemberId: UniqueEntityID
  status: TPartyStatus
  /** Cópia da `GameConfig` na criação (D-11, REQ-23). */
  config: TGameConfigValues
  rngState: RngState
  dimension: TPartyDimension
  /** Decks de recompensas por tipo de zona (README 3.4; REQ-89, D-87). */
  rewardDecks: readonly TPartyRewardDeck[]
  /** Mercados do mapa e pool de singles (REQ-138, REQ-139); ausentes em save antigo. */
  markets?: readonly TMarket[]
  marketPool?: readonly TMarketPoolEntry[]
  eventDecks?: readonly TEventDeck[]
  upgradedCombatDecks?: readonly TEventDeck['zoneType'][]
  /** Chefes de evento vencidos nesta dimensão (README 18.3, REQ-258). */
  defeatedEventBossIds?: readonly string[]
  eventEncounter?: TEventEncounter | null
  combat?: TCombatState | null
  combatRecruitment?: CombatRecruitment
  automaticTurnPaused?: boolean
  lastCombatRecruitmentDecision?: { id: string; combatId: string }
  combatZone?: TEventDeck['zoneType']
  lastCombatResult?: TCombatResult | null
  combatOutcome?: CombatOutcome | null
  pendingTriggeredEffects?: PendingTriggeredEffects | null
  triggeredEffectSequence?: number
  /** Janela de escolha aberta (REQ-377). */
  effectChoice?: TEffectChoice | null
  pendingReward?: TPendingReward | null
  pendingTrade?: TPendingTrade | null
  automaticTradeAttempted?: boolean
  grandPrizeRewards?: readonly TPendingReward[]
  lastDimensionCompletion?: TDimensionCompletionResult | null
  questRewardDelivery?: QuestRewardDelivery
  /** Cartas do booster ainda à espera da entrega pendente, na ordem do sorteio (D-128). */
  boosterQueue?: BoosterQueue
  questAttempt?: TZoneQuestAttempt
  rewardSequence?: number
  /** Ids de membro, do 1º ao último (REQ-33). */
  turnOrder: UniqueEntityID[]
  /** De quem é a vez (D-63, REQ-55). */
  turn: TPartyTurn
  createdAt: Date
  savedAt: Date
}

export interface TCreatePartyInput {
  /** Ainda não validados (REQ-17, REQ-35). */
  name: unknown
  characterName: unknown
  playerClass: unknown
  /** A classe publicada de `playerClass` (ou `null` se não houver). */
  classDefinition: TClassDefinition | null
  /** Cartas de atributo do `starterDeck` da classe. */
  attributeCards: readonly TAttributeCard[]
  /** Ainda não validado; ausente = o primeiro essencial (REQ-320). */
  techniqueAttribute?: unknown
  /** Ainda não validada; ausente = o `starterDeck` da classe (REQ-232). */
  build?: unknown
  /** Todo o conteúdo publicado, para conferir `build` (REQ-232). */
  buildCards?: readonly TCard[]
  /** Ainda não validado; ausente = sem avatar (REQ-202). */
  avatarId?: unknown
  /** Ids da galeria de avatares (REQ-201); sem lista, nenhum id é aceito. */
  avatarIds?: readonly string[]
  /** Só a galeria padrão, para os ajudantes (REQ-309); sem lista, ficam sem avatar. */
  galleryAvatarIds?: readonly string[]
  aiHelperCount?: unknown
  helperClasses?: readonly {
    classDefinition: TClassDefinition
    attributeCards: readonly TAttributeCard[]
  }[]
  /** A Carta de Dimensão publicada de menor `releaseOrder` (ou `null`). */
  dimension: TDimensionCard | null
  /** Zonas publicadas da coleção da dimensão. */
  zones: readonly TZoneCard[]
  dimensionCards?: readonly TCard[]
  /** Elegíveis a single da coleção da dimensão (REQ-138); sem lista, o pool nasce vazio. */
  marketCandidates?: readonly TMarketCandidate[]
  config: TGameConfigValues
  rngState: RngState
  now: Date
}

/** Texto do limite de tentativas do gerador (D-44). */
export const mapAttemptsProblem = (attempts: number): string =>
  `O gerador não montou o mapa dentro do limite de tentativas (mapMaxAttempts = ${attempts}).`

/** O grupo é o save (README 28.1, D-27). */
function isPlayableEvent(card: TCard | undefined): boolean {
  return isExecutableEvent(card) || isExecutableCombatEvent(card)
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}

export class Party extends AggregateRoot<TPartyProps, TPartyEvent> {
  get name(): string {
    return this.props.name
  }

  get members(): readonly PartyMember[] {
    return [...this.props.members]
  }

  /**
   * Nome e efeitos das especializações concedidas, lidos do catálogo (REQ-344).
   * Chamado ao carregar a partida, antes de qualquer regra ou projeção.
   */
  loadSpecializations(classes: readonly TClassDefinition[]): void {
    this.props.members.forEach(({ player }, index) => {
      if (player.specializations?.length)
        this.replaceActor(index, {
          ...player,
          specializations: withSpecializationContent(
            player.specializations,
            classes
          ),
        })
    })
  }

  get hostMemberId(): UniqueEntityID {
    return this.props.hostMemberId
  }

  get status(): TPartyStatus {
    return this.props.status
  }

  /** Congelada na criação; devolvê-la sem copiar é seguro (D-165). */
  get config(): TGameConfigValues {
    return this.props.config
  }

  get rngState(): RngState {
    return this.props.rngState
  }

  get dimension(): TPartyDimension {
    return this.props.dimension
  }

  /** Mercados do mapa, na ordem do mapa (REQ-138); vazio em save antigo. */
  get markets(): readonly TMarket[] {
    return this.props.markets ?? []
  }

  /** Pool de singles com as cópias já saídas de cada carta (REQ-138, REQ-139). */
  get marketPool(): readonly TMarketPoolEntry[] {
    return this.props.marketPool ?? []
  }

  /**
   * Elegíveis a single da coleção vigente (REQ-138, D-125). O caso de uso
   * entrega antes de cada ação: o novo pool (REQ-139) sorteia entre elas e o
   * agregado não conhece o catálogo.
   */
  provideMarketCandidates(candidates: readonly TMarketCandidate[]): void {
    this.marketCandidates = candidates
  }

  get hasSinglesMarkets(): boolean {
    return this.markets.some(({ singles }) => singles)
  }

  private marketCandidates: readonly TMarketCandidate[] = []

  /** Ordem secreta: não trafega (REQ-89). */
  get rewardDecks(): readonly TPartyRewardDeck[] {
    return this.props.rewardDecks
  }

  get eventDecks(): readonly TEventDeck[] {
    return this.props.eventDecks ?? []
  }

  get eventEncounter(): TEventEncounter | null {
    return this.props.eventEncounter ?? null
  }

  get pendingRewards(): readonly TPendingReward[] {
    return this.props.pendingReward
      ? [this.props.pendingReward]
      : (this.props.grandPrizeRewards ?? [])
  }

  get pendingTrade(): TPendingTrade | null {
    return this.props.pendingTrade ?? null
  }

  get automaticTradeAttempted(): boolean {
    return this.props.automaticTradeAttempted ?? false
  }

  markAutomaticTradeAttempted(): void {
    this.props.automaticTradeAttempted = true
  }

  tradeTargets(
    actorId: UniqueEntityID,
    zoneAllowsTrade: TTradeContext['zoneAllowsTrade']
  ) {
    const actor = this.props.members.find(({ id }) => id.equals(actorId))
    if (
      this.tradeOpeningBlock(actorId) ||
      !actor ||
      actor.player.down ||
      !zoneAllowsTrade(actor.player.zoneId)
    )
      return []
    return this.props.members.filter(
      ({ id, player }) =>
        !id.equals(actorId) &&
        !player.down &&
        player.zoneId === actor.player.zoneId
    )
  }

  private tradeOpeningBlock(
    actorId: UniqueEntityID
  ): Extract<TTradeRefusal, string> | null {
    if (this.status !== 'inSession') return 'sessionNotActive'
    if (this.tradeCombatInProgress()) return 'combatInProgress'
    if (
      this.pendingTrade ||
      this.choosing ||
      this.pendingRewards.length ||
      this.eventEncounter ||
      this.questRewardDelivery
    )
      return 'choicePending'
    return actorId.equals(this.props.turn.memberId) ? null : 'notYourTurn'
  }

  openTrade(
    actorId: UniqueEntityID,
    inviteeId: UniqueEntityID,
    tradeId: string,
    expectedRevision: number,
    offer: TTradeOffer,
    context: TTradeContext,
    at: Date
  ): Either<TTradeRefusal, TPendingTrade> {
    if (!validTradeOffer(offer)) return left('invalidTradeOffer')
    const blocked = this.tradeOpeningBlock(actorId)
    if (blocked) return left(blocked)
    if (expectedRevision !== this.revision) return left('staleTradeRevision')

    const initiatorMemberId = actorId.toString()
    const inviteeMemberId = inviteeId.toString()
    const transfer = this.validateTrade(
      initiatorMemberId,
      inviteeMemberId,
      offer,
      context
    )
    if (transfer.isLeft()) return left(transfer.value)
    const pending = {
      id: tradeId,
      initiatorMemberId,
      inviteeMemberId,
      ...transfer.value.offer,
    }
    this.props.pendingTrade = pending
    this.automaticTurnEvents?.push({
      type: 'tradeOpened',
      payload: { tradeId, initiatorMemberId, inviteeMemberId },
    })
    this.props.savedAt = at
    return right(pending)
  }

  resolveTrade(
    actorId: UniqueEntityID,
    tradeId: string,
    outcome: TTradeOutcome,
    context: TTradeContext,
    at: Date
  ): Either<TTradeRefusal, TTradeResolution> {
    const trade = this.pendingTrade
    if (trade?.id !== tradeId) return left('staleTrade')
    const { initiatorMemberId, inviteeMemberId } = trade
    const authorized =
      outcome === 'cancelled' ? initiatorMemberId : inviteeMemberId
    if (actorId.toString() !== authorized) return left('choicePending')
    if (this.status !== 'inSession') return left('sessionNotActive')

    if (outcome === 'accepted') {
      if (this.tradeCombatInProgress()) return left('combatInProgress')
      const transfer = this.validateTrade(
        initiatorMemberId,
        inviteeMemberId,
        trade,
        context
      )
      if (transfer.isLeft()) return left(transfer.value)
      this.props.members = this.props.members.map((member) => {
        const memberId = member.id.toString()
        const player =
          memberId === initiatorMemberId
            ? transfer.value.initiator
            : memberId === inviteeMemberId
              ? transfer.value.invitee
              : null
        return player
          ? PartyMember.create(
              {
                player,
                characterName: member.characterName,
                avatarId: member.avatarId,
                kind: member.kind,
              },
              member.id
            )
          : member
      })
    }
    this.props.pendingTrade = null
    this.props.savedAt = at
    const resolution = { tradeId, initiatorMemberId, inviteeMemberId, outcome }
    this.automaticTurnEvents?.push({
      type: 'tradeResolved',
      payload: resolution,
    })
    return right(resolution)
  }

  private tradeCombatInProgress(): boolean {
    return Boolean(
      this.props.combat ||
      this.props.combatRecruitment ||
      this.props.pendingTriggeredEffects?.continuation?.type === 'combatEntry'
    )
  }

  private validateTrade(
    initiatorMemberId: string,
    inviteeMemberId: string,
    offer: TTradeOffer,
    context: TTradeContext
  ) {
    const initiator = this.props.members.find(
      ({ id }) => id.toString() === initiatorMemberId
    )?.player
    if (initiator && !context.zoneAllowsTrade(initiator.zoneId))
      return left<'zoneActionUnavailable', never>('zoneActionUnavailable')
    const invitee = this.props.members.find(
      ({ id }) => id.toString() === inviteeMemberId
    )?.player
    if (
      !initiator ||
      !invitee ||
      initiatorMemberId === inviteeMemberId ||
      initiator.down ||
      invitee.down ||
      initiator.zoneId !== invitee.zoneId
    )
      return left<'tradeTargetUnavailable', never>('tradeTargetUnavailable')
    return simulateTrade(
      { memberId: initiatorMemberId, player: initiator },
      { memberId: inviteeMemberId, player: invitee },
      offer,
      this.props.config,
      context.cards
    )
  }

  get completedDimensions(): readonly TCompletedDimension[] {
    const history = this.props.completedDimensions ?? []
    const last = this.lastDimensionCompletion
    if (
      !last ||
      history.some(
        (entry) =>
          entry.dimensionCardId === last.completedDimensionCardId &&
          entry.completedAt === last.completedAt
      )
    )
      return history
    return [
      ...history,
      {
        dimensionCardId: last.completedDimensionCardId,
        name: last.completedDimensionName,
        completedAt: last.completedAt,
      },
    ]
  }

  get lastDimensionCompletion(): TDimensionCompletionResult | null {
    return this.props.lastDimensionCompletion ?? null
  }

  get playTime(): TPlayTime | undefined {
    return this.props.playTime
  }

  get playTimeSeconds(): number {
    return playTimeSeconds(this.props.playTime)
  }

  /** Aviso de tela aberta ou fechada (REQ-301). Não é jogada: `savedAt` não muda (REQ-305). */
  recordPlayTime(
    state: TPlayTimeState,
    at: Date
  ): Either<'sessionNotActive', void> {
    if (this.status !== 'inSession') return left('sessionNotActive')
    this.props.playTime = countPlayTime(this.props.playTime, state, at)
    return right(undefined)
  }

  /** Abrir a sessão apaga a marca sem somar (REQ-303). Devolve se havia marca. */
  dropPlayTimeMark(): boolean {
    const { playTime } = this.props
    if (!playTime?.markedAt) return false
    this.props.playTime = { ...playTime, markedAt: null }
    return true
  }

  /** Resumo visto (REQ-304). Devolve se havia tempo a apagar. */
  acknowledgeDimensionCompletion(): boolean {
    const completion = this.lastDimensionCompletion
    if (typeof completion?.playTimeSeconds !== 'number') return false
    this.props.lastDimensionCompletion = {
      ...completion,
      playTimeSeconds: null,
    }
    return true
  }

  get questRewardDelivery(): QuestRewardDelivery | undefined {
    return this.props.questRewardDelivery
  }

  get boosterQueue(): BoosterQueue | undefined {
    return this.props.boosterQueue
  }

  get rewardSequence(): number {
    return this.props.rewardSequence ?? 0
  }

  get randomEventEncounter() {
    return this.describeRandomEvent(this.eventCatalog)
  }

  describeRandomEvent(cards: ReadonlyMap<string, TCard>) {
    const encounter = this.eventEncounter
    if (!encounter) return null
    const player = this.props.members[this.actorIndex()].player
    return {
      id: encounter.id,
      memberId: encounter.memberId,
      zoneType: encounter.zoneType,
      phase: encounter.phase,
      card: encounter.card,
      payments: encounter.payments,
      decisionDeadlineAt: encounter.decisionDeadlineAt,
      requirements: requirementProgress(encounter, player, cards),
      escape:
        encounter.phase === 'encounter'
          ? this.eventEscape(encounter, player, cards)
          : null,
    }
  }

  private eventCatalog: ReadonlyMap<string, TCard> = new Map()
  private readonly updates: TCombatUpdate[] = []
  /**
   * Limbo da montaria perdida fora do `activate` (habilidades, efeitos
   * disparados e de evento; REQ-163), com o membro da vez no momento da perda.
   * Vira `SentToLimbo` antes do próximo evento registrado, na ordem.
   */
  private pendingLimbo: (TMountLimboEntry & { memberId: UniqueEntityID })[] = []
  private readonly limboSink: TMountLimboSink = {
    push: (...entries) =>
      this.pendingLimbo.push(
        ...entries.map((entry) => ({
          ...entry,
          memberId: this.props.turn.memberId,
        }))
      ),
  }

  protected override addDomainEvent(event: TPartyEvent): void {
    this.flushLimbo(event.occurredAt)
    super.addDomainEvent(event)
    const notice = this.automaticTurnEvents && this.automaticTurnNotice(event)
    if (notice) this.automaticTurnEvents?.push(notice)
  }

  /** O que os outros jogadores veem da ação (README 11.4; REQ-336, D-246). */
  private automaticTurnNotice(event: TPartyEvent): TAutomaticTurnEvent | null {
    switch (event.type) {
      case 'PlayerMoved': {
        const { fromZoneId, viaZoneId, toZoneId } = event
        return {
          type: 'moved',
          payload: {
            fromZoneId,
            traversedZoneIds: viaZoneId ? [viaZoneId, toZoneId] : [toZoneId],
          },
        }
      }
      case 'MarketVisited':
        return { type: 'marketVisited', payload: { zoneId: event.zoneId } }
      case 'BlacksmithVisited':
        return event.source === 'blacksmith'
          ? { type: 'blacksmithVisited', payload: { zoneId: event.zoneId } }
          : null
      case 'PlayerRecovered':
        return {
          type: 'recovered',
          payload: {
            zoneId: this.props.members[this.actorIndex()].player.zoneId,
            healed: event.healthRestored > 0,
          },
        }
      default:
        return null
    }
  }

  override pullDomainEvents(): TPartyEvent[] {
    this.flushLimbo(this.props.savedAt)
    return super.pullDomainEvents()
  }

  private flushLimbo(occurredAt: Date): void {
    const pending = this.pendingLimbo
    this.pendingLimbo = []
    for (const entry of pending)
      super.addDomainEvent({
        type: 'SentToLimbo',
        aggregateId: this.id,
        occurredAt,
        ...entry,
      })
  }

  get automaticTurnPaused(): boolean {
    return this.props.automaticTurnPaused ?? false
  }

  setAutomaticTurnPaused(paused: boolean): void {
    this.props.automaticTurnPaused = paused || undefined
    if (!paused) this.props.automaticTradeAttempted = undefined
  }

  private automaticTurnEvents?: TAutomaticTurnEvent[]
  private automaticCombatIndex = 0

  recordAutomaticTurn(events: TAutomaticTurnEvent[] | undefined): void {
    this.automaticTurnEvents = events
    this.automaticCombatIndex = 0
  }

  private healthReport(combatId: string) {
    return healthReporter(
      (update) => this.recordCombatUpdates(update),
      combatId
    )
  }

  private recordCombatUpdates(...updates: TCombatUpdate[]): void {
    this.updates.push(...updates)
    if (this.automaticTurnEvents)
      for (const update of updates)
        this.automaticTurnEvents.push({
          type: 'combatUpdated',
          payload: { update, combatUpdateIndex: this.automaticCombatIndex++ },
        })
  }

  get combatUpdates(): readonly TCombatUpdate[] {
    return this.updates
  }

  restoreCombatUpdates(updates: readonly TCombatUpdate[]): void {
    this.updates.length = 0
    this.updates.push(...updates)
  }

  clearCombatUpdates(): void {
    this.updates.length = 0
  }

  get triggeredEffectChoice(): TriggeredEffectChoice | null {
    return this.props.pendingTriggeredEffects?.choice ?? null
  }

  get effectChoice(): TEffectChoice | null {
    return this.props.effectChoice ?? null
  }

  private get choosing(): boolean {
    return this.triggeredEffectChoice !== null || this.effectChoice !== null
  }

  get lastCombatResult() {
    const result = this.props.lastCombatResult
    return result ? { ...result, finalBoss: result.finalBoss ?? false } : null
  }

  get combatOutcomeZone() {
    return this.props.combatOutcome?.zoneType ?? this.props.combatZone
  }

  get combatOutcomeCard() {
    const continuation = this.props.pendingTriggeredEffects?.continuation
    return (
      this.props.combatOutcome?.card ??
      this.props.combat?.card ??
      this.props.combatRecruitment?.card ??
      (continuation?.type === 'combatEntry' ? continuation.card : undefined)
    )
  }

  get combatActor() {
    const combat = this.props.combat
    return (
      combat &&
      this.props.members.find(
        ({ id }) =>
          id.toString() ===
          (this.triggeredEffectChoice?.memberId ?? combat.turn.actorId)
      )
    )
  }

  get combat() {
    return this.describeCombat(this.eventCatalog)
  }

  get pendingCombatDecision():
    | ((CombatRecruitmentDecision | CombatOrderDecision) & {
        card: TCombatEventCard
      })
    | {
        type: 'turn'
        id: string
        combatId: string
        memberId: string
        turnId: string
      }
    | {
        type: 'reward'
        id: string
        combatId: string
        memberId: string
        rewardId: string
        rotationPosition?: number
      }
    | null {
    const recruitment = this.props.combatRecruitment
    if (recruitment?.decision)
      return { ...recruitment.decision, card: recruitment.card }

    const reward = this.pendingRewards[0]
    if (
      this.props.members.length > 1 &&
      reward?.source.type === 'combatEvent' &&
      this.props.members.some(
        ({ id, kind }) => kind === 'human' && id.toString() === reward.memberId
      )
    ) {
      return {
        type: 'reward',
        id: reward.id,
        combatId: reward.source.combatId,
        memberId: reward.memberId,
        rewardId: reward.id,
        ...(reward.roundRobinPosition && {
          rotationPosition: reward.roundRobinPosition,
        }),
      }
    }

    const combat = this.props.combat
    if (
      combat &&
      this.props.members.length > 1 &&
      this.combatActor?.kind === 'human'
    ) {
      return {
        type: 'turn',
        id: `${combat.id}:decision:${combat.turn.id}`,
        combatId: combat.id,
        memberId: this.combatActor.id.toString(),
        turnId: combat.turn.id,
      }
    }
    return null
  }

  combatEffectChoices(cards: ReadonlyMap<string, TCard>) {
    const combat = this.props.combat
    if (!combat) return []
    return this.combatEffectOptions(
      this.focusCombat(combat, this.combatActorIndex(combat)),
      this.props.members[this.combatActorIndex(combat)].player,
      cards
    )
  }

  get questAttempt() {
    return this.props.questAttempt
  }

  combatSnapshot() {
    const {
      combat,
      combatRecruitment,
      automaticTurnPaused,
      lastCombatRecruitmentDecision,
      combatZone,
      lastCombatResult,
      combatOutcome,
      pendingTriggeredEffects,
      triggeredEffectSequence,
      effectChoice,
      upgradedCombatDecks,
      defeatedEventBossIds,
    } = this.props
    return {
      combat,
      combatRecruitment,
      automaticTurnPaused,
      lastCombatRecruitmentDecision,
      combatZone,
      lastCombatResult,
      combatOutcome,
      pendingTriggeredEffects,
      triggeredEffectSequence,
      effectChoice,
      upgradedCombatDecks,
      defeatedEventBossIds,
    }
  }

  describeCombat(
    cards: ReadonlyMap<string, TCard>,
    classes: readonly TClassDefinition[] = []
  ) {
    const battle = this.props.combat
    if (!battle) return null
    const index = this.combatActorIndex(battle)
    const state = this.focusCombat(battle, index)
    const player = this.props.members[index].player
    return {
      id: state.id,
      card: state.card,
      finalBoss: state.finalBoss ?? false,
      ...(this.questAttempt?.encounterId === state.id && {
        cardId: state.card.id,
      }),
      memberId: battle.memberId,
      ...(state.group && {
        participants: state.group.participants.map(
          ({ memberId, condition }) => {
            const member = this.props.members[this.combatMemberIndex(memberId)]
            return {
              memberId,
              condition,
              health: member.player.health,
              maxHealth: member.maxHealth,
            }
          }
        ),
      }),
      cycle: state.cycle,
      maxCycles: state.maxCycles,
      order: state.order,
      turn: {
        id: state.turn.id,
        actorId: state.turn.actorId,
        phase: state.turn.phase,
        attacksRemaining: state.turn.attacksRemaining,
      },
      enemies: state.enemies.map((enemy) => ({
        id: enemy.id,
        blockIndex: enemy.blockIndex,
        health: enemy.health,
        maxHealth: enemy.maxHealth,
        vigor: enemy.vigor,
        element: enemy.element,
        effectiveModifiers: enemy.effectiveModifiers,
        revealedInfo: enemy.revealedInfo,
        statuses: enemy.statuses,
        phase: enemy.phase,
        announcement: enemy.announcement,
      })),
      escape: this.combatEscape(state, player, cards),
      attackTargetIds: combatAttackTargets(state, player.health),
      boostTargetIds: combatBoostTargets(state, player.health),
      boostableCards:
        this.props.members[index].kind === 'human' &&
        !this.choosing &&
        combatAttackTargets(state, player.health).length &&
        classes.length
          ? this.boostableCards(player, cards, classes)
          : [],
      abilities: this.abilityOptions(player, cards, state),
      unavailableOptions: this.combatUnavailableOptions(
        state,
        this.props.members[index],
        cards
      ),
      effects: this.combatEffectOptions(state, player, cards).map(
        ({ effectId, text, origin, vigorCost, paymentCosts, targetIds }) => ({
          effectId,
          text,
          origin,
          vigorCost,
          paymentCosts,
          targetIds,
        })
      ),
      abilityStates: [
        ...ABILITY_SLOTS.flatMap((slot) => {
          const card = this.abilityCard(player, slot, cards)
          return card
            ? card.abilities.flatMap((ability) =>
                ability.id === undefined
                  ? []
                  : [
                      this.describeAbilityState(
                        state,
                        state.memberId,
                        slot,
                        abilityWithModifiers(
                          ability,
                          player,
                          cards,
                          tagsOf(card)
                        ),
                        ability.form === 'passive' &&
                          equippedAbility(
                            player,
                            cards,
                            slot,
                            ability.id,
                            true
                          ) !== null
                      ),
                    ]
              )
            : []
        }),
        ...state.enemies.flatMap((enemy) =>
          state.card.enemies[enemy.blockIndex].abilities.flatMap((ability) =>
            ability.id === undefined
              ? []
              : [
                  this.describeAbilityState(
                    state,
                    enemy.id,
                    null,
                    ability,
                    ability.form === 'passive' &&
                      // REQ-290: a passiva bloqueada por uma fase não vale ainda.
                      currentEnemyBlock(state, enemy).abilities.includes(
                        ability
                      )
                  ),
                ]
          )
        ),
      ],
    }
  }

  private describeAbilityState(
    state: TCombatState,
    actorId: string,
    slot: TAbilitySlot | null,
    ability: TExecutableAbility,
    passive: boolean
  ) {
    const usage = combatAbilityUsage(state, actorId, slot, ability.id)
    return {
      actorId,
      // A montaria não tem slot (D-150 b).
      equipmentSlot: slot === 'mount' ? null : slot,
      mountAbility: slot === 'mount',
      abilityId: ability.id,
      cooldownRemaining: Math.max(
        0,
        (usage?.cooldown ?? 0) - Number(Boolean(usage?.uses))
      ),
      usesRemaining:
        ability.form === 'passive'
          ? 0
          : Math.max(0, ability.usesPerTurn - (usage?.uses ?? 0)),
      charges: ability.form === 'channeled' ? (usage?.charges ?? 0) : null,
      chargesRequired: ability.channel?.chargesRequired ?? null,
      active: passive || (usage?.activeUntilCycle ?? 0) > state.cycle,
    }
  }

  adventureAbilityOptions(
    cards: ReadonlyMap<string, TCard> = this.eventCatalog
  ) {
    if (
      this.status !== 'inSession' ||
      this.props.combat ||
      this.choosing ||
      this.pendingRewards.length ||
      this.eventEncounter?.outcome ||
      this.eventEncounter?.payments.length
    )
      return []
    const player = this.props.members[this.actorIndex()].player
    return player.down ? [] : this.abilityOptions(player, cards)
  }

  combatPlayerModifiers(cards: ReadonlyMap<string, TCard>) {
    const state = this.props.combat
    if (!state) return null
    return this.combatPlayer(
      this.props.members[this.combatActorIndex(state)].player,
      cards,
      undefined,
      false,
      this.focusCombat(state, this.combatActorIndex(state))
    ).modifiers
  }

  /** REQ-204: composição do jogador em combate, com os mesmos condicionais de `combatPlayerModifiers`. */
  combatPlayerModifierBreakdown(
    cards: ReadonlyMap<string, TCard>,
    statusSourceName: (sourceCardId: string) => string | undefined
  ) {
    const state = this.props.combat
    if (!state) return null
    const index = this.combatActorIndex(state)
    const player = this.props.members[index].player
    const focused = this.focusCombat(state, index)
    return modifierBreakdown({
      ...this.combatModifierInput(
        player,
        cards,
        focused,
        this.combatEquipment(player, cards),
        this.conditionalCombatStatuses(player, cards, focused),
        undefined,
        false
      ),
      hasPlayerClass: player.playerClasses.length > 0,
      statusSourceName,
    })
  }

  private abilityOptions(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    state?: TCombatState
  ) {
    return this.evaluateAbilities(player, cards, state).flatMap((entry) =>
      'option' in entry ? [entry.option] : []
    )
  }

  /**
   * D-233: cada habilidade possuída devolve a opção ou o primeiro motivo que a
   * impede (REQ-311), para as duas listas saírem da mesma avaliação.
   */
  private evaluateAbilities(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    state?: TCombatState
  ) {
    if (
      player.health === 0 ||
      (state &&
        (state.turn.actorId !== state.memberId ||
          combatIsTerminal(state, player.health)))
    )
      return []
    const enemies =
      state?.enemies.filter(({ health }) => health > 0).map(({ id }) => id) ??
      []
    return ABILITY_SLOTS.flatMap((equipmentSlot) => {
      const card = this.abilityCard(player, equipmentSlot, cards)
      if (!card) return []
      const slotRef =
        equipmentSlot === 'mount'
          ? { mountAbility: true as const }
          : { equipmentSlot }
      return card.abilities.map((ability) => {
        if (
          ability.id === undefined ||
          ability.form === 'passive' ||
          (state
            ? ability.timing === 'outsideCombat'
            : !equippedAbility(player, cards, equipmentSlot, ability.id, false))
        )
          return null
        const ref = {
          type: 'ability' as const,
          abilityId: ability.id,
          ...slotRef,
        }
        const picksEnemy = ability.target === 'opponent'
        const blocked = (reasonText: string) => ({
          ref,
          picksEnemy,
          reasonText,
        })
        if (state && state.turn.phase !== 'prepare')
          return blocked(UNAVAILABLE_REASONS.preparationOver)
        const sourceReason = this.abilitySourceReason(
          player,
          equipmentSlot,
          card
        )
        if (sourceReason) return blocked(sourceReason)
        if (!abilityMatchesOwner(ability, player, Boolean(state)))
          return blocked(UNAVAILABLE_REASONS.ownerRestricted)
        const combatUsage = state
          ? combatAbilityUsage(state, state.memberId, equipmentSlot, ability.id)
          : undefined
        const usage = state
          ? combatUsage
          : player.abilityUsage?.[
              adventureAbilityKey(equipmentSlot, card.id, ability.id)
            ]
        if ((usage?.uses ?? 0) >= ability.usesPerTurn)
          return blocked(UNAVAILABLE_REASONS.alreadyUsed)
        if (
          state &&
          this.continuousAbilityActive(state, equipmentSlot, ability)
        )
          return blocked(UNAVAILABLE_REASONS.alreadyActive)
        if ((usage?.cooldown ?? 0) > 0)
          // O mesmo número de `cooldownRemaining`.
          return blocked(
            cooldownReason(usage!.cooldown - Number(Boolean(usage!.uses)))
          )
        const allies =
          state && ability.target === 'ally'
            ? this.combatAllyTargets(state, ability.effects)
            : []
        if (ability.target === 'ally' && allies.length === 0)
          return blocked(
            ability.effects.some(({ activation }) =>
              activation.some(({ kind }) => kind === 'reviveAlly')
            )
              ? UNAVAILABLE_REASONS.noKnockedOutAlly
              : UNAVAILABLE_REASONS.noAlly
          )
        const modified = abilityWithModifiers(
          ability,
          player,
          cards,
          tagsOf(card),
          enemies.length
        )
        const { cost } = modified
        const payment = describeAbilityPayment(
          player,
          card.id,
          cost,
          cards,
          this.rngState,
          enemies.length
        )
        if (!payment)
          return blocked(
            costBlockReason(
              player,
              card.id,
              cost,
              cards,
              this.rngState,
              enemies.length
            )
          )
        const option = {
          ...payment,
          amplify:
            ability.amplify && releasesCharges(modified, combatUsage?.charges)
              ? describeAmplify(
                  player,
                  card.id,
                  cost,
                  ability.amplify,
                  cards,
                  this.rngState,
                  enemies.length
                )
              : null,
          ...slotRef,
          abilityId: ability.id,
          targetIds:
            ability.target === 'opponent' || ability.target === 'allOpponents'
              ? enemies
              : ability.target === 'ally'
                ? allies
                : [],
        }
        return { ref, picksEnemy, option }
      })
    }).flatMap((entry) => (entry ? [entry] : []))
  }

  private abilitySourceReason(
    player: TPlayerState,
    slot: TAbilitySlot,
    card: TEquipmentCard | TMountCard
  ): string | null {
    if (slot === 'mount' || card.type === 'mount')
      return mountAbilitiesWork(player.statuses)
        ? null
        : UNAVAILABLE_REASONS.nullified
    return (
      this.equipmentReason(player, slot, card) ??
      (abilitySourceWorks(card, slot, player)
        ? null
        : UNAVAILABLE_REASONS.nullified)
    )
  }

  private equipmentReason(
    player: TPlayerState,
    slot: TEquipmentSlot,
    card: TEquipmentCard
  ): string | null {
    if (player.brokenEquipment?.includes(slot))
      return UNAVAILABLE_REASONS.broken
    return card.peakRequirement !== null && !equipmentWorks(card, player.peak)
      ? peakReason(card.peakRequirement)
      : null
  }

  /** REQ-310: o que o humano do turno possui e não pode usar agora. */
  private combatUnavailableOptions(
    state: TCombatState,
    member: PartyMember,
    cards: ReadonlyMap<string, TCard>
  ) {
    const { player } = member
    if (
      member.kind !== 'human' ||
      state.turn.actorId !== state.memberId ||
      combatIsTerminal(state, player.health)
    )
      return []
    const defeated = state.enemies
      .filter(({ health }) => health === 0)
      .map(({ id }) => id)
    // Um só formato de entrada, com `targetId` nulo ou o do derrotado.
    const entry = <TRef extends object>(
      ref: TRef,
      targetId: string | null,
      reasonText: string
    ) => ({ ...ref, targetId, reasonText })
    const perDefeated = <TRef extends object>(ref: TRef) =>
      defeated.map((id) => entry(ref, id, UNAVAILABLE_REASONS.enemyDefeated))
    const attack = { type: 'attack' as const }
    return [
      ...(state.turn.attacksRemaining === 0
        ? [entry(attack, null, UNAVAILABLE_REASONS.noAttacks)]
        : perDefeated(attack)),
      ...[
        ...this.evaluateAbilities(player, cards, state),
        ...this.evaluateEffects(state, player, cards),
      ].flatMap((evaluated) =>
        'reasonText' in evaluated
          ? [entry(evaluated.ref, null, evaluated.reasonText)]
          : evaluated.picksEnemy
            ? perDefeated(evaluated.ref)
            : []
      ),
    ]
  }

  private continuousAbilityActive(
    state: TCombatState,
    slot: TAbilitySlot,
    ability: TExecutableAbility
  ) {
    return (
      ability.form === 'continuous' &&
      state.abilityUsage?.some(
        (entry) =>
          entry.actorId === state.memberId &&
          usageMatchesSlot(entry, slot) &&
          (entry.activeUntilCycle ?? 0) > state.cycle
      )
    )
  }

  private combatEffectOptions(
    state: TCombatState,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    respectRestrictions = true
  ) {
    return this.evaluateEffects(
      state,
      player,
      cards,
      respectRestrictions
    ).flatMap((entry) => ('option' in entry ? [entry.option] : []))
  }

  /** D-233: o mesmo que `evaluateAbilities`, para os efeitos ativáveis. */
  private evaluateEffects(
    state: TCombatState,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    respectRestrictions = true
  ) {
    if (
      state.turn.actorId !== state.memberId ||
      combatIsTerminal(state, player.health)
    )
      return []
    const mount = mountCardOf(player, cards)
    const sources: {
      card: TItemCard | TEquipmentCard | TMountCard
      equipmentSlot: TEquipmentSlot | 'mount' | null
    }[] = [
      ...[...new Set(player.inventory.map(({ cardId }) => cardId))].flatMap(
        (cardId) => {
          const card = cards.get(cardId)
          return card?.type === 'item' ? [{ card, equipmentSlot: null }] : []
        }
      ),
      ...EQUIPMENT_SLOTS.flatMap((equipmentSlot) => {
        const card = this.equippedCard(player, equipmentSlot, cards)
        return card ? [{ card, equipmentSlot }] : []
      }),
      // A montaria em uso, sem requisito de Pico (REQ-157).
      ...(mount ? [{ card: mount, equipmentSlot: 'mount' as const }] : []),
    ]
    const passives = passiveActivationsOf(player, cards)
    const cardEffects = sources
      .flatMap(({ card, equipmentSlot }) =>
        card.effects.map((printed, effectIndex) => {
          if (printed.trigger !== null || !printed.cost.length) return null
          const effect = boostedEffect(printed, card, passives)
          const allEnemies = hitsAllEnemies(card, effect, passives)
          const targetsEnemy = effect.activation.some((entry) => {
            const { kind } = entry
            return (
              (kind === 'revealEnemyInfo' && entry.target === 'enemy') ||
              kind === 'effectDamage' ||
              kind === 'enemyModifierFlat' ||
              kind === 'defeatEnemy' ||
              kind === 'removeEnemyElement' ||
              kind === 'skipEnemyTurn' ||
              kind === 'swapCombatOrder' ||
              kind === 'elementVulnerability'
            )
          })
          const shared =
            servesAllies(card, passives) && !targetsEnemy
              ? this.combatAllyTargets(state, [])
              : []
          const revives = effect.activation.some(
            ({ kind }) => kind === 'reviveAlly'
          )
          const swaps = effect.activation.some(
            ({ kind }) => kind === 'swapCombatOrder'
          )
          const ref = {
            type: 'effect' as const,
            effectId: JSON.stringify([
              state.turn.id,
              equipmentSlot,
              card.id,
              effectIndex,
            ]),
            text: effect.text,
            origin:
              equipmentSlot === null
                ? { type: 'inventory' as const, cardId: card.id, effectIndex }
                : equipmentSlot === 'mount'
                  ? { type: 'mount' as const, cardId: card.id, effectIndex }
                  : {
                      type: 'equipment' as const,
                      equipmentSlot,
                      cardId: card.id,
                      effectIndex,
                    },
          }
          const picksEnemy = targetsEnemy && !revives && !allEnemies
          const blocked = (reasonText: string) => ({
            ref,
            picksEnemy,
            reasonText,
          })
          if (state.turn.phase !== 'prepare')
            return blocked(UNAVAILABLE_REASONS.preparationOver)
          const sourceReason =
            card.type === 'equipment' &&
            equipmentSlot !== null &&
            equipmentSlot !== 'mount'
              ? this.equipmentReason(player, equipmentSlot, card)
              : null
          if (sourceReason) return blocked(sourceReason)
          const nullified = player.statuses.some(({ activation }) =>
            activation.some(
              (entry) =>
                entry.kind === 'nullifyEffects' &&
                ((equipmentSlot &&
                  equipmentSlot !== 'mount' &&
                  entry.target === 'equipment' &&
                  (!entry.slots.length ||
                    entry.slots.includes(equipmentSlot))) ||
                  (card.type === 'item' &&
                    entry.target === 'item' &&
                    (!entry.itemCategories.length ||
                      entry.itemCategories.includes(card.itemCategory))))
            )
          )
          if (nullified) return blocked(UNAVAILABLE_REASONS.nullified)
          const allies =
            revives || swaps ? this.combatAllyTargets(state, [effect]) : []
          if (revives && allies.length === 0)
            return blocked(UNAVAILABLE_REASONS.noKnockedOutAlly)
          const enemyCount = state.enemies.filter(
            ({ health }) => health > 0
          ).length
          const payment = describeAbilityPayment(
            player,
            card.id,
            effect.cost,
            cards,
            this.rngState,
            enemyCount,
            false,
            respectRestrictions
          )
          if (!payment)
            return blocked(
              costBlockReason(
                player,
                card.id,
                effect.cost,
                cards,
                this.rngState,
                enemyCount
              )
            )
          const option = {
            ...payment,
            effect,
            text: effect.text,
            targetIds: revives
              ? allies
              : picksEnemy
                ? [
                    ...state.enemies
                      .filter(({ health }) => health > 0)
                      .map(({ id }) => id),
                    ...allies,
                  ]
                : shared.length
                  ? [state.memberId, ...shared]
                  : [],
            effectId: ref.effectId,
            origin: ref.origin,
            allEnemies,
          }
          return { ref, picksEnemy, option }
        })
      )
      .flatMap((entry) => (entry ? [entry] : []))
    return [...cardEffects, ...this.specializationEffects(state, player, cards)]
  }

  /** O que o jogador ativa pelas especializações, sem custo e com limite (D-263). */
  private specializationEffects(
    state: TCombatState,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>
  ) {
    return activeSpecializations(player.specializations).flatMap(
      ({ source, effects }) =>
        effects
          .map((effect, effectIndex) => {
            const { limit, text } = effect
            if (
              limit?.per !== 'combat' ||
              effect.trigger !== null ||
              effect.cost.length
            )
              return null
            const origin = {
              type: 'specialization' as const,
              ...source,
              effectIndex,
            }
            const ref = {
              type: 'effect' as const,
              effectId: JSON.stringify([
                state.turn.id,
                'specialization',
                source.classId,
                source.specializationId,
                effectIndex,
              ]),
              text,
              origin,
            }
            const picksEnemy = effect.activation.some(
              ({ kind }) => kind === 'silenceEnemy'
            )
            const blocked = (reasonText: string) => ({
              ref,
              picksEnemy,
              reasonText,
            })
            if (state.turn.phase !== 'prepare')
              return blocked(UNAVAILABLE_REASONS.preparationOver)
            if (
              effectLimitReached(
                state,
                specializationKey(origin, origin.effectIndex),
                limit
              )
            )
              return blocked(
                limit.per === 'combat'
                  ? UNAVAILABLE_REASONS.effectUsedInCombat
                  : UNAVAILABLE_REASONS.effectUsedInTurn
              )
            const payment = describeAbilityPayment(
              player,
              source.specializationId,
              [],
              cards,
              this.rngState
            )!
            const targetIds = picksEnemy
              ? state.enemies.filter((e) => e.health > 0).map((e) => e.id)
              : []
            const { effectId } = ref
            return {
              ref,
              picksEnemy,
              option: {
                ...payment,
                effect,
                text,
                targetIds,
                effectId,
                origin,
                allEnemies: false,
              },
            }
          })
          .flatMap((entry) => (entry ? [entry] : []))
    )
  }

  private openEffectChoice(
    choice: Omit<TEffectChoice, 'choiceId'>,
    at: Date
  ): void {
    const sequence = (this.props.triggeredEffectSequence ?? 0) + 1
    this.props.triggeredEffectSequence = sequence
    this.props.effectChoice = {
      choiceId: `${this.id.toString()}:effect-choice:${sequence}`,
      ...choice,
    }
    this.props.savedAt = at
  }

  /** A resposta à janela de escolha (REQ-377). */
  resolveEffectChoice(
    action: TResolveEffectChoiceAction,
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<TEffectChoiceRefusal, void> {
    const choice = this.effectChoice
    if (!choice || choice.choiceId !== action.choiceId)
      return left('staleEffectChoice')
    const chosen = chosenOptions(choice, action)
    if (!chosen) return left('effectChoiceInvalid')
    const [option] = chosen
    if (option?.type === 'material') {
      const inventory = this.exchange(option.inputs, cards.get(option.cardId))
      if (!inventory) return left('effectChoiceInvalid')
      const index = this.actorIndex()
      this.replaceActor(index, {
        ...this.props.members[index].player,
        inventory,
      })
      this.registerTurnUse(
        specializationKey(choice.origin, choice.origin.effectIndex)
      )
    }
    this.props.effectChoice = null
    this.props.savedAt = at
    if (option?.type === 'attributeCard') {
      const index = this.actorIndex()
      const player = this.props.members[index].player
      const top = chosen.flatMap((entry) =>
        entry.type === 'attributeCard' ? [entry.cardId] : []
      )
      this.replaceActor(index, {
        ...player,
        deck: [...top, ...player.deck.slice(top.length)],
      })
    }
    if (option?.type === 'die')
      this.props.turn = { ...this.props.turn, chosenRoll: option.roll }
    if (option?.type === 'eventCard') {
      const deck = this.eventDecks.find(
        (entry) => entry.zoneType === this.eventEncounter?.zoneType
      )!
      this.updateEventDeck({
        ...deck,
        cards: [...deck.cards.slice(1), option.cardId],
      })
    }
    if (option?.type === 'element')
      this.chooseAbilityElement(choice, option.element, cards)
    return right(undefined)
  }

  /** REQ-378: vira o status da próxima habilidade e gasta o uso do combate. */
  private chooseAbilityElement(
    { choiceId, origin }: TEffectChoice,
    element: TElement,
    cards: ReadonlyMap<string, TCard>
  ): void {
    const battle = this.props.combat
    if (!battle) return
    const index = this.combatActorIndex(battle)
    const state = this.focusCombat(battle, index)
    const { player } = this.props.members[index]
    const { classId, specializationId, effectIndex } = origin
    const effect = activeSpecializations(player.specializations).find(
      ({ source }) =>
        source.classId === classId &&
        source.specializationId === specializationId
    )?.effects[effectIndex]
    if (!effect) return
    this.recordCombatUpdates({
      type: 'combatEffectActivated',
      combatId: state.id,
      actorId: state.memberId,
      effectId: choiceId,
      text: effect.text,
      cardId: null,
      targetIds: [state.memberId],
    })
    this.eventCatalog = cards
    this.settleCombat(
      index,
      registerEffectUse(state, specializationKey(origin, origin.effectIndex)),
      applyAbilityEffect(
        player,
        {
          ...effect,
          activation: [{ kind: 'changeNextAbilityElement', element }],
        },
        { classId, specializationId },
        choiceId,
        capacitiesOf(this.config, player.expansions).purse,
        effectIndex
      ),
      cards
    )
  }

  eventActionBlock(
    action: TPartyAction
  ): TEventRefusal | TCombatRefusal | null {
    if (this.pendingTrade) return 'choicePending'
    if (this.props.combatRecruitment?.decision) return 'combatDecisionPending'
    if (this.props.combatRecruitment?.phase === 'confirmed')
      return 'combatInProgress'
    if (action.type === 'resolveEffectChoice') return null
    if (this.effectChoice) return 'choicePending'
    if (action.type === 'resolveTriggeredEffect') return null
    if ('combatId' in action) return null
    if (this.triggeredEffectChoice) return 'choicePending'
    if (this.props.combat) return 'combatInProgress'
    if (action.type === 'resolveReward') return null
    if (this.pendingRewards.length) return 'choicePending'
    if (this.props.members[this.actorIndex()]?.player.down) return 'playerDown'
    if (action.type === 'rollTwice' || 'encounterId' in action) return null
    const encounter = this.eventEncounter
    if (!encounter) return null
    switch (action.type) {
      case 'prepare':
        if (encounter.outcome) return 'choicePending'
        if (encounter.payments.length) return 'eventPaymentStarted'
        return action.operation === 'activate' ||
          action.operation === 'useAbility'
          ? null
          : 'choicePending'
      default:
        return 'choicePending'
    }
  }

  private completionRefusal(
    zone: TZoneCard | null,
    dimension: TDimensionCard | null
  ) {
    if (this.turn.actionPoints < 1) return 'noActionPoints'
    const completion = dimension?.completion
    if (!completion) return 'noCompletion'
    if (zone?.title !== completion.zoneTitle) return 'notCompletionZone'
    const { player } = this.props.members[this.actorIndex()]
    if (missingCompletionItems(player, completion.requirement).length)
      return 'completionRequirementNotMet'
    return null
  }

  canCompleteDimension(
    zone: TZoneCard | null,
    dimension: TDimensionCard | null
  ) {
    return (
      this.status === 'inSession' &&
      this.eventActionBlock({ type: 'completeDimension' }) === null &&
      this.completionRefusal(zone, dimension) === null
    )
  }

  completeDimension(
    zone: TZoneCard | null,
    dimension: TDimensionCard | null,
    cards: ReadonlyMap<string, TCard>,
    now: Date,
    ids: IdGenerator,
    combatEntry: CombatEntryMode = 'recruit'
  ): Either<
    NonNullable<ReturnType<Party['completionRefusal']>> | TPaymentRestricted,
    void
  > {
    const refusal = this.completionRefusal(zone, dimension)
    if (refusal) return left(refusal)
    const restricted = restrictedDebit(
      this.props.members[this.actorIndex()].player,
      cards,
      'actionPoints'
    )
    if (restricted) return left(restricted)
    const boss = dimension?.completion?.finalBoss
    this.spendActionPoint()
    if (boss) {
      this.engageCombat(
        this.actorIndex(),
        ids.next().toString(),
        undefined,
        {
          ...boss,
          type: 'combatEvent',
          id: dimension.id,
          collectionId: dimension.collectionId,
          goodOutcome: { text: '' },
          badOutcome: { text: '' },
        },
        zone,
        dimension,
        cards,
        this.rngState,
        combatEntry,
        true
      )
    }
    this.props.savedAt = now
    return right(undefined)
  }

  applyDimensionCompletion(
    dimension: TDimensionCard,
    cards: ReadonlyMap<string, TCard>,
    successor: TPartyDimensionSuccessor | null,
    at: Date,
    ids: IdGenerator | undefined,
    bossPeak: number | null,
    ended: TPartyTurn
  ): Either<Extract<TCreatePartyFailure, { type: 'dimensionInvalid' }>, void> {
    const completion = dimension.completion
    if (!completion) return right(undefined)
    const rng = SeededRng.fromState(this.rngState)
    const prepared =
      successor &&
      prepareDimensionMap(
        successor.dimension,
        successor.cards,
        this.config,
        rng
      )
    if (prepared?.isLeft()) return left(prepared.value)

    const rewards: TPendingReward[] = []
    const members = this.members.map((member, index) => {
      const memberId = member.id.toString()
      const peak = this.config.dimensionCompletionPeakGain
      const receipt: TDimensionCompletionResult['members'][number] = {
        memberId,
        peakDelta:
          peak + (member.id.equals(ended.memberId) ? (bossPeak ?? 0) : 0),
        gold: 0,
        cards: [],
      }
      let player: TPlayerState = {
        ...member.player,
        peak: member.player.peak + peak,
        completionItems: [],
      }
      const gold = Math.min(
        completion.grandPrize.gold,
        Math.max(
          0,
          capacitiesOf(this.config, player.expansions).purse - player.gold
        )
      )
      player = { ...player, gold: player.gold + gold }
      receipt.gold = gold
      for (const { cardId, copies } of completion.grandPrize.cards) {
        const card = cards.get(cardId)
        if (!card) continue
        for (let copy = 0; copy < copies; copy++) {
          let destination: TReceiveSpace | 'mount' | null = null
          if (card.type === 'mount') {
            if (!player.mount) destination = 'mount'
            player = this.deliverMountReward(
              player,
              { cardId, origin: { type: 'fixed' } },
              ids,
              member.id
            )
          } else if (
            card.type === 'attribute' ||
            card.type === 'item' ||
            card.type === 'equipment'
          ) {
            const delivered = this.addReward(player, card)
            if (delivered) {
              player = delivered.player
              destination = delivered.space
            } else {
              rewards.push(
                this.makePendingReward(
                  player,
                  card,
                  { type: 'fixed' },
                  { type: 'grandPrize', dimensionCardId: dimension.id },
                  ids,
                  memberId
                )
              )
            }
          }
          if (destination) {
            const existing = receipt.cards.find(
              (entry) =>
                entry.cardId === cardId && entry.destination === destination
            )
            if (existing) existing.copies++
            else receipt.cards.push({ cardId, copies: 1, destination })
          }
        }
      }
      this.replaceActor(index, player)
      return receipt
    })
    this.props.grandPrizeRewards = rewards.map((reward) => {
      const member = this.members.find(
        ({ id }) => id.toString() === reward.memberId
      )!
      return {
        ...reward,
        discardOptions: this.rewardDiscardOptions(
          member.player,
          reward.destination
        ),
      }
    })
    this.props.savedAt = at
    this.props.completedDimensions = [
      ...this.completedDimensions,
      {
        dimensionCardId: dimension.id,
        name: dimension.name,
        completedAt: at.toISOString(),
      },
    ]
    this.props.lastDimensionCompletion = {
      completedDimensionCardId: dimension.id,
      completedDimensionName: dimension.name,
      completedByMemberId: ended.memberId.toString(),
      finalBossDefeated: bossPeak !== null,
      members,
      next: successor
        ? {
            type: 'nextDimension',
            dimensionCardId: successor.dimension.id,
            name: successor.dimension.name,
          }
        : { type: 'frozen' },
      completedAt: at.toISOString(),
      playTimeSeconds: playTimeSeconds(settlePlayTime(this.props.playTime, at)),
    }
    this.props.playTime = undefined
    const base = { occurredAt: at, aggregateId: this.id }
    this.addDomainEvent({
      type: 'TurnEnded',
      memberId: ended.memberId,
      round: ended.round,
      ...base,
    })
    if (successor && prepared?.isRight()) {
      this.enterNextDimension(successor, prepared.value, rng, at)
    } else {
      this.props.turn = { ...ended, actionPoints: 0 }
      this.props.status = 'frozen'
      this.addDomainEvent({ type: 'SessionEnded', ...base })
    }
    return right(undefined)
  }

  projectFrozenAsIdle(): Party {
    if (this.status !== 'frozen') return this
    return Party.restore({ ...this.props, status: 'idle' }, this.id)
  }

  resumeFrozenDimension(
    successor: TPartyDimensionSuccessor,
    at: Date
  ): Either<
    Extract<TCreatePartyFailure, { type: 'dimensionInvalid' }>,
    boolean
  > {
    const completion = this.lastDimensionCompletion
    if (this.status !== 'frozen' || completion?.next.type !== 'frozen')
      return right(false)

    const { dimension, cards } = successor
    const rng = SeededRng.fromState(this.rngState)
    const prepared = prepareDimensionMap(dimension, cards, this.config, rng)
    if (prepared.isLeft()) return left(prepared.value)

    this.props.lastDimensionCompletion = {
      ...completion,
      next: {
        type: 'nextDimension',
        dimensionCardId: dimension.id,
        name: dimension.name,
      },
    }
    this.props.status = 'idle'
    this.startSession(at)
    this.enterNextDimension(successor, prepared.value, rng, at)
    return right(true)
  }

  private enterNextDimension(
    next: TPartyDimensionSuccessor,
    prepared: { startingCityZoneId: string; mapWithQuestDecks: TPartyMap },
    rng: SeededRng,
    at: Date
  ): void {
    const { startingCityZoneId, mapWithQuestDecks } = prepared
    const { dimension, cards } = next
    this.props.dimension = {
      dimensionCardId: dimension.id,
      commercialCollectionIds: commercialCollectionsOf(dimension),
      startingCityZoneId,
      map: mapWithQuestDecks,
    }
    this.members.forEach(({ player }, index) => {
      const pile = shuffle(
        [...player.deck, ...player.hand, ...player.discard],
        rng
      )
      const hand = pile.slice(0, this.config.initialHandSize)
      this.replaceActor(index, {
        ...player,
        hand,
        deck: pile.slice(hand.length),
        discard: [],
        handCopies: undefined,
        zoneId: startingCityZoneId,
        respawnZoneId: startingCityZoneId,
        openZoneQuests: [],
        openGenericQuests: [],
        questOrder: [],
        completedZoneQuests: [],
        statuses: player.statuses.filter(
          ({ duration }) =>
            duration.kind !== 'untilPartyEnd' &&
            duration.kind !== 'untilLeaveZone' &&
            duration.kind !== 'whileInThisZone'
        ),
        abilityUsage: undefined,
        classTechniquesUsed: undefined,
        nextTurnActionPointDebt: 0,
        skipNextTurn: false,
      })
    })
    this.props.turnOrder = rollTurnOrder(
      this.members.map(({ id }) => id),
      rng
    )
    this.props.rewardDecks = assembleRewardDecks(dimension.rewardDecks, rng)
    const cardsById = new Map(cards.map((card) => [card.id, card]))
    this.props.eventDecks = dimension.eventDecks?.map(
      ({ zoneType, cards: entries }) => {
        const pile = entries.flatMap(({ cardId, copies }) =>
          Array.from({ length: copies }, () => cardId)
        )
        const isPlayable = (id: string) => isPlayableEvent(cardsById.get(id))
        return {
          zoneType,
          cards: [
            ...shuffle(pile.filter(isPlayable), rng),
            ...pile.filter((id) => !isPlayable(id)),
          ],
          discard: [],
        }
      }
    )
    this.props.upgradedCombatDecks = undefined
    this.props.defeatedEventBossIds = undefined
    const markets = drawMarkets(
      marketZonesOf(
        mapWithQuestDecks.zones.map(({ zoneId }) => zoneId),
        cards.filter((card): card is TZoneCard => card.type === 'zone')
      ),
      marketCandidatesOf(next.marketCards ?? cards),
      this.config,
      rng
    )
    this.props.markets = markets.markets
    this.props.marketPool = markets.pool
    this.props.rngState = rng.state()
    const memberId = this.props.turnOrder[0]
    this.props.automaticTradeAttempted = undefined
    this.props.turn = {
      round: 1,
      memberId,
      actionPoints: this.config.actionPointsPerTurn,
    }
    const base = { occurredAt: at, aggregateId: this.id }
    this.addDomainEvent({ type: 'MapAssembled', ...base })
    this.addDomainEvent({ type: 'TurnOrderDecided', ...base })
    this.addDomainEvent({ type: 'PlayersArrived', ...base })
    this.addDomainEvent({ type: 'TurnStarted', memberId, round: 1, ...base })
  }

  mentorTrainingAvailable(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    classes: readonly TClassDefinition[]
  ): boolean {
    return (
      acceptsGenericQuests(cards.get(player.zoneId)) &&
      !restrictedDebit(
        player,
        cards,
        'actionPoints',
        ...(this.mentorCost(player) > 0 ? ['payGold' as const] : [])
      ) &&
      classes.some(
        ({ playerClass }) =>
          !this.genericQuestRefusal(
            { type: 'trainWithMentor', classId: playerClass },
            player,
            classes
          )
      )
    )
  }

  questState(
    member: PartyMember,
    cards: ReadonlyMap<string, TCard>,
    classes: readonly TClassDefinition[] = []
  ) {
    const { player } = member
    const zone = this.props.dimension.map.zones.find(
      ({ zoneId }) => zoneId === player.zoneId
    )
    const board = questBoard(zone, this.props.config.questBoardSize).flatMap(
      (id) => {
        const card = id === null ? undefined : zoneQuest(cards, id)
        return card ? [questOffer(card)] : []
      }
    )
    const described = new Map<
      string,
      | ReturnType<typeof describeZoneQuest>
      | ReturnType<typeof describeGenericQuest>
    >()
    for (const quest of player.openZoneQuests ?? []) {
      const card = zoneQuest(cards, quest.questCardId)
      if (card?.stages[quest.stageIndex])
        described.set(quest.questId, describeZoneQuest(quest, card))
    }
    for (const quest of player.openGenericQuests ?? [])
      described.set(
        quest.questId,
        describeGenericQuest(quest, this.genericTargets(quest.type))
      )
    const openQuests = orderedQuestIds(player).flatMap(
      (questId) => described.get(questId) ?? []
    )
    const choices: TZoneQuestChoice[] = []
    const atZone = cards.get(player.zoneId)
    if (
      this.status === 'inSession' &&
      this.turn.memberId.equals(member.id) &&
      !this.eventActionBlock({ type: 'abandonQuest', questId: '' })
    ) {
      if (this.turn.actionPoints > 0) {
        if (openQuestCount(player) < this.props.config.maxOpenQuests) {
          for (const { questCardId } of board)
            choices.push({
              type: 'takeQuest',
              questCardId,
              actionPoints: 1,
              gold: 0,
            })
        }
        const openIds = orderedQuestIds(player)
        for (const type of ['continueQuest', 'finishQuest'] as const) {
          for (const questId of openIds) {
            const generic = player.openGenericQuests?.find(
              (entry) => entry.questId === questId
            )
            const quest = player.openZoneQuests?.find(
              (entry) => entry.questId === questId
            )
            const card = quest ? zoneQuest(cards, quest.questCardId) : undefined
            const refusal = generic
              ? type === 'continueQuest'
                ? 'questWrongStage'
                : this.genericFinishRefusal(generic, atZone)
              : quest && card
                ? this.questStageRefusal(type, quest, card, atZone)
                : 'questNotOpen'
            if (!refusal)
              choices.push({
                type,
                questId,
                actionPoints: 1,
                gold: 0,
              })
          }
        }
        if (acceptsGenericQuests(atZone)) {
          for (const { playerClass } of player.playerClasses)
            for (const { id } of classes.find(
              (entry) => entry.playerClass === playerClass
            )?.specializations ?? []) {
              const action = {
                type: 'takeTrialQuest',
                classId: playerClass,
                specializationId: id,
              } as const
              if (!this.genericQuestRefusal(action, player, classes))
                choices.push({ ...action, actionPoints: 1, gold: 0 })
            }
          for (const { playerClass } of classes) {
            const action = {
              type: 'trainWithMentor',
              classId: playerClass,
            } as const
            if (!this.genericQuestRefusal(action, player, classes))
              choices.push({
                ...action,
                actionPoints: this.turn.actionPoints,
                gold: this.mentorCost(player),
              })
          }
        }
      }
      for (const questId of orderedQuestIds(player))
        choices.push({
          type: 'abandonQuest',
          questId,
          actionPoints: 0,
          gold: 0,
        })
    }
    return {
      questBoard: board,
      openQuests,
      questChoices: choices.filter(
        ({ actionPoints, gold }) =>
          !restrictedDebit(
            player,
            cards,
            ...(actionPoints > 0 ? ['actionPoints' as const] : []),
            ...(gold > 0 ? ['payGold' as const] : [])
          )
      ),
    }
  }

  takeZoneQuestAction(
    action: TQuestAction,
    cards: ReadonlyMap<string, TCard>,
    at: Date,
    ids: IdGenerator,
    dimension: TDimensionCard | null = null,
    combatEnabled = true,
    classes: readonly TClassDefinition[] = [],
    drawGenericQuest = false,
    combatEntry: CombatEntryMode = 'recruit'
  ): Either<TQuestRefusal, undefined> {
    if (action.type === 'takeTrialQuest' || action.type === 'trainWithMentor') {
      if (drawGenericQuest) {
        const actor = this.props.members[this.actorIndex()]
        const options = this.questState(
          actor,
          cards,
          classes
        ).questChoices.filter(
          (
            choice
          ): choice is Extract<
            TGenericQuestAction,
            { type: typeof action.type }
          > &
            TZoneQuestChoice => choice.type === action.type
        )
        if (options.length > 1) {
          const rng = SeededRng.fromState(this.props.rngState)
          const chosen = options[rng.nextInt(0, options.length - 1)]
          const result = this.takeGenericQuest(chosen, cards, at, ids, classes)
          if (result.isRight()) this.props.rngState = rng.state()
          return result
        }
      }
      return this.takeGenericQuest(action, cards, at, ids, classes)
    }
    const index = this.actorIndex()
    const { player } = this.props.members[index]
    const generic = (player.openGenericQuests ?? []).find(
      (entry) => 'questId' in action && entry.questId === action.questId
    )
    if (generic && 'questId' in action)
      return this.useGenericQuest(action, generic, cards, at)
    const open = player.openZoneQuests ?? []
    const size = this.props.config.questBoardSize
    const zones = this.props.dimension.map.zones
    if (action.type === 'takeQuest') {
      const { questCardId } = action
      const zone = zones.find(({ zoneId }) => zoneId === player.zoneId)
      const board = [...questBoard(zone, size)]
      const slot = board.indexOf(questCardId)
      if (!zone || slot < 0 || !zoneQuest(cards, questCardId)?.stages.length)
        return left({ reason: 'questOfferUnavailable', questCardId })
      if (openQuestCount(player) >= this.props.config.maxOpenQuests)
        return left({ reason: 'questLimitReached', questCardId })
      if (this.turn.actionPoints < 1) return left({ reason: 'noActionPoints' })
      const restricted = restrictedDebit(player, cards, 'actionPoints')
      if (restricted) return left(restricted)
      const [next, ...rest] = questDrawPile(zone, size)
      board[slot] = next ?? null
      this.updateQuestBoard(zone, board, rest)
      const quest = {
        questId: ids.next().toString(),
        questCardId,
        originZoneId: zone.zoneId,
        stageIndex: 0,
      }
      this.replaceActor(index, {
        ...player,
        openZoneQuests: [...open, quest],
        questOrder: [...orderedQuestIds(player), quest.questId],
      })
    } else {
      const { questId } = action
      const quest = open.find((entry) => entry.questId === questId)
      if (!quest) return left({ reason: 'questNotOpen', questId })
      if (action.type === 'abandonQuest') {
        const origin = zones.find(({ zoneId }) => zoneId === quest.originZoneId)
        if (!origin) return left({ reason: 'questWrongZone', questId })
        const board = [...questBoard(origin, size)]
        const pile = [...questDrawPile(origin, size)]
        const vacant = board.indexOf(null)
        if (pile.length === 0 && vacant >= 0) board[vacant] = quest.questCardId
        else if (pile.length === 0 && board.length < size)
          board.push(quest.questCardId)
        else pile.push(quest.questCardId)
        this.updateQuestBoard(origin, board, pile)
        this.replaceActor(index, {
          ...player,
          openZoneQuests: open.filter((entry) => entry !== quest),
        })
      } else {
        const card = zoneQuest(cards, quest.questCardId)
        const zone = cards.get(player.zoneId)
        if (!card) return left({ reason: 'questWrongStage', questId })
        const reason = this.questStageRefusal(action.type, quest, card, zone)
        if (reason) return left({ reason, questId })
        if (this.turn.actionPoints < 1)
          return left({ reason: 'noActionPoints' })
        if (zone?.type !== 'zone')
          return left({ reason: 'questWrongZone', questId })
        const stage = card.stages[quest.stageIndex]
        if (
          (stage.type === 'randomEvent' || stage.type === 'combatEvent') &&
          quest.status !== 'completed'
        ) {
          const event =
            stage.type === 'randomEvent'
              ? cards.get(stage.eventCardId)
              : undefined
          if (
            (stage.type === 'randomEvent' &&
              (!isExecutableEvent(event) ||
                event.collectionId !== card.collectionId)) ||
            (stage.type === 'combatEvent' &&
              (!combatEnabled ||
                combatExecutionFields(stage.combat).length > 0))
          )
            return left({ reason: 'questWrongStage', questId })
          const restricted = restrictedDebit(player, cards, 'actionPoints')
          if (restricted) return left(restricted)
          const encounterId = ids.next().toValue()
          this.props.questAttempt = {
            questId,
            stageIndex: quest.stageIndex,
            encounterId,
            ...(stage.type === 'randomEvent' && {
              reservedCardId: stage.eventCardId,
            }),
          }
          this.replaceActor(index, {
            ...player,
            openZoneQuests: open.map((entry) =>
              entry === quest ? { ...quest, status: 'inProgress' } : entry
            ),
          })
          if (stage.type === 'randomEvent') {
            this.openEventAnticipation(index, encounterId, zone.zoneType)
          } else {
            this.props.savedAt = at
            this.engageCombat(
              index,
              encounterId,
              zone.zoneType,
              {
                ...stage.combat,
                id: card.id,
                type: 'combatEvent',
                title: card.title,
                collectionId: card.collectionId,
                flavorText: null,
              },
              zone,
              dimension,
              cards,
              this.props.rngState,
              combatEntry
            )
          }
        } else if (action.type === 'finishQuest') {
          const restricted = restrictedDebit(player, cards, 'actionPoints')
          if (restricted) return left(restricted)
          const explicitPeak = card.rewards.flatMap((step) =>
            step.type === 'effect'
              ? step.effect.activation.filter(
                  (activation) => activation.kind === 'gainPeak'
                )
              : []
          )
          const gain = explicitPeak.length
            ? explicitPeak.reduce(
                (total, activation) => total + activation.amount,
                0
              )
            : this.config.zoneQuestPeakGain
          this.deliverQuestRewards(
            index,
            {
              ...player,
              peak: player.peak + gain,
              openZoneQuests: open.filter((entry) => entry !== quest),
              completedZoneQuests: [
                ...(player.completedZoneQuests ?? []),
                {
                  dimensionCardId: this.dimension.dimensionCardId,
                  questCardId: card.id,
                },
              ],
            },
            {
              steps: card.rewards,
              zoneType: zone.zoneType,
              cursor: { nextStep: 0 },
            },
            { type: 'quest', questId, questCardId: card.id },
            cards,
            ids
          )
        } else {
          const restricted = restrictedDebit(player, cards, 'actionPoints')
          if (restricted) return left(restricted)
          this.replaceActor(index, {
            ...player,
            openZoneQuests: open.map((entry) =>
              entry === quest
                ? {
                    questId,
                    questCardId: quest.questCardId,
                    originZoneId: quest.originZoneId,
                    stageIndex: quest.stageIndex + 1,
                  }
                : entry
            ),
          })
        }
      }
    }
    if (action.type !== 'abandonQuest') this.spendActionPoint()
    this.pruneQuestOrder(index)
    this.props.savedAt = at
    return right(undefined)
  }

  private genericTargets(type: TOpenGenericQuest['type']) {
    const { config } = this.props
    return type === 'trialQuest'
      ? {
          randomEventSuccesses: config.trialRandomEventTarget,
          combatVictories: config.trialCombatTarget,
        }
      : {
          randomEventSuccesses: config.mentorRandomEventTarget,
          combatVictories: config.mentorCombatTarget,
        }
  }

  /** README 8.4: o custo base do mentor dobra a cada classe já adquirida. */
  private mentorCost(player: TPlayerState): number {
    return (
      this.props.config.mentorBaseGoldCost *
      2 ** (player.playerClasses.length - 1)
    )
  }

  /** Motivo de recusa de provação ou mentor, na ordem de D-112. */
  private genericQuestRefusal(
    action: TGenericQuestAction,
    player: TPlayerState,
    classes: readonly TClassDefinition[]
  ): Exclude<TQuestRefusal['reason'], 'paymentRestricted'> | null {
    const definition = classes.find(
      ({ playerClass }) => playerClass === action.classId
    )
    const owned = player.playerClasses.some(
      ({ playerClass }) => playerClass === action.classId
    )
    const specialized = (playerClass: string) =>
      (player.specializations ?? []).some(
        (entry) => entry.playerClass === playerClass
      )
    const blocked = (): Exclude<
      TQuestRefusal['reason'],
      'paymentRestricted'
    > | null =>
      player.openGenericQuests?.length
        ? 'genericQuestAlreadyOpen'
        : openQuestCount(player) >= this.props.config.maxOpenQuests
          ? 'questLimitReached'
          : null
    if (action.type === 'takeTrialQuest') {
      if (!owned || specialized(action.classId)) return 'questClassIneligible'
      if (
        !definition?.specializations?.some(
          ({ id }) => id === action.specializationId
        )
      )
        return 'questSpecializationIneligible'
      return (
        blocked() ??
        (player.peak < this.props.config.trialMinPeak
          ? 'questPeakTooLow'
          : this.turn.actionPoints < 1
            ? 'noActionPoints'
            : null)
      )
    }
    if (owned || !definition) return 'questClassIneligible'
    return (
      blocked() ??
      (!player.playerClasses.every(({ playerClass }) =>
        specialized(playerClass)
      )
        ? 'questSpecializationIneligible'
        : this.turn.actionPoints < 1
          ? 'noActionPoints'
          : player.gold < this.mentorCost(player)
            ? 'notEnoughGold'
            : null)
    )
  }

  private genericFinishRefusal(
    quest: TOpenGenericQuest,
    zone: TCard | undefined
  ): Exclude<TQuestRefusal['reason'], 'paymentRestricted'> | null {
    const targets = this.genericTargets(quest.type)
    if (!acceptsGenericQuests(zone)) return 'questWrongZone'
    if (
      (quest.randomEventSuccesses ?? 0) < targets.randomEventSuccesses ||
      (quest.combatVictories ?? 0) < targets.combatVictories
    )
      return 'questObjectivesIncomplete'
    return this.turn.actionPoints < 1 ? 'noActionPoints' : null
  }

  private takeGenericQuest(
    action: TGenericQuestAction,
    cards: ReadonlyMap<string, TCard>,
    at: Date,
    ids: IdGenerator,
    classes: readonly TClassDefinition[]
  ): Either<TQuestRefusal, undefined> {
    const index = this.actorIndex()
    const { player } = this.props.members[index]
    const target = {
      classId: action.classId,
      ...(action.type === 'takeTrialQuest' && {
        specializationId: action.specializationId,
      }),
    }
    if (!acceptsGenericQuests(cards.get(player.zoneId)))
      return left({ reason: 'questWrongZone', ...target })
    const reason = this.genericQuestRefusal(action, player, classes)
    if (reason) return left({ reason, ...target })
    const restricted = restrictedDebit(
      player,
      cards,
      'actionPoints',
      ...(action.type === 'trainWithMentor' && this.mentorCost(player) > 0
        ? ['payGold' as const]
        : [])
    )
    if (restricted) return left(restricted)
    // A recusa acima já conferiu a classe contra o catálogo publicado.
    const classId = action.classId as TPlayerClass
    const questId = ids.next().toString()
    const quest: TOpenGenericQuest =
      action.type === 'takeTrialQuest'
        ? {
            questId,
            type: 'trialQuest',
            classId,
            specializationId: action.specializationId,
          }
        : { questId, type: 'mentorQuest', classId }
    const gold =
      action.type === 'trainWithMentor'
        ? player.gold - this.mentorCost(player)
        : player.gold
    this.replaceActor(index, {
      ...player,
      gold,
      openGenericQuests: [...(player.openGenericQuests ?? []), quest],
      questOrder: [...orderedQuestIds(player), questId],
    })
    if (action.type === 'trainWithMentor')
      this.props.turn = { ...this.props.turn, actionPoints: 0 }
    else this.spendActionPoint()
    this.props.savedAt = at
    return right(undefined)
  }

  private useGenericQuest(
    action: Extract<TQuestAction, { questId: string }>,
    quest: TOpenGenericQuest,
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<TQuestRefusal, undefined> {
    const { questId } = action
    const index = this.actorIndex()
    const { player } = this.props.members[index]
    const open = (player.openGenericQuests ?? []).filter(
      (entry) => entry !== quest
    )
    if (action.type === 'continueQuest')
      return left({ reason: 'questWrongStage', questId })
    if (action.type === 'abandonQuest')
      this.replaceActor(index, { ...player, openGenericQuests: open })
    else {
      const reason = this.genericFinishRefusal(quest, cards.get(player.zoneId))
      if (reason) return left({ reason, questId })
      const restricted = restrictedDebit(player, cards, 'actionPoints')
      if (restricted) return left(restricted)
      const granted =
        quest.type === 'trialQuest'
          ? {
              specializations: [
                ...(player.specializations ?? []),
                {
                  playerClass: quest.classId,
                  specializationId: quest.specializationId,
                  deckLockMet: false,
                },
              ],
            }
          : {
              playerClasses: [
                ...player.playerClasses,
                { playerClass: quest.classId, deckLockMet: false },
              ],
            }
      this.replaceActor(index, {
        ...player,
        ...granted,
        peak: player.peak + this.props.config.genericQuestPeakGain,
        openGenericQuests: open,
      })
      this.spendActionPoint()
    }
    this.pruneQuestOrder(index)
    this.props.savedAt = at
    return right(undefined)
  }

  private questStageRefusal(
    type: 'continueQuest' | 'finishQuest',
    quest: TOpenZoneQuest,
    card: TZoneQuestCard,
    zone: TCard | undefined
  ): Exclude<TQuestRefusal['reason'], 'paymentRestricted'> | null {
    const stage = card.stages[quest.stageIndex]
    if (!stage || quest.status === 'inProgress') return 'questWrongStage'
    const startsAttempt =
      (stage.type === 'randomEvent' || stage.type === 'combatEvent') &&
      quest.status !== 'completed'
    const isFinalStage = quest.stageIndex === card.stages.length - 1
    if ((type === 'finishQuest') !== (isFinalStage && !startsAttempt))
      return 'questWrongStage'
    const { location } = stage
    if (
      zone?.type !== 'zone' ||
      (location.type === 'zoneType'
        ? zone.zoneType !== location.zoneType
        : zone.title !== location.title)
    )
      return 'questWrongZone'
    if (
      stage.type === 'objectives' &&
      ((quest.randomEventSuccesses ?? 0) < stage.randomEventSuccesses ||
        (quest.combatVictories ?? 0) < stage.combatVictories)
    )
      return 'questObjectivesIncomplete'
    return null
  }

  private recordQuestOutcome(
    player: TPlayerState,
    encounterId: string,
    succeeded: boolean,
    counter: 'randomEventSuccesses' | 'combatVictories' | null,
    cards: ReadonlyMap<string, TCard>,
    ownsAttempt = true
  ): TPlayerState {
    if (!player.openZoneQuests?.length && !player.openGenericQuests?.length)
      return player
    const attempt = this.questAttempt
    return {
      ...player,
      ...(player.openGenericQuests?.length
        ? {
            openGenericQuests: player.openGenericQuests.map((quest) => {
              const current = quest[counter ?? 'combatVictories'] ?? 0
              return counter &&
                current < this.genericTargets(quest.type)[counter]
                ? { ...quest, [counter]: current + 1 }
                : quest
            }),
          }
        : {}),
      ...(player.openZoneQuests && {
        openZoneQuests: player.openZoneQuests.map((quest) => {
          if (
            ownsAttempt &&
            attempt?.encounterId === encounterId &&
            quest.questId === attempt.questId &&
            quest.stageIndex === attempt.stageIndex &&
            quest.status === 'inProgress'
          )
            return { ...quest, status: succeeded ? 'completed' : 'ready' }
          if (!counter) return quest
          const stage = zoneQuest(cards, quest.questCardId)?.stages[
            quest.stageIndex
          ]
          const current = quest[counter] ?? 0
          return stage?.type === 'objectives' && current < stage[counter]
            ? { ...quest, [counter]: current + 1 }
            : quest
        }),
      }),
    }
  }

  /** Mantém em `questOrder` só os ids ainda abertos (D-112). */
  private pruneQuestOrder(index: number): void {
    const { player } = this.props.members[index]
    if (player.questOrder)
      this.replaceActor(index, {
        ...player,
        questOrder: orderedQuestIds(player),
      })
  }

  private deliverQuestRewards(
    index: number,
    player: TPlayerState,
    delivery: QuestRewardDelivery,
    source: Extract<TPendingReward['source'], { type: 'quest' }>,
    cards: ReadonlyMap<string, TCard>,
    ids?: IdGenerator
  ): void {
    const result = this.resolveOutcomeSteps(
      player,
      delivery.steps,
      delivery.cursor,
      delivery.zoneType,
      source.questCardId,
      source.questId,
      'success',
      source,
      cards,
      ids
    )
    this.props.questRewardDelivery = result.cursor
      ? { ...delivery, cursor: result.cursor }
      : undefined
    this.replaceActor(index, result.player)
  }

  private updateQuestBoard(
    zone: TMapZone,
    board: readonly (string | null)[],
    pile: readonly string[]
  ): void {
    const { dimension } = this.props
    this.props.dimension = {
      ...dimension,
      map: {
        ...dimension.map,
        zones: dimension.map.zones.map((entry) =>
          entry === zone
            ? { ...entry, questBoard: board, questDrawPile: pile }
            : entry
        ),
      },
    }
  }

  canStartEvent(
    zone: TZoneCard | null,
    dimension: TDimensionCard | null,
    cards: ReadonlyMap<string, TCard>,
    combatEnabled = true
  ): boolean {
    if (!zone?.zoneActions.includes('startEvent')) return false
    const deck = this.eventDecks.find(
      (entry) => entry.zoneType === zone.zoneType
    )
    const ids = deck
      ? [
          ...deck.cards,
          ...deck.discard,
          ...this.combatDeckAdditions(
            zone.zoneType,
            dimension,
            cards,
            combatEnabled
          ),
        ]
      : (dimension?.eventDecks
          ?.find((entry) => entry.zoneType === zone.zoneType)
          ?.cards.map(({ cardId }) => cardId) ?? [])
    return ids.some((id) =>
      combatEnabled
        ? isPlayableEvent(cards.get(id))
        : isExecutableEvent(cards.get(id))
    )
  }

  combatActions(state = this.combat): TCombatAction['type'][] {
    if (
      !state ||
      (state.participants
        ? !state.participants.some(
            ({ memberId, condition }) =>
              memberId === state.turn.actorId && condition === 'standing'
          )
        : state.turn.actorId !== state.memberId ||
          combatIsTerminal(
            state,
            this.props.members[this.actorIndex()].player.health
          ))
    )
      return []
    const actions: TCombatAction['type'][] = []
    if (state.effects.length) actions.push('activateCombatEffect')
    if (state.abilities.length) actions.push('useAbility')
    if (state.escape.unavailableReason === null) actions.push('escapeCombat')
    if (state.attackTargetIds.length) actions.push('combatAttack')
    actions.push('endCombatTurn')
    return actions
  }

  private combatDeckAdditions(
    zoneType: TEventDeck['zoneType'],
    dimension: TDimensionCard | null,
    cards: ReadonlyMap<string, TCard>,
    combatEnabled: boolean
  ): string[] {
    const upgraded = this.props.upgradedCombatDecks
    if (
      !combatEnabled ||
      !upgraded ||
      upgraded.includes(zoneType) ||
      !dimension
    )
      return []
    return (
      dimension.eventDecks?.find((entry) => entry.zoneType === zoneType)
        ?.cards ?? []
    )
      .filter(
        ({ cardId }) =>
          isExecutableCombatEvent(cards.get(cardId)) &&
          !this.isDefeatedEventBoss(cardId)
      )
      .flatMap(({ cardId, copies }) =>
        Array.from({ length: copies }, () => cardId)
      )
  }

  /**
   * A carta em uso no `slot` com o estado dela aplicado (REQ-148): refino no
   * modificador principal e efeitos e habilidades dos encantamentos ligados.
   */
  /** A carta de onde saem as habilidades do slot: equipamento ou montaria (REQ-157). */
  private abilityCard(
    player: TPlayerState,
    slot: TAbilitySlot,
    cards: ReadonlyMap<string, TCard>
  ): TEquipmentCard | TMountCard | undefined {
    return slot === 'mount'
      ? (mountCardOf(player, cards) ?? undefined)
      : this.equippedCard(player, slot, cards)
  }

  private equippedCard(
    player: TPlayerState,
    slot: TEquipmentSlot,
    cards: ReadonlyMap<string, TCard>
  ): TEquipmentCard | undefined {
    const id = player.equipment[slot]
    const card = id ? cards.get(id) : undefined
    return card?.type === 'equipment'
      ? applyEquipmentState(
          card,
          player.equipmentStates?.[slot],
          this.config.refineBonusPercent
        )
      : undefined
  }

  previewEvent(
    zone: TZoneCard,
    dimension: TDimensionCard | null,
    cards: ReadonlyMap<string, TCard>
  ) {
    const deck = this.eventDecks.find((d) => d.zoneType === zone.zoneType)
    const playable = (id: string) => isPlayableEvent(cards.get(id))
    const next = deck?.cards.find(playable)
    if (next) return cards.get(next)
    const pool = deck
      ? deck.discard
      : (dimension?.eventDecks
          ?.find((d) => d.zoneType === zone.zoneType)
          ?.cards.flatMap(({ cardId, copies }) =>
            Array<string>(copies).fill(cardId)
          ) ?? [])
    const [id] = shuffle(
      pool.filter(playable),
      SeededRng.fromState(this.rngState)
    )
    return cards.get(id)
  }

  previewFight(
    card: TCombatEventCard,
    cards: ReadonlyMap<string, TCard>,
    player = this.props.members[this.actorIndex()].player
  ) {
    const { id } = this.props.members[this.actorIndex()]
    const memberId = id.toString()
    const state = createCombat(
      'preview',
      card,
      memberId,
      this.combatPlayer(player, cards),
      this.config
    )
    const fighter = this.combatPlayer(player, cards, undefined, false, state)
    return { state, fighter: { ...fighter, memberId } }
  }

  private combatPlayer(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    power?: number,
    projectile = false,
    battle: TCombatState | null | undefined = this.props.combat,
    used?: TUsedAbility
  ): Parameters<typeof resolveCombatTurn>[1] {
    const equipment = this.combatEquipment(player, cards)
    const sources = this.abilityTriggerSources(
      player,
      cards,
      battle ?? undefined
    )
    const conditional = battle
      ? this.conditionalCombatStatuses(player, cards, battle, sources)
      : []
    const modifierInput = {
      ...this.combatModifierInput(
        player,
        cards,
        battle,
        equipment,
        conditional,
        power,
        projectile
      ),
      ability: used,
    }
    const passives = passiveActivationsOf(player, cards)
    const passiveDefenses = sources.flatMap(
      ({ origin, effects, passiveAbility }) => {
        if (
          !passiveAbility &&
          origin?.type !== 'equipment' &&
          origin?.type !== 'mount' &&
          origin?.type !== 'specialization'
        )
          return []
        return effects.flatMap((effect) => {
          if (
            effect.trigger !== null ||
            effect.cost.length ||
            (!passiveAbility && effect.duration.kind !== 'whileSourceActive')
          )
            return []
          return effect.activation.filter(
            ({ kind }) =>
              kind === 'elementResistance' ||
              kind === 'elementImmunity' ||
              kind === 'elementVulnerability'
          )
        })
      }
    )
    return {
      health: player.health,
      snapshot: player,
      update: (update) => this.recordCombatUpdates(update),
      limbo: this.limboSink,
      withSnapshot: (state) =>
        this.combatPlayer(state, cards, power, projectile, battle, used),
      statuses: player.statuses,
      passiveDefenses: [
        ...passiveDefenses,
        ...conditional.flatMap(({ activation }) => activation),
      ],
      projectileAccuracyIncluded: projectile,
      brokenEquipment: player.brokenEquipment,
      elementBonuses: elementBonusesOf(
        equipment.filter((card) => equipmentWorks(card, player.peak)),
        player.equipmentStates
      ),
      elementalAdvantages: passives.flatMap((entry) =>
        entry.kind === 'elementalAdvantageOverride' ? [entry.percent] : []
      ),
      extraAttacks: extraAttacksOf(passives),
      debuffBoost: debuffBoostOf(passives),
      enemyAura: this.enemyAuraOf([player], cards),
      equippedSlots: EQUIPMENT_SLOTS.filter(
        (slot) => player.equipment[slot] !== null
      ),
      reactionPending: () => this.triggeredEffectChoice !== null,
      react: (fighter, state, notices, rng) => {
        const triggered = this.resolveCombatReactions(
          fighter.snapshot ?? player,
          cards,
          rng.state(),
          state,
          notices
        )
        return {
          fighter: this.combatPlayer(
            triggered.player,
            cards,
            power,
            projectile,
            triggered.battle ?? state,
            used
          ),
          rng: SeededRng.fromState(triggered.rngState),
          state: triggered.battle,
        }
      },
      refresh: (health, statuses, brokenEquipment) =>
        this.combatPlayer(
          { ...player, health, statuses, brokenEquipment },
          cards,
          power,
          projectile,
          battle,
          used
        ),
      shield: equipment.some(
        (card) =>
          card.slot === 'shield' &&
          (card.peakRequirement === null || player.peak >= card.peakRequirement)
      ),
      modifiers: effectiveModifiers(modifierInput),
      ...(sources.some(({ effects }) => effects.some(dependsOnTarget)) && {
        modifiersAgainst: (target) =>
          effectiveModifiers({ ...modifierInput, target }),
      }),
    }
  }

  private combatEquipment(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>
  ): TEquipmentCard[] {
    return EQUIPMENT_SLOTS.flatMap((slot) => {
      if (player.brokenEquipment?.includes(slot)) return []
      const id = player.equipment[slot]
      const card = id ? cards.get(id) : undefined
      return card?.type === 'equipment' ? [card] : []
    })
  }

  /**
   * Auras que valem para o jogador no combate (REQ-348): as dele e as dos
   * participantes de pé. `state` ausente = o combate ainda não começou.
   */
  private combatAuras(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    state: TCombatState | null | undefined
  ): TCombatAura[] {
    const from = (owner: TPlayerState) => {
      const { sources, context } = passiveSourcesOf(owner, cards)
      return combatAurasOf(sources, context)
    }
    const allies = state?.group
      ? this.standingCombatMembers(state).filter(
          ({ memberId }) => memberId !== state.memberId
        )
      : []
    return [...from(player), ...allies.flatMap((ally) => from(ally.player))]
  }

  /** A maior redução por modificador que estes donos impõem aos inimigos (REQ-368). */
  private enemyAuraOf(
    owners: readonly TPlayerState[],
    cards: ReadonlyMap<string, TCard>
  ) {
    const auras = owners.flatMap((owner) => {
      const { sources, context } = passiveSourcesOf(owner, cards)
      return combatAurasOf(sources, context, 'enemyAuraFlat')
    })
    return [...strongestAuras(auras, -1)].map(([modifier, { amount }]) => ({
      modifier,
      amount,
    }))
  }

  /** Refaz a redução nos inimigos com quem está de pé agora (REQ-368). */
  private refreshEnemyAura(
    state: TCombatState,
    cards: ReadonlyMap<string, TCard>
  ): TCombatState {
    const owners = state.group
      ? this.standingCombatMembers(state).map(({ player }) => player)
      : [this.props.members[this.combatMemberIndex(state.memberId)].player]
    return withEnemyAura(state, this.enemyAuraOf(owners, cards), this.config)
  }

  /** As auras de um participante, para a composição fora do turno dele. */
  memberCombatAuras(
    member: PartyMember,
    cards: ReadonlyMap<string, TCard>
  ): TCombatAura[] {
    const state = this.props.combat
    const id = member.id.toString()
    if (
      !state ||
      (state.group
        ? !this.standingCombatMembers(state).some(
            ({ memberId }) => memberId === id
          )
        : state.memberId !== id)
    )
      return []
    return this.combatAuras(member.player, cards, { ...state, memberId: id })
  }

  private combatModifierInput(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    state: TCombatState | null | undefined,
    equipment: TEquipmentCard[],
    conditional: readonly TPlayerStatus[],
    power: number | undefined,
    projectile: boolean
  ): TEffectiveModifiersInput {
    return {
      ...player,
      auras: this.combatAuras(player, cards, state),
      equipment,
      slots: player.equipment,
      cards,
      mountCard: mountCardOf(player, cards),
      refineBonusPercent: this.config.refineBonusPercent,
      statuses: [...player.statuses, ...conditional],
      abilityOwner: player,
      combat: {
        power,
        projectileAccuracyBonusPercent: projectile
          ? this.config.projectileAccuracyBonusPercent
          : 0,
        exhaustionPenaltyPercent:
          player.vigor === 0 ? this.config.exhaustionPenaltyPercent : 0,
      },
    }
  }

  private conditionalCombatStatuses(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    state: TCombatState,
    sources = this.abilityTriggerSources(player, cards, state)
  ) {
    const living = state.enemies.filter(({ health }) => health > 0).length
    const used =
      state.abilityUsage?.filter(({ actorId }) => actorId === state.memberId) ??
      []
    const first = used[0]?.element
    const same =
      first !== undefined &&
      first !== null &&
      used.every(({ element }) => element === first)
    return sources.flatMap((origin) =>
      origin.effects.flatMap((effect, index) => {
        const trigger = effect.trigger
        if (!trigger || effect.cost.length !== 0) return []
        let matches = trigger.kind === 'whileUsedAbilitiesSameElement' && same
        if (trigger.kind === 'whileEnemyCount') {
          const { count, op } = trigger
          matches = {
            eq: living === count,
            lt: living < count,
            lte: living <= count,
            gt: living > count,
            gte: living >= count,
          }[op]
        }
        if (!matches) return []
        const status = abilityEffectStatus(
          {
            ...effect,
            duration: { kind: 'infinite' },
            mark:
              'mark' in effect
                ? (effect.mark ?? 'buff')
                : effect.polarity === 'positive'
                  ? 'buff'
                  : 'debuff',
          },
          origin.origin ? originSource(origin.origin) : origin.id,
          `${state.id}:conditional:${origin.key}:${index}`,
          index
        )
        return status ? [status] : []
      })
    )
  }

  private boostableCards(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    classes: readonly TClassDefinition[]
  ) {
    const { attributes, main } = boostOptions(player, classes, cards)
    return handCopiesOf(player).flatMap(({ copyId, cardId }) => {
      const attrs = attributes(cardId)
      return attrs.length
        ? [
            {
              copyId,
              role: attrs.some((a) => main.has(a))
                ? ('main' as const)
                : ('secondary' as const),
            },
          ]
        : []
    })
  }

  previewAttackBoost(
    action: {
      combatId: string
      turnId: string
      boostCopyIds: string[]
      targetId?: string
    },
    cards: ReadonlyMap<string, TCard>,
    classes: readonly TClassDefinition[]
  ): Either<
    TCombatRefusal,
    {
      preview: TAttackBoostPreview
      selection: { copyId: string; cardId: string }[]
      paid: TPlayerState
    }
  > {
    const battle = this.props.combat
    if (!battle || battle.id !== action.combatId)
      return left('staleCombat' as const)
    if (battle.turn.id !== action.turnId)
      return left('staleCombatTurn' as const)
    if (this.choosing) return left('choicePending' as const)
    const index = this.combatActorIndex(battle)
    const state = this.focusCombat(battle, index)
    const { player, kind } = this.props.members[index]
    if (!player.health) return left('playerDown' as const)
    if (kind !== 'human' || !this.combatActions().includes('combatAttack'))
      return left('wrongCombatPhase' as const)
    const { targetId } = action
    if (targetId !== undefined) {
      if (!combatAttackTargets(state, player.health).includes(targetId))
        return left('combatTargetUnavailable')
      if (!combatBoostTargets(state, player.health).includes(targetId))
        return left('boostForbidden')
    }
    if (!action.boostCopyIds.length) return left('boostCardNotInHand')
    const options = boostOptions(player, classes, cards)
    const hand = new Map(
      handCopiesOf(player).map((copy) => [copy.copyId, copy])
    )
    const selection: { copyId: string; cardId: string }[] = []
    for (const id of action.boostCopyIds) {
      const copy = hand.get(id)
      if (!copy) return left('boostCardNotInHand' as const)
      if (!options.attributes(copy.cardId).length)
        return left('boostCardNotEligible' as const)
      selection.push(copy)
      hand.delete(id)
    }
    const bonus = boostBonus(options, selection, this.config)
    const paid = discardHand(player, action.boostCopyIds)
    const target = state.enemies.find(({ id }) => id === targetId)
    const input = {
      ...this.combatModifierInput(
        paid,
        cards,
        state,
        this.combatEquipment(paid, cards),
        this.conditionalCombatStatuses(
          paid,
          cards,
          state,
          this.abilityTriggerSources(paid, cards, state)
        ),
        undefined,
        false
      ),
      target: target && attackTarget(state, target),
    }
    const attack = effectiveModifiers(input).attack
    const boostedAttack = effectiveModifiers(input, {
      bonusPercent: bonus.bonusPercent,
      count: selection.length,
    }).attack
    return right({
      preview: { ...bonus, attack, boostedAttack },
      selection,
      paid,
    })
  }

  takeCombatAction(
    action: TCombatAction,
    cards: ReadonlyMap<string, TCard>,
    at: Date,
    classes: readonly TClassDefinition[] = []
  ): Either<TCombatRefusal, void> {
    const battle = this.props.combat
    if (!battle || battle.id !== action.combatId) return left('staleCombat')
    if (battle.turn.id !== action.turnId) return left('staleCombatTurn')
    if (this.choosing) return left('choicePending')
    const index = this.combatActorIndex(battle)
    const state = this.focusCombat(battle, index)
    if (battle.group && state.turn.actorId !== state.memberId)
      return left('wrongCombatPhase')
    const player = this.props.members[index].player
    if (player.health === 0) return left('playerDown')
    if (
      action.type === 'useAbility' ||
      action.type === 'activateCombatEffect'
    ) {
      if (
        state.turn.actorId !== state.memberId ||
        state.turn.phase !== 'prepare' ||
        combatIsTerminal(state, player.health)
      )
        return left('wrongCombatPhase')
      return action.type === 'useAbility'
        ? this.useCombatAbility(action, state, index, player, cards, at)
        : this.activateCombatEffect(action, state, index, player, cards, at)
    }
    if (action.type === 'escapeCombat') {
      if (
        state.turn.actorId !== state.memberId ||
        combatIsTerminal(state, player.health)
      )
        return left('wrongCombatPhase')
      const escape = this.combatEscape(state, player, cards, false)
      if (escape.unavailableReason) return left(escape.unavailableReason)
      const restricted =
        escape.vigorCost > 0 && restrictedDebit(player, cards, 'spendVigor')
      if (restricted) return left(restricted)
      const reaction = this.resolveCombatReactions(
        player,
        cards,
        this.rngState,
        state,
        [],
        `${state.turn.id}:escape`,
        (trigger) => trigger?.kind === 'onCombatFleeAttempt'
      )
      const battle = reaction.battle ?? state
      this.props.rngState = reaction.rngState
      this.props.savedAt = at
      this.eventCatalog = cards
      const pending = this.props.pendingTriggeredEffects
      if (pending) {
        pending.continuation = { type: 'combatEscape' }
        this.props.combat = this.storeCombatFocus(battle, index)
        this.replaceActor(index, reaction.player)
      } else {
        this.resolveCombatEscape(battle, index, reaction.player, cards)
      }
      return right(undefined)
    }
    if (!this.combatActions().includes(action.type))
      return left('wrongCombatPhase')
    const targetId =
      action.type === 'combatAttack' ? action.targetId : undefined
    if (
      targetId !== undefined &&
      !combatAttackTargets(state, player.health).includes(targetId)
    )
      return left('combatTargetUnavailable')

    let attacker = player
    let boostedAttack: number | undefined
    if (action.type === 'combatAttack' && action.boostCopyIds?.length) {
      const result = this.previewAttackBoost(
        { ...action, boostCopyIds: action.boostCopyIds },
        cards,
        classes
      )
      if (result.isLeft()) return left(result.value)
      const { selection, paid, preview } = result.value
      attacker = paid
      boostedAttack = preview.boostedAttack
      this.recordCombatUpdates({
        type: 'combatAttackBoosted',
        combatId: state.id,
        actorId: state.memberId,
        targetId: action.targetId,
        cards: selection,
        bonusPercent: preview.bonusPercent,
      })
    }
    this.props.savedAt = at
    this.finishCombatTurn(
      state,
      index,
      attacker,
      cards,
      targetId,
      false,
      false,
      true,
      boostedAttack
    )
    return right(undefined)
  }

  private finishCombatTurn(
    state: TCombatState,
    index: number,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    targetId?: string,
    resume = false,
    failedEscape = false,
    advanceEnemies = true,
    boostedAttack?: number
  ) {
    const resolved = resolveCombatTurn(
      state,
      {
        ...this.combatPlayer(player, cards, undefined, false, state),
        boostedAttack,
      },
      this.config,
      SeededRng.fromState(this.rngState),
      targetId,
      resume,
      failedEscape,
      state.group && {
        fighters: () =>
          this.standingCombatMembers(state).map(
            ({ memberId, index, player }) => ({
              memberId,
              fighter: this.combatPlayer(
                player,
                cards,
                undefined,
                false,
                this.focusCombat(state, index)
              ),
            })
          ),
        commit: (memberId, fighter) => {
          const index = this.combatMemberIndex(memberId)
          this.replaceActor(index, {
            ...(fighter.snapshot ?? this.props.members[index].player),
            health: fighter.health,
            statuses: fighter.statuses ?? [],
            brokenEquipment: fighter.brokenEquipment,
          })
        },
      }
    )
    const pending = this.props.pendingTriggeredEffects
    if (pending) pending.continuation = { type: 'combatTurn' }
    this.props.rngState = resolved.rngState
    this.eventCatalog = cards
    const changed = {
      ...(resolved.snapshot ?? player),
      health: resolved.health,
      statuses: resolved.statuses,
      brokenEquipment: resolved.brokenEquipment,
    }
    if (state.group) {
      const battle = this.recordGroupAttacker(
        resolved.state,
        targetId ? [targetId] : []
      )
      this.settleGroupStep(
        index,
        battle,
        changed,
        cards,
        resolved.turnCompleted
      )
      if (advanceEnemies) this.advanceGroupEnemies(cards)
      return
    }
    this.settleCombat(index, resolved.state, changed, cards, {
      playerDownBeforeLastEnemy: resolved.playerDownBeforeLastEnemy,
    })
  }

  private settleCombat(
    index: number,
    state: TCombatState,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    { escaped = false, playerDownBeforeLastEnemy = false } = {}
  ) {
    if (state.group) {
      this.settleGroupStep(index, state, player, cards, escaped, escaped)
      this.advanceGroupEnemies(cards)
      return
    }
    const won =
      !playerDownBeforeLastEnemy &&
      state.enemies.every(({ health }) => health === 0)
    const down = player.health === 0
    if (
      this.triggeredEffectChoice ||
      (!escaped && !combatIsTerminal(state, player.health))
    ) {
      this.replaceActor(index, player)
      this.props.combat = this.refreshEnemyAura(state, cards)
      return
    }
    const resolution = won ? 'victory' : down ? 'defeat' : 'escaped'
    const cause = won
      ? 'enemiesDefeated'
      : down
        ? 'playerDown'
        : escaped
          ? 'escapeSucceeded'
          : 'cycleLimit'
    const startingPeak = player.peak
    const peak =
      resolution === 'escaped'
        ? Math.max(0, player.peak - this.config.combatEscapePeakLoss)
        : player.peak
    const health = Math.min(
      this.afterPact(player),
      maxHealthOf({ ...player, peak })
    )
    this.healthReport(state.id)(null, state.memberId, player.health, health)
    player = {
      ...player,
      down,
      peak,
      vigor: Math.min(peak, player.vigor),
      health,
      abilityUsage: undefined,
      statuses: combatStatusesAfterEnd(player.statuses, won),
    }
    this.props.combat = null
    this.props.lastCombatResult = {
      ...(state.finalBoss && { finalBoss: true }),
      combatId: state.id,
      cardId: state.card.id,
      memberId: state.memberId,
      resolution,
      cause,
      playerDown: down,
      peakDelta: peak - startingPeak,
    }
    if (won && !down)
      player = this.rollVictoryGold(state.id, state.memberId, player, cards)
    player = this.recordQuestOutcome(
      player,
      state.id,
      won,
      won && !down ? 'combatVictories' : null,
      cards
    )
    const zoneType = this.props.combatZone
    this.props.combatZone = undefined
    const hasOutcomePeak = state.card.goodOutcome.steps?.some(
      (step) =>
        step.type === 'effect' &&
        step.effect.activation.some(({ kind }) => kind === 'gainPeak')
    )
    const victoryPeak = won
      ? state.card.enemies.reduce(
          (total, enemy) =>
            total +
            (enemy.enemyCategory === 'boss'
              ? this.config.bossPeakGain
              : hasOutcomePeak
                ? 0
                : enemy.enemyCategory === 'elite'
                  ? 3
                  : 1),
          0
        )
      : 0
    if (zoneType === undefined) {
      if (state.finalBoss && won) {
        player = { ...player, peak: player.peak + victoryPeak }
        this.props.lastCombatResult.peakDelta += victoryPeak
      }
      this.replaceActor(index, player)
      this.recordCombatUpdates({
        type: 'combatEnded',
        combatId: state.id,
        result: this.lastCombatResult!,
      })
      return
    }
    this.props.combatOutcome = {
      card: state.card,
      zoneType,
      cursor: { nextStep: 0 },
      startingPeak,
      victoryPeak,
    }
    this.finishCombatOutcome(index, player, cards)
    this.recordCombatUpdates({
      type: 'combatEnded',
      combatId: state.id,
      result: this.lastCombatResult!,
    })
  }

  private finishCombatOutcome(
    index: number,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    ids?: IdGenerator
  ) {
    const result = this.props.lastCombatResult
    const pending = this.props.combatOutcome
    if (!result || !pending) return
    const { card, zoneType, startingPeak } = pending
    const phase = result.resolution === 'victory' ? 'success' : 'setback'
    const outcome =
      result.resolution === 'escaped'
        ? null
        : phase === 'success'
          ? card.goodOutcome
          : card.badOutcome
    const resolved = this.resolveOutcomeSteps(
      player,
      outcome?.steps ?? [],
      pending.cursor,
      zoneType,
      card.id,
      result.combatId,
      phase,
      { type: 'combatEvent', combatId: result.combatId },
      cards,
      ids
    )
    player = {
      ...resolved.player,
      peak: resolved.player.peak + (resolved.cursor ? 0 : pending.victoryPeak),
      down: resolved.player.health === 0 || result.playerDown,
      health: result.playerDown ? 0 : resolved.player.health,
    }
    this.props.lastCombatResult = {
      ...result,
      playerDown: player.down === true,
      peakDelta: player.peak - startingPeak,
    }
    this.replaceActor(index, player)
    if (resolved.cursor) {
      this.props.combatOutcome = { ...pending, cursor: resolved.cursor }
      return
    }
    this.props.combatOutcome = null
    this.releaseEventCard(
      result.combatId,
      zoneType,
      card.id,
      result.resolution === 'victory' && !result.finalBoss && hasBoss(card)
    )
  }

  private useCombatAbility(
    action: Extract<TCombatAction, { type: 'useAbility' }>,
    state: TCombatState,
    index: number,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<TCombatRefusal, void> {
    const slot = abilitySlotOf(action)
    if (slot === 'mount' && !player.mount) return left('noMount')
    const source = equippedAbility(player, cards, slot, action.abilityId, true)
    if (!source || source.ability.form === 'passive')
      return left('combatAbilityUnavailable')
    const { card } = source
    const living = state.enemies.filter(({ health }) => health > 0)
    const modified = abilityWithModifiers(
      source.ability,
      player,
      cards,
      card.tags,
      living.length
    )
    const usage = combatAbilityUsage(state, state.memberId, slot, modified.id)
    // REQ-255: Canalizada só amplifica no uso que completa as cargas.
    const amplify = releasesCharges(modified, usage?.charges)
      ? modified.amplify
      : null
    const units = action.amplify?.units ?? 0
    const ability = amplifiedAbility({ ...modified, amplify }, units)
    if (
      (usage?.cooldown ?? 0) > 0 ||
      (usage?.uses ?? 0) >= ability.usesPerTurn ||
      this.continuousAbilityActive(state, slot, ability)
    )
      return left('combatAbilityUnavailable')
    const targets =
      ability.target === 'opponent'
        ? living.filter(({ id }) => id === action.targetId)
        : ability.target === 'allOpponents'
          ? living
          : []
    const allyTarget =
      ability.target === 'ally' &&
      action.targetId !== undefined &&
      this.combatAllyTargets(state, ability.effects).includes(action.targetId)
    if (
      ability.target === 'ally'
        ? !allyTarget
        : ability.target === 'opponent'
          ? targets.length === 0
          : action.targetId !== undefined
    )
      return left('combatTargetUnavailable')
    const paid = payAbilityAmplified(
      player,
      card.id,
      ability.cost,
      amplify,
      {
        units,
        payment: action.payment,
        amplifyPayment: action.amplify?.payment,
      },
      cards,
      this.rngState,
      living.length
    )
    if (paid.isLeft())
      return left(
        paid.value.reason === 'paymentRestricted'
          ? paid.value
          : paid.value.reason
      )
    let rng = SeededRng.fromState(paid.value.rngState)
    this.recordCombatUpdates({
      type: 'combatAbilityUsed',
      combatId: state.id,
      actorId: state.memberId,
      abilityId: ability.id,
      equipmentSlot: slot === 'mount' ? null : slot,
      mountAbility: slot === 'mount',
      amplifiedUnits: units,
      targetIds: !releasesCharges(modified, usage?.charges)
        ? []
        : ability.target === 'self'
          ? [state.memberId]
          : allyTarget
            ? [action.targetId!]
            : targets.map(({ id }) => id),
    })
    const report = this.healthReport(state.id)
    report(
      state.memberId,
      state.memberId,
      player.health,
      paid.value.player.health
    )
    const registered = registerCombatAbility(
      state,
      state.memberId,
      slot,
      ability,
      player.health,
      card.id
    )
    let changed = {
      ...paid.value.player,
      statuses: statusesAfterAbility(
        paid.value.player.statuses,
        ability.element
      ) as readonly TPlayerStatus[],
    }
    let combat: TCombatState = registered.state
    const notices: CombatNotice[] = []
    const costs = [...ability.cost, ...(units ? (amplify?.unitCost ?? []) : [])]
    const usedAbility: UsedTriggerAbility = {
      slot: slot,
      abilityId: ability.id,
      includeOwnEffects: !registered.charging,
    }
    if (!registered.charging) {
      const active = this.prepareAbilityEffects(
        changed,
        cards,
        card,
        ability,
        rng.state(),
        living.length,
        (before, after) => report(state.memberId, state.memberId, before, after)
      )
      changed = active.player
      rng = SeededRng.fromState(active.rngState)
      const effects = active.effects
      costs.push(...effects.flatMap(({ cost }) => cost))
      notices.push(...lifeCostNotices(costs, player.health, changed.health))
      if (allyTarget) {
        const memberId = action.targetId!
        const allyIndex = this.combatMemberIndex(memberId)
        const ally = this.props.members[allyIndex].player
        this.replaceActor(
          allyIndex,
          effects.reduce((current, effect, effectIndex) => {
            const next = applyAbilityEffect(
              current,
              abilityEffectDuration(ability, effect),
              card.id,
              [
                state.turn.id,
                slot,
                ability.id,
                usage?.uses ?? 0,
                effectIndex,
              ].join(':'),
              capacitiesOf(this.config, current.expansions).purse,
              effectIndex,
              this.limboSink
            )
            report(state.memberId, memberId, current.health, next.health)
            return next
          }, ally)
        )
        combat = this.applyCombatAllyEffects(combat, memberId, effects)
      } else if (ability.target === 'self') {
        changed = effects.reduce((current, effect, effectIndex) => {
          const next = applyAbilityEffect(
            current,
            abilityEffectDuration(ability, effect),
            card.id,
            `${state.turn.id}:${slot}:${ability.id}:${usage?.uses ?? 0}:${effectIndex}`,
            capacitiesOf(this.config, changed.expansions).purse,
            effectIndex,
            this.limboSink
          )
          report(state.memberId, state.memberId, current.health, next.health)
          return next
        }, changed)
      } else {
        const resolved = resolvePlayerAbility(
          combat,
          this.combatPlayer(
            changed,
            cards,
            ability.power ?? undefined,
            (ability.channel?.releaseForm ?? ability.form) === 'projectile',
            combat,
            usedAbilityOf(ability, card.tags)
          ),
          { ...ability, effects },
          targets,
          card.id,
          this.config,
          rng
        )
        combat = resolved.state
        usedAbility.hitTargets = resolved.hitTargets
        usedAbility.advantageTargets = resolved.advantageTargets
        changed = {
          ...changed,
          health: resolved.health,
          statuses: changed.statuses.filter(
            ({ duration }) =>
              (!resolved.attacked || duration.kind !== 'untilAttackMade') &&
              (!resolved.missed || duration.kind !== 'untilAttackMissed') &&
              (!resolved.reflected || duration.kind !== 'untilDamageTaken')
          ),
        }
        if (resolved.advantageHit) notices.push({ type: 'elementalAdvantage' })
        if (resolved.damaged && ability.element !== null)
          notices.push({
            type: 'elementAbilityDamage',
            element: ability.element,
          })
      }
      combat = this.applyCombatTurnEffects(
        combat,
        effects,
        usedAbility.hitTargets
      )
    } else {
      notices.push(...lifeCostNotices(costs, player.health, changed.health))
    }
    let reactions = this.resolveCombatReactions(
      changed,
      cards,
      rng.state(),
      combat,
      [...notices, ...enemyDefeatNotices(state, combat)],
      `${state.turn.id}:${slot}:${ability.id}:${usage?.uses ?? 0}`,
      (trigger) => matchesAbilityUse(trigger, card, slot, ability),
      usedAbility
    )
    if (reactions.battle) {
      const defeats = enemyDefeatNotices(combat, reactions.battle)
      if (defeats.length)
        reactions = this.resolveCombatReactions(
          reactions.player,
          cards,
          reactions.rngState,
          reactions.battle,
          defeats
        )
    }
    changed = reactions.player
    combat = reactions.battle ?? combat
    this.eventCatalog = cards
    this.props.rngState = reactions.rngState
    this.settleCombat(
      index,
      this.recordGroupAttacker(
        combat,
        targets.map(({ id }) => id)
      ),
      changed,
      cards
    )
    this.props.savedAt = at
    return right(undefined)
  }

  private revealEnemyInfo(
    state: TCombatState,
    effects: readonly Pick<TEffect, 'activation'>[],
    hitTargets?: readonly string[]
  ) {
    // REQ-316: uma transição por ativação, depois do dano e da vida.
    for (const activation of effects.flatMap((effect) => effect.activation)) {
      if (activation.kind !== 'revealEnemyInfo' || hitTargets?.length === 0)
        continue
      const targetIds = state.enemies
        .filter(
          ({ id, health }) =>
            health > 0 &&
            (activation.target === 'allEnemies' || hitTargets?.includes(id))
        )
        .map(({ id }) => id)
      if (!targetIds.length) continue
      const { info } = activation
      this.recordCombatUpdates({
        type: 'combatEnemyInfoRevealed',
        combatId: state.id,
        actorId: state.memberId,
        targetIds,
        info,
      })
      state = {
        ...state,
        enemies: state.enemies.map((enemy) =>
          targetIds.includes(enemy.id)
            ? {
                ...enemy,
                revealedInfo: ENEMY_INFO.filter(
                  (key) =>
                    enemy.revealedInfo.includes(key) || info.includes(key)
                ),
              }
            : enemy
        ),
      }
    }
    return state
  }

  private applyCombatTurnEffects(
    battle: TCombatState,
    effects: readonly Pick<TEffect, 'activation'>[],
    hitTargets?: readonly string[]
  ) {
    const state = this.revealEnemyInfo(battle, effects, hitTargets)
    const extraAttacks = extraAttacksOf(
      effects.flatMap(({ activation }) => activation)
    )
    return extraAttacks > 0
      ? {
          ...state,
          turn: {
            ...state.turn,
            attacksRemaining: state.turn.attacksRemaining + extraAttacks,
          },
        }
      : state
  }

  private activateCombatEffect(
    action: Extract<TCombatAction, { type: 'activateCombatEffect' }>,
    state: TCombatState,
    index: number,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<TCombatRefusal, void> {
    const option = this.combatEffectOptions(state, player, cards, false).find(
      ({ effectId }) => effectId === action.effectId
    )
    if (!option) return left('notActivatable')
    const targets = state.enemies.filter(
      ({ id, health }) =>
        health > 0 && (option.allEnemies || id === action.targetId)
    )
    const struck = targets.length ? targets.map(({ id }) => id) : undefined
    if (
      option.targetIds.length
        ? action.targetId === undefined ||
          !option.targetIds.includes(action.targetId)
        : action.targetId !== undefined
    )
      return left('combatTargetUnavailable')
    const { origin, effect } = option
    if (origin.type === 'specialization') {
      if (effect.activation.some((a) => a.kind === 'combatPact')) {
        const status = abilityEffectStatus(
          {
            ...effect,
            activation: [
              ...effect.activation,
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'attack', amount: 6 }],
              },
            ],
          },
          {
            classId: origin.classId,
            specializationId: origin.specializationId,
          },
          option.effectId,
          origin.effectIndex
        )!
        this.recordCombatUpdates({
          type: 'combatEffectActivated',
          combatId: state.id,
          actorId: state.memberId,
          effectId: option.effectId,
          text: effect.text,
          cardId: null,
          targetIds: [state.memberId],
        })
        this.eventCatalog = cards
        this.settleCombat(
          index,
          registerEffectUse(
            state,
            specializationKey(origin, origin.effectIndex)
          ),
          { ...player, statuses: [...player.statuses, status] },
          cards
        )
        return right(undefined)
      }
      if (targets.length) {
        const key = specializationKey(origin, origin.effectIndex)
        const enemies = state.enemies.map((enemy) =>
          enemy.id === action.targetId
            ? applyEnemyEffect(
                state,
                enemy,
                effect,
                option.effectId,
                origin.effectIndex,
                this.config,
                {
                  classId: origin.classId,
                  specializationId: origin.specializationId,
                }
              )
            : enemy
        )
        this.recordCombatUpdates({
          type: 'combatEffectActivated',
          combatId: state.id,
          actorId: state.memberId,
          effectId: option.effectId,
          text: effect.text,
          cardId: null,
          targetIds: targets.map((e) => e.id),
        })
        this.eventCatalog = cards
        this.settleCombat(
          index,
          registerEffectUse({ ...state, enemies }, key),
          player,
          cards
        )
        return right(undefined)
      }
      this.openEffectChoice(
        {
          memberId: state.memberId,
          origin,
          text: effect.text,
          options: ELEMENTS.map((element) => ({
            optionId: element,
            type: 'element',
            element,
          })),
          min: 1,
          max: 1,
          ordered: false,
          canDecline: true,
        },
        at
      )
      return right(undefined)
    }
    const paid = payAbility(
      player,
      origin.cardId,
      effect.cost,
      cards,
      this.rngState,
      action.payment,
      { enemyCount: state.enemies.filter(({ health }) => health > 0).length }
    )
    if (paid.isLeft())
      return left(
        paid.value.reason === 'paymentRestricted'
          ? paid.value
          : paid.value.reason
      )
    this.recordCombatUpdates({
      type: 'combatEffectActivated',
      combatId: state.id,
      actorId: state.memberId,
      effectId: option.effectId,
      text: effect.text,
      cardId: origin.cardId,
      targetIds: struck ?? [action.targetId ?? state.memberId],
    })
    const report = this.healthReport(state.id)
    const rng = SeededRng.fromState(paid.value.rngState)
    const changed = paid.value.player
    report(state.memberId, state.memberId, player.health, changed.health)
    // Consumível dado a um aliado (REQ-389): quem usa só paga.
    const allyIndex =
      !struck &&
      action.targetId !== undefined &&
      action.targetId !== state.memberId &&
      servesAllies(
        cards.get(origin.cardId),
        passiveActivationsOf(player, cards)
      )
        ? this.combatMemberIndex(action.targetId)
        : -1
    if (allyIndex >= 0) {
      const ally = this.props.members[allyIndex].player
      const next = applyAbilityEffect(
        ally,
        effect,
        origin.cardId,
        option.effectId,
        capacitiesOf(this.config, ally.expansions).purse,
        origin.effectIndex,
        this.limboSink
      )
      this.replaceActor(allyIndex, next)
      report(state.memberId, action.targetId!, ally.health, next.health)
    }
    const resolved = struck
      ? resolvePlayerAbility(
          state,
          this.combatPlayer(changed, cards, undefined, false, state),
          {
            id: option.effectId,
            form: 'targeted',
            channel: null,
            element: null,
            power: null,
            effects: [effect],
            duration: null,
          },
          targets,
          origin.cardId,
          this.config,
          rng
        )
      : {
          state,
          health: changed.health,
          player:
            allyIndex >= 0
              ? changed
              : applyAbilityEffect(
                  changed,
                  effect,
                  origin.cardId,
                  option.effectId,
                  capacitiesOf(this.config, changed.expansions).purse,
                  origin.effectIndex,
                  this.limboSink
                ),
        }
    if ('player' in resolved)
      report(
        state.memberId,
        state.memberId,
        changed.health,
        resolved.player.health
      )
    const battle =
      action.targetId && !struck
        ? this.applyCombatAllyEffects(resolved.state, action.targetId, [effect])
        : resolved.state
    const combat = this.applyCombatTurnEffects(battle, [effect], struck)
    const reactions = this.resolveCombatReactions(
      'player' in resolved
        ? resolved.player
        : { ...changed, health: resolved.health },
      cards,
      rng.state(),
      combat,
      [
        ...lifeCostNotices(effect.cost, player.health, changed.health),
        ...enemyDefeatNotices(state, resolved.state),
      ]
    )
    const finalCombat = this.recordGroupAttacker(
      reactions.battle ?? combat,
      struck ?? []
    )
    this.props.rngState = reactions.rngState
    this.settleCombat(index, finalCombat, reactions.player, cards)
    this.props.savedAt = at
    this.eventCatalog = cards
    return right(undefined)
  }

  useAdventureAbility(
    operation: Extract<TPrepareOperation, { operation: 'useAbility' }>,
    zone: TZoneCard | null,
    dimension: TDimensionCard | null,
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<
    | TCombatRefusal
    | 'eventPaymentStarted'
    | 'choicePending'
    | 'sessionNotActive',
    void
  > {
    if (this.status !== 'inSession') return left('sessionNotActive')
    const blocked = this.eventActionBlock({ type: 'prepare', ...operation })
    if (
      blocked === 'combatInProgress' ||
      blocked === 'eventPaymentStarted' ||
      blocked === 'choicePending'
    )
      return left(blocked)
    const index = this.actorIndex()
    const player = this.props.members[index].player
    if (player.health === 0) return left('playerDown')
    const slot = abilitySlotOf(operation)
    if (slot === 'mount' && !player.mount) return left('noMount')
    const source = equippedAbility(
      player,
      cards,
      slot,
      operation.abilityId,
      false
    )
    if (!source || source.ability.form === 'passive')
      return left('combatAbilityUnavailable')
    const { card } = source
    const modified = abilityWithModifiers(
      source.ability,
      player,
      cards,
      card.tags
    )
    const units = operation.amplify?.units ?? 0
    const ability = amplifiedAbility(modified, units)
    const key = adventureAbilityKey(slot, card.id, ability.id)
    const previous = player.abilityUsage?.[key]
    if (
      (previous?.cooldown ?? 0) > 0 ||
      (previous?.uses ?? 0) >= ability.usesPerTurn
    )
      return left('combatAbilityUnavailable')
    const paid = payAbilityAmplified(
      player,
      card.id,
      ability.cost,
      source.ability.amplify,
      {
        units,
        payment: operation.payment,
        amplifyPayment: operation.amplify?.payment,
      },
      cards,
      this.rngState,
      0
    )
    if (paid.isLeft())
      return left(
        paid.value.reason === 'paymentRestricted'
          ? paid.value
          : paid.value.reason
      )
    let changed = {
      ...paid.value.player,
      statuses: statusesAfterAbility(
        paid.value.player.statuses,
        ability.element
      ) as readonly TPlayerStatus[],
    }
    let rngState = paid.value.rngState ?? this.rngState
    const usage = (previous?.uses ?? 0) + 1
    const statusId = JSON.stringify([
      this.turn.round,
      this.turn.memberId.toString(),
      key,
      usage,
    ])
    const active = this.prepareAbilityEffects(
      changed,
      cards,
      card,
      ability,
      rngState
    )
    changed = active.player
    rngState = active.rngState
    active.effects.forEach((effect, effectIndex) => {
      changed = applyAbilityEffect(
        changed,
        abilityEffectDuration(ability, effect),
        card.id,
        `${statusId}:ability:${effectIndex}`,
        capacitiesOf(this.config, changed.expansions).purse,
        effectIndex,
        this.limboSink
      )
    })
    const triggered = this.resolveAbilityTriggers(
      changed,
      cards,
      rngState,
      (trigger) => matchesAbilityUse(trigger, card, slot, ability),
      statusId,
      zone,
      dimension,
      undefined,
      {
        slot: slot,
        abilityId: ability.id,
        includeOwnEffects: true,
      }
    )
    changed = triggered.player
    rngState = triggered.rngState
    this.replaceActor(index, {
      ...changed,
      abilityUsage: {
        ...player.abilityUsage,
        [key]: {
          uses: usage,
          cooldown: ability.cooldown + (ability.cooldown > 0 ? 1 : 0),
        },
      },
    })
    this.props.rngState = rngState
    this.eventCatalog = cards
    this.props.savedAt = at
    return right(undefined)
  }

  private prepareAbilityEffects(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    card: Readonly<{ id: string }>,
    ability: TExecutableAbility,
    initialRng: RngState,
    enemyCount = 0,
    onPaid?: (before: number, after: number) => void
  ) {
    let changed = player
    let rngState = initialRng
    const effects = ability.effects.flatMap((effect) => {
      if (effect.trigger !== null) return []
      const paid = payAbility(
        changed,
        card.id,
        effect.cost,
        cards,
        rngState,
        undefined,
        { enemyCount }
      )
      if (paid.isLeft()) return []
      onPaid?.(changed.health, paid.value.player.health)
      changed = paid.value.player
      rngState = paid.value.rngState
      return [effect]
    })
    return { effects, player: changed, rngState }
  }

  private resolveAbilityTriggers(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    initialRng: RngState,
    matches: (trigger: TTrigger | null) => boolean,
    statusId: string,
    foundZone?: TZoneCard | null,
    foundDimension?: TDimensionCard | null,
    battle?: TCombatState,
    usedAbility?: UsedTriggerAbility,
    entry?: Extract<TriggerContinuation, { type: 'combatEntry' }>
  ) {
    let changed = player
    let rngState = initialRng
    const pending: PendingTriggeredEffect[] = []
    const sources = this.abilityTriggerSources(
      player,
      cards,
      battle,
      foundZone,
      foundDimension,
      usedAbility,
      entry !== undefined
    )
    for (const origin of sources) {
      origin.effects.forEach((effect, effectIndex) => {
        if (!matches(effect.trigger)) return
        const effectId = `${statusId}:trigger:${origin.key}:${effectIndex}`
        if (origin.origin) {
          pending.push({ sourceKey: origin.key, effectIndex, effectId })
          return
        }
        const paid = payAbility(
          changed,
          origin.id,
          effect.cost,
          cards,
          rngState,
          undefined,
          {
            enemyCount: battle?.enemies.filter(({ health }) => health > 0)
              .length,
          }
        )
        if (paid.isLeft()) return
        rngState = paid.value.rngState
        const applied = this.applyTriggeredEffect(
          paid.value.player,
          effect,
          origin.id,
          effectId,
          effectIndex
        )
        if (battle) {
          const report = this.healthReport(battle.id)
          const { memberId } = battle
          // D-238: zona e dimensão agem sozinhas; ninguém usou o efeito.
          report(null, memberId, changed.health, paid.value.player.health)
          report(null, memberId, paid.value.player.health, applied.health)
          battle = this.revealEnemyInfo(battle, [effect])
        }
        changed = applied
      })
    }
    if (usedAbility?.includeOwnEffects) {
      const { slot, abilityId } = usedAbility
      const source = equippedAbility(
        player,
        cards,
        slot,
        abilityId,
        battle !== undefined
      )
      source?.ability.effects.forEach((effect, effectIndex) => {
        if (!matches(effect.trigger)) return
        const targetIds =
          source.ability.target === 'self'
            ? undefined
            : effect.trigger?.kind === 'onElementalAdvantageHit'
              ? usedAbility.advantageTargets
              : usedAbility.hitTargets
        if (source.ability.target !== 'self' && !targetIds?.length) return
        const sourceKey = `${slot}:${source.card.id}:${abilityId}`
        pending.push({
          sourceKey,
          effectIndex,
          effectId: `${statusId}:trigger:${sourceKey}:${effectIndex}`,
          usedAbility: { slot, abilityId },
          targetIds,
        })
      })
    }
    if (pending.length) {
      return this.advanceTriggeredEffects(
        pending,
        changed,
        cards,
        rngState,
        battle,
        entry
      )
    }
    return { player: changed, rngState, battle }
  }

  private applyTriggeredEffect(
    player: TPlayerState,
    effect: TEffect | TZoneEffect,
    source: TStatusSource,
    effectId: string,
    effectIndex: number
  ) {
    const applied = applyAbilityEffect(
      player,
      {
        ...effect,
        mark:
          'mark' in effect
            ? effect.mark
            : effect.polarity === 'positive'
              ? 'buff'
              : 'debuff',
      },
      source,
      effectId,
      capacitiesOf(this.config, player.expansions).purse,
      effectIndex,
      this.limboSink
    )
    return effect.limit
      ? {
          ...applied,
          statuses: growRepeatedStatus(applied.statuses, effectId),
        }
      : applied
  }

  private eligibleTriggeredEffects(
    group: PendingTriggeredEffect[],
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    battle?: TCombatState,
    enteringCombat = false
  ): EligibleTriggeredEffect[] {
    const sources = this.abilityTriggerSources(
      player,
      cards,
      battle,
      undefined,
      undefined,
      undefined,
      enteringCombat
    )
    return group.flatMap<EligibleTriggeredEffect>((entry) => {
      if (entry.usedAbility) {
        const { slot, abilityId } = entry.usedAbility
        const source = equippedAbility(
          player,
          cards,
          slot,
          abilityId,
          battle !== undefined
        )
        const effect = source?.ability.effects[entry.effectIndex]
        if (
          !source ||
          !effect ||
          entry.sourceKey !== `${slot}:${source.card.id}:${abilityId}`
        )
          return []
        const origin: TriggerSourceOrigin =
          slot === 'mount'
            ? { type: 'mountAbility', cardId: source.card.id, abilityId }
            : {
                type: 'equipmentAbility',
                cardId: source.card.id,
                equipmentSlot: slot,
                abilityId,
              }
        if (
          entry.targetIds &&
          !battle?.enemies.some(
            ({ id, health }) =>
              health > 0 &&
              (entry.targetIds?.includes(id) ||
                effect.activation.some(
                  (a) =>
                    a.kind === 'revealEnemyInfo' && a.target === 'allEnemies'
                ))
          )
        )
          return []
        return [
          {
            ...entry,
            origin,
            effect: abilityEffectDuration(source.ability, effect),
            ability: source.ability,
          },
        ]
      }
      const source = sources.find(({ key }) => key === entry.sourceKey)
      const effect = source?.effects[entry.effectIndex]
      if (battle && effectLimitReached(battle, limitKey(entry), effect?.limit))
        return []
      return source?.origin && effect
        ? [{ ...entry, origin: source.origin, effect }]
        : []
    })
  }

  private advanceTriggeredEffects(
    effects: PendingTriggeredEffect[],
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    rngState: RngState,
    battle?: TCombatState,
    continuation?: TriggerContinuation
  ) {
    this.props.pendingTriggeredEffects = null
    const eligible = this.eligibleTriggeredEffects(
      effects,
      player,
      cards,
      battle,
      continuation?.type === 'combatEntry'
    )
    const first = eligible[0]
    if (!first) return { player, rngState, battle }
    if (eligible.length === 1 && first.effect.cost.length === 0) {
      return this.applySelectedTriggeredEffect(
        first,
        player,
        cards,
        rngState,
        battle
      )
    }
    const enemyCount = triggeredEffectEnemyCount(battle, continuation)
    const options = eligible.map(
      ({ effectId, effectIndex, origin, effect }): TriggeredEffectOption => {
        const option = {
          effectId,
          origin: { ...origin, effectIndex },
          text: effect.text,
        }
        if (!effect.cost.length)
          return { ...option, mode: 'automatic', paymentCosts: [] }
        const payment = describeAbilityPayment(
          player,
          originCardId(origin) ?? '',
          effect.cost,
          cards,
          rngState,
          enemyCount,
          true
        )!
        return {
          ...option,
          mode: 'optional',
          paymentCosts: payment.paymentCosts,
          canPay: payment.canPay,
        }
      }
    )
    const sequence = (this.props.triggeredEffectSequence ?? 0) + 1
    this.props.triggeredEffectSequence = sequence
    this.props.pendingTriggeredEffects = {
      effects: eligible.map(
        ({ sourceKey, effectId, effectIndex, usedAbility, targetIds }) => ({
          sourceKey,
          effectId,
          effectIndex,
          usedAbility,
          targetIds,
        })
      ),
      continuation,
      choice: {
        choiceId: `${this.id.toString()}:triggered-effect:${sequence}`,
        // Em grupo, decide quem reagiu, mesmo fora da vez de campanha (REQ-353).
        memberId: battle?.group
          ? battle.memberId
          : this.turn.memberId.toString(),
        decisionDeadlineAt: null,
        effects: options,
      },
    }
    return { player, rngState, battle }
  }

  private applySelectedTriggeredEffect(
    selected: EligibleTriggeredEffect,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    rngState: RngState,
    battle?: TCombatState,
    healthBeforeCost = player.health
  ) {
    const { origin, effectId, effectIndex, targetIds } = selected
    const effect = boostedEffect(
      selected.effect,
      null,
      passiveActivationsOf(player, cards)
    )
    if (battle && effect.limit)
      battle = registerEffectUse(battle, limitKey(selected))
    const victims =
      battle && targetIds && 'mark' in effect && selected.ability
        ? battle.enemies.filter(
            ({ id, health }) => health > 0 && targetIds.includes(id)
          )
        : null
    const report = battle && this.healthReport(battle.id)
    if (battle) {
      const { memberId } = battle
      this.recordCombatUpdates({
        type: 'combatEffectActivated',
        combatId: battle.id,
        actorId: memberId,
        effectId,
        text: effect.text,
        cardId: originCardId(origin),
        targetIds: victims?.map(({ id }) => id) ?? [memberId],
      })
      report?.(memberId, memberId, healthBeforeCost, player.health)
    }
    if (battle && victims && 'mark' in effect && selected.ability) {
      const rng = SeededRng.fromState(rngState)
      const resolved = resolvePlayerAbility(
        battle,
        this.combatPlayer(player, cards, undefined, false, battle),
        {
          ...selected.ability,
          power: null,
          effects: [{ ...effect, trigger: null }],
        },
        victims,
        originCardId(origin) ?? '',
        this.config,
        rng
      )
      return {
        player: { ...player, health: resolved.health },
        rngState: rng.state(),
        battle: this.applyCombatTurnEffects(
          resolved.state,
          [effect],
          targetIds
        ),
      }
    }
    const applied = this.applyTriggeredEffect(
      player,
      effect,
      originSource(origin),
      effectId,
      effectIndex
    )
    if (battle)
      report?.(battle.memberId, battle.memberId, player.health, applied.health)
    return {
      player: applied,
      rngState,
      battle: battle && this.applyCombatTurnEffects(battle, [effect]),
    }
  }

  resolveTriggeredEffect(
    action: TResolveTriggeredEffectAction,
    cards: ReadonlyMap<string, TCard>,
    at: Date,
    combatEntry: CombatEntryMode = 'recruit'
  ): Either<TTriggeredEffectRefusal, void> {
    const pending = this.props.pendingTriggeredEffects
    if (!pending || pending.choice.choiceId !== action.choiceId)
      return left('staleTriggeredEffectChoice')
    let battle = this.props.combat ?? undefined
    const index = battle ? this.combatActorIndex(battle) : this.actorIndex()
    if (this.props.members[index].id.toString() !== pending.choice.memberId)
      return left('choicePending')
    if (battle) battle = this.focusCombat(battle, index)
    const { continuation } = pending
    let player = this.props.members[index].player
    let rngState = this.rngState
    const before = battle
    const selected = this.eligibleTriggeredEffects(
      pending.effects,
      player,
      cards,
      battle,
      continuation?.type === 'combatEntry'
    ).find(({ effectId }) => effectId === action.effectId)
    if (
      !selected ||
      (selected.effect.cost.length === 0) !== (action.decision === 'resolve')
    )
      return left('triggeredEffectUnavailable')
    const healthBeforeCost = player.health
    if (action.decision === 'pay') {
      const paid = payAbility(
        player,
        originCardId(selected.origin) ?? '',
        selected.effect.cost,
        cards,
        rngState,
        action.payment,
        { enemyCount: triggeredEffectEnemyCount(battle, continuation) }
      )
      if (paid.isLeft())
        return left(
          paid.value.reason === 'paymentRestricted'
            ? paid.value
            : 'paymentInvalid'
        )
      player = paid.value.player
      rngState = paid.value.rngState
    }
    const healthPaid = player.health
    if (action.decision !== 'decline') {
      const applied = this.applySelectedTriggeredEffect(
        selected,
        player,
        cards,
        rngState,
        battle,
        healthBeforeCost
      )
      player = applied.player
      rngState = applied.rngState
      battle = applied.battle
    }
    let changed = this.advanceTriggeredEffects(
      pending.effects.filter(({ effectId }) => effectId !== action.effectId),
      player,
      cards,
      rngState,
      battle,
      continuation
    )
    const defeats = [
      ...(pending.defeats ?? []),
      ...(before && action.decision === 'pay'
        ? lifeCostNotices(selected.effect.cost, healthBeforeCost, healthPaid)
        : []),
      ...(before && changed.battle
        ? enemyDefeatNotices(before, changed.battle)
        : []),
    ]
    if (defeats.length && changed.battle) {
      const next = this.props.pendingTriggeredEffects
      if (next) {
        next.defeats = defeats
      } else {
        changed = this.resolveCombatReactions(
          changed.player,
          cards,
          changed.rngState,
          changed.battle,
          defeats
        )
      }
    }
    this.props.rngState = changed.rngState
    battle = changed.battle
    if (battle) this.props.combat = this.storeCombatFocus(battle, index)
    this.eventCatalog = cards
    this.replaceActor(index, changed.player)
    if (!this.triggeredEffectChoice) {
      if (continuation?.type === 'combatEntry') {
        this.beginCombatEntry(
          continuation.id,
          continuation.card,
          index,
          changed.player,
          cards,
          changed.rngState,
          combatEntry,
          continuation.finalBoss
        )
      } else if (battle) {
        if (battle.group?.areaReactions) {
          this.settleGroupStep(index, battle, changed.player, cards, false)
          this.advanceGroupEnemies(cards)
        } else if (continuation?.type === 'combatTurn') {
          this.finishCombatTurn(
            battle,
            index,
            changed.player,
            cards,
            undefined,
            true
          )
        } else if (continuation?.type === 'combatEscape') {
          this.resolveCombatEscape(battle, index, changed.player, cards)
        } else {
          this.settleCombat(index, battle, changed.player, cards)
        }
      }
    }
    this.props.savedAt = at
    return right(undefined)
  }

  private abilityTriggerSources(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    battle?: TCombatState,
    foundZone?: TZoneCard | null,
    foundDimension?: TDimensionCard | null,
    usedAbility?: { slot: TAbilitySlot; abilityId: string },
    enteringCombat = false
  ): {
    id: string
    key: string
    effects: (TZoneCard | TEquipmentCard)['effects']
    origin?: TriggerSourceOrigin
    passiveAbility?: boolean
  }[] {
    const zone = foundZone ?? cards.get(player.zoneId)
    const dimension =
      foundDimension ?? cards.get(this.dimension.dimensionCardId)
    return [
      ...(dimension?.type === 'dimension'
        ? [{ id: dimension.id, key: dimension.id, effects: dimension.effects }]
        : []),
      ...(zone?.type === 'zone'
        ? [{ id: zone.id, key: zone.id, effects: zone.effects }]
        : []),
      ...player.inventory.flatMap(({ cardId }) => {
        const card = cards.get(cardId)
        return card?.type === 'item'
          ? [
              {
                id: cardId,
                key: `inventory:${cardId}`,
                effects: card.effects,
                origin: { type: 'inventory' as const, cardId },
              },
            ]
          : []
      }),
      ...EQUIPMENT_SLOTS.flatMap((slot) => {
        const equipped = this.equippedCard(player, slot, cards)
        if (
          !equipped ||
          player.brokenEquipment?.includes(slot) ||
          player.peak < (equipped.peakRequirement ?? 0)
        )
          return []
        const abilities = equipped.abilities.flatMap((entry) => {
          if (entry.id === undefined || entry.target !== 'self') return []
          const source = equippedAbility(
            player,
            cards,
            slot,
            entry.id,
            battle !== undefined || enteringCombat
          )
          if (!source) return []
          const ability = source.ability
          const active =
            ability.form === 'continuous' &&
            battle !== undefined &&
            (slot !== usedAbility?.slot ||
              ability.id !== usedAbility.abilityId) &&
            (combatAbilityUsage(battle, battle.memberId, slot, ability.id)
              ?.activeUntilCycle ?? 0) > battle.cycle
          if (ability.form !== 'passive' && !active) return []
          return [
            {
              id: equipped.id,
              passiveAbility: ability.form === 'passive',
              key: `${slot}:${equipped.id}:${ability.id}`,
              effects: ability.effects,
              origin: {
                type: 'equipmentAbility' as const,
                cardId: equipped.id,
                equipmentSlot: slot,
                abilityId: ability.id,
              },
            },
          ]
        })
        return [
          {
            id: equipped.id,
            key: slot,
            effects: equipped.effects,
            origin: {
              type: 'equipment' as const,
              cardId: equipped.id,
              equipmentSlot: slot,
            },
          },
          ...abilities,
        ]
      }),
      ...this.mountTriggerSources(
        player,
        cards,
        battle,
        usedAbility,
        enteringCombat
      ),
      ...activeSpecializations(player.specializations).map(
        ({ source, effects }) => ({
          id: source.specializationId,
          key: `specialization:${source.classId}:${source.specializationId}`,
          effects,
          origin: { type: 'specialization' as const, ...source },
        })
      ),
    ]
  }

  /** A montaria vale como equipamento em uso, sem requisito de Pico (REQ-157). */
  private mountTriggerSources(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    battle: TCombatState | undefined,
    usedAbility: { slot: TAbilitySlot; abilityId: string } | undefined,
    enteringCombat: boolean
  ) {
    const mount = mountCardOf(player, cards)
    if (!mount) return []
    const abilities = mount.abilities.flatMap((entry) => {
      if (entry.id === undefined || entry.target !== 'self') return []
      const source = equippedAbility(
        player,
        cards,
        'mount',
        entry.id,
        battle !== undefined || enteringCombat
      )
      if (!source) return []
      const ability = source.ability
      const active =
        ability.form === 'continuous' &&
        battle !== undefined &&
        (usedAbility?.slot !== 'mount' ||
          ability.id !== usedAbility.abilityId) &&
        (combatAbilityUsage(battle, battle.memberId, 'mount', ability.id)
          ?.activeUntilCycle ?? 0) > battle.cycle
      if (ability.form !== 'passive' && !active) return []
      return [
        {
          id: mount.id,
          passiveAbility: ability.form === 'passive',
          key: `mount:${mount.id}:${ability.id}`,
          effects: ability.effects,
          origin: {
            type: 'mountAbility' as const,
            cardId: mount.id,
            abilityId: ability.id,
          },
        },
      ]
    })
    return [
      {
        id: mount.id,
        key: 'mount',
        effects: mount.effects,
        origin: { type: 'mount' as const, cardId: mount.id },
      },
      ...abilities,
    ]
  }

  private resolveCombatReactions(
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    rngState: RngState,
    state: TCombatState,
    notices: readonly CombatNotice[],
    statusId = `${state.turn.id}:reaction:${player.statuses.length}`,
    matchesUse?: (trigger: TTrigger | null) => boolean,
    usedAbility?: UsedTriggerAbility
  ) {
    if (player.health === 0 || (!notices.length && !matchesUse))
      return { player, rngState, battle: state }
    const defeats = notices.flatMap((notice) =>
      notice.type === 'enemyDefeated' ? [notice.id] : []
    )
    const defeated = state.enemies.filter(({ health }) => health === 0)
    const countDefeated = (distinct: boolean, previous: boolean) => {
      const enemies = previous
        ? defeated.filter(({ id }) => !defeats.includes(id))
        : defeated
      return distinct
        ? // REQ-298: blocos com os mesmos dados impressos são o mesmo inimigo.
          new Set(
            enemies.map(({ blockIndex }) =>
              JSON.stringify(state.card.enemies[blockIndex])
            )
          ).size
        : enemies.length
    }
    return this.resolveAbilityTriggers(
      player,
      cards,
      rngState,
      (trigger) => {
        if (matchesUse?.(trigger)) return true
        switch (trigger?.kind) {
          case 'onAttackedByEnemyBehavior':
            return notices.some(
              (notice) =>
                notice.type === 'enemyAttack' &&
                notice.behavior === trigger.behavior
            )
          case 'onElementDamageTaken':
            return notices.some(
              (notice) =>
                notice.type === 'elementDamage' &&
                (trigger.element === null || notice.element === trigger.element)
            )
          case 'onElementalAdvantageHit':
            return notices.some(
              (notice) => notice.type === 'elementalAdvantage'
            )
          case 'onElementAbilityDamage':
            return notices.some(
              (notice) =>
                notice.type === 'elementAbilityDamage' &&
                notice.element === trigger.element
            )
          case 'onBasicAttack':
            return notices.some(
              (notice) =>
                notice.type === 'basicAttack' &&
                (!trigger.firstOfTurn || notice.firstOfTurn) &&
                (!trigger.tags.length ||
                  wearsMatching(
                    this.combatEquipment(player, cards).filter((card) =>
                      equipmentWorks(card, player.peak)
                    ),
                    ['weapon'],
                    trigger.tags
                  ))
            )
          case 'onCombatCycleEnd':
            return notices.some(({ type }) => type === 'combatCycleEnded')
          case 'onLifeCostPaid':
            return notices.some(({ type }) => type === 'lifeCostPaid')
          case 'onEnemyDefeated':
            return trigger.count === 1
              ? defeats.length > 0
              : countDefeated(trigger.distinct, true) < trigger.count &&
                  countDefeated(trigger.distinct, false) >= trigger.count
          case 'onEnemyCategoryDefeated':
            return defeated.some(
              ({ id, blockIndex }) =>
                defeats.includes(id) &&
                state.card.enemies[blockIndex].enemyCategory ===
                  trigger.category
            )
          default:
            return false
        }
      },
      statusId,
      undefined,
      undefined,
      state,
      usedAbility
    )
  }

  takeEventAction(
    action: TRandomEventAction,
    zone: TZoneCard | null,
    dimension: TDimensionCard | null,
    cards: ReadonlyMap<string, TCard>,
    at: Date,
    ids: IdGenerator | undefined,
    combatEnabled = true,
    combatEntry: CombatEntryMode = 'recruit'
  ): Either<TEventRefusal, void> {
    const index = this.actorIndex()
    const actor = this.props.members[index]
    const player = actor.player
    const encounter = this.eventEncounter
    const rng = SeededRng.fromState(this.props.rngState)
    const complete = (): Either<TEventRefusal, void> => {
      this.eventCatalog = cards
      this.props.rngState = rng.state()
      this.props.savedAt = at
      return right(undefined)
    }

    if (action.type === 'startEvent') {
      if (encounter) return left('choicePending')
      if (this.turn.actionPoints < 1) return left('noActionPoints')
      if (!zone?.zoneActions.includes('startEvent'))
        return left('zoneActionUnavailable')
      if (!this.canStartEvent(zone, dimension, cards, combatEnabled))
        return left('eventDeckEmpty')
      const restricted = restrictedDebit(player, cards, 'actionPoints')
      if (restricted) return left(restricted)
      const deck = this.eventDecks.find(
        (entry) => entry.zoneType === zone.zoneType
      )
      const additions = this.combatDeckAdditions(
        zone.zoneType,
        dimension,
        cards,
        combatEnabled
      )
      if (deck && additions.length) {
        // O v8 podia guardar cartas ainda inelegíveis no fim da pilha.
        const reservedIds = new Set(additions)
        this.updateEventDeck({
          ...deck,
          cards: [
            ...deck.cards.filter((id) => !reservedIds.has(id)),
            ...additions,
          ],
        })
      }
      if (!deck) {
        const configured = dimension?.eventDecks?.find(
          (entry) => entry.zoneType === zone.zoneType
        )
        const initial = (
          configured?.cards.flatMap(({ cardId, copies }) =>
            Array.from({ length: copies }, () => cardId)
          ) ?? []
        ).filter((id) => !this.isDefeatedEventBoss(id))
        const eligible = (id: string) =>
          combatEnabled && !this.props.upgradedCombatDecks
            ? isPlayableEvent(cards.get(id))
            : isExecutableEvent(cards.get(id))
        this.updateEventDeck({
          zoneType: zone.zoneType,
          discard: [],
          cards: [
            ...shuffle(
              initial.filter(eligible),
              SeededRng.fromState(this.props.rngState)
            ),
            ...initial.filter((id) => !eligible(id) && !additions.includes(id)),
            ...additions,
          ],
        })
      }
      const upgraded = this.props.upgradedCombatDecks
      if (
        combatEnabled &&
        dimension &&
        upgraded &&
        !upgraded.includes(zone.zoneType)
      )
        this.props.upgradedCombatDecks = [...upgraded, zone.zoneType]
      this.openEventAnticipation(
        index,
        ids?.next().toValue() ??
          `event-${actor.id.toValue()}-${at.toISOString()}-${this.turn.round}-${this.turn.actionPoints}`,
        zone.zoneType
      )
      const spy = this.turnChoiceSource('inspectEvent')
      if (spy) {
        const card = this.drawEventCard(
          zone.zoneType,
          cards,
          rng,
          combatEnabled
        )
        if (card) {
          const current = this.eventDecks.find(
            (entry) => entry.zoneType === zone.zoneType
          )!
          this.updateEventDeck({
            ...current,
            cards: [card.id, ...current.cards],
          })
          this.openEffectChoice(
            {
              ...spy,
              options: [
                { type: 'eventCard', optionId: 'bottom', cardId: card.id },
              ],
              min: 1,
              max: 1,
              ordered: false,
              canDecline: true,
            },
            at
          )
          this.registerTurnUse(
            specializationKey(spy.origin, spy.origin.effectIndex)
          )
        }
      }
      this.spendActionPoint()
      return complete()
    }
    if (!encounter || encounter.id !== action.encounterId)
      return left('staleEncounter')
    if (action.type === 'revealEvent') {
      if (encounter.phase !== 'anticipation') return left('wrongEventPhase')
      const reservedCardId =
        this.questAttempt?.encounterId === encounter.id
          ? this.questAttempt.reservedCardId
          : undefined
      const card = reservedCardId
        ? cards.get(reservedCardId)
        : this.drawEventCard(encounter.zoneType, cards, rng, combatEnabled)
      if (
        !isExecutableEvent(card) &&
        !(!reservedCardId && combatEnabled && isExecutableCombatEvent(card))
      )
        return left('eventDeckEmpty')
      this.props.members[index] = this.updateStatuses(
        actor,
        (status) =>
          status.duration.kind === 'untilEventPhaseEnd' &&
          status.duration.phase === 'anticipation'
            ? null
            : status,
        at
      )
      if (isExecutableEvent(card)) {
        this.props.eventEncounter = { ...encounter, phase: 'encounter', card }
        this.automaticTurnEvents?.push({
          type: 'randomEventRevealed',
          payload: {
            encounterId: encounter.id,
            cardId: card.id,
            cardTitle: card.title,
          },
        })
      } else {
        complete()
        this.engageCombat(
          index,
          encounter.id,
          encounter.zoneType,
          card,
          zone,
          dimension,
          cards,
          rng.state(),
          combatEntry
        )
        return right(undefined)
      }
      return complete()
    }
    if (encounter.phase !== 'encounter' || !encounter.card)
      return left('wrongEventPhase')
    const card = encounter.card
    const finish = (
      changed: TPlayerState,
      result: TEventResult['cause'],
      escape: TEscapeReceipt | null = null,
      paid = encounter.payments
    ) => {
      const completed = complete()
      this.finishEvent(
        index,
        encounter,
        card,
        changed,
        result,
        escape,
        paid,
        ids,
        cards
      )
      return completed
    }
    const tryResolve = (
      changed: TPlayerState,
      paid: TEventEncounter['payments']
    ) => {
      const checks = failedMinimums(
        card,
        changed,
        cards,
        this.config.refineBonusPercent
      )
      return checks.length
        ? left<TEventRefusal, void>({ reason: 'eventMinimumNotMet', checks })
        : finish(changed, 'requirementsMet', null, paid)
    }
    switch (action.type) {
      case 'giveUpEvent':
        return finish(player, 'gaveUp')
      case 'resolveEvent':
        return requirementProgress(encounter, player, cards).some(
          ({ status }) => status === 'unpaid' || status === 'partial'
        )
          ? left('requirementsNotPaid')
          : tryResolve(player, encounter.payments)
      case 'payEventRequirement': {
        const payment = eventPayment(
          encounter,
          action.requirementId,
          action.payment,
          player,
          cards,
          rng,
          (changed, receipt) => {
            const updated = {
              ...encounter,
              payments: [...encounter.payments, receipt],
            }
            const hasPending = requirementProgress(
              updated,
              changed,
              cards
            ).some(({ status }) => status === 'unpaid' || status === 'partial')
            if (hasPending) return null
            const checks = failedMinimums(
              card,
              changed,
              cards,
              this.config.refineBonusPercent
            )
            return checks.length
              ? { reason: 'eventMinimumNotMet', checks }
              : null
          }
        )
        if (payment.isLeft()) return left(payment.value)
        const { player: changed, receipt } = payment.value
        const payments = [...encounter.payments, receipt]
        const updated = { ...encounter, payments }
        const isLast = !requirementProgress(updated, changed, cards).some(
          ({ status }) => status === 'unpaid' || status === 'partial'
        )
        const fell = changed.health === 0
        const afterPayment = fell ? { ...changed, down: true } : changed
        if (isLast) {
          const resolved = tryResolve(afterPayment, payments)
          if (resolved.isLeft()) return resolved
        } else if (fell) {
          finish(afterPayment, 'gaveUp', null, payments)
        } else {
          this.replaceActor(index, changed)
          this.props.eventEncounter = updated
        }
        for (const { cardId, copies } of receipt.resources ?? []) {
          this.addDomainEvent({
            type: 'SentToLimbo',
            cardId,
            quantity: copies,
            from: 'inventory',
            memberId: actor.id,
            occurredAt: at,
            aggregateId: this.id,
          })
        }
        for (const { cardId } of receipt.equipment ?? []) {
          this.addDomainEvent({
            type: 'SentToLimbo',
            cardId,
            quantity: 1,
            from: 'equipment',
            memberId: actor.id,
            occurredAt: at,
            aggregateId: this.id,
          })
        }
        return isLast || fell ? right(undefined) : complete()
      }
      case 'escapeEvent': {
        const escape = this.eventEscape(encounter, player, cards)
        if (escape.unavailableReason === 'paymentRestricted')
          return left({
            reason: 'paymentRestricted',
            costKinds: ['spendVigor'],
            attributes: [],
          })
        if (escape.unavailableReason) return left(escape.unavailableReason)
        const { naturalRoll, total, succeeded } = this.rollEscape(
          player,
          escape,
          rng
        )
        const actionPointsLost =
          !succeeded && this.turn.actionPoints > 0 ? 1 : 0
        const nextTurnActionPointDebtAdded =
          !succeeded && actionPointsLost === 0 ? 1 : 0
        if (actionPointsLost) this.spendActionPoint()
        return finish(
          {
            ...player,
            vigor: player.vigor - escape.vigorCost,
            nextTurnActionPointDebt:
              (player.nextTurnActionPointDebt ?? 0) +
              nextTurnActionPointDebtAdded,
          },
          succeeded ? 'escapeSucceeded' : 'escapeFailed',
          {
            threshold: escape.threshold,
            naturalRoll,
            total,
            succeeded,
            vigorSpent: escape.vigorCost,
            actionPointsLost,
            nextTurnActionPointDebtAdded,
          }
        )
      }
    }
  }

  private openEventAnticipation(
    index: number,
    id: string,
    zoneType: TEventDeck['zoneType']
  ) {
    const { id: memberId, player } = this.props.members[index]
    const copies = handCopiesOf(player)
    this.replaceActor(index, {
      ...player,
      handCopies: copies,
      handCopySequence: player.handCopySequence ?? copies.length,
    })
    this.automaticTurnEvents?.push({
      type: 'randomEventStarted',
      payload: { encounterId: id, zoneId: player.zoneId },
    })
    this.props.eventEncounter = {
      id,
      memberId: memberId.toValue(),
      zoneType,
      phase: 'anticipation',
      card: null,
      payments: [],
      decisionDeadlineAt: null,
    }
  }

  canTransmute(cards: ReadonlyMap<string, TCard>) {
    if (!this.turnChoiceSource('transmuteMaterials')) return false
    const counts = new Map<string, number>()
    for (const slot of this.props.members[this.actorIndex()].player.inventory) {
      const item = cards.get(slot.cardId)
      if (item?.type !== 'item' || item.itemCategory !== 'material') continue
      const n = (counts.get(item.rarity) ?? 0) + slot.quantity
      if (n >= 2) return true
      counts.set(item.rarity, n)
    }
    return false
  }
  private exchange(inputs: readonly string[], card: TCard | undefined) {
    if (
      card?.type !== 'item' ||
      card.itemCategory !== 'material' ||
      inputs.length !== 2
    )
      return null
    const inventory = this.props.members[this.actorIndex()].player.inventory
    const first = removeFromInventory(inventory, inputs[0], 1)
    const second = first && removeFromInventory(first, inputs[1], 1)
    return (
      second && addToInventory(second, card, 1, this.config.inventoryCapacity)
    )
  }
  transmute(inputs: string[], cards: readonly TCard[], at: Date) {
    const source = this.turnChoiceSource('transmuteMaterials')
    if (!source) return false
    const options = cards.flatMap((card) =>
      card.type === 'item' &&
      card.itemCategory === 'material' &&
      inputs.every((id) =>
        cards.some(
          (c) =>
            c.id === id &&
            c.type === 'item' &&
            c.itemCategory === 'material' &&
            c.rarity === card.rarity
        )
      ) &&
      this.exchange(inputs, card)
        ? [
            {
              type: 'material' as const,
              cardId: card.id,
              optionId: card.id,
              inputs,
            },
          ]
        : []
    )
    if (!options.length) return false
    this.openEffectChoice(
      { ...source, options, min: 1, max: 1, ordered: false, canDecline: true },
      at
    )
    return true
  }
  canInspectDeck() {
    return (
      !!this.turnChoiceSource('orderDeck') &&
      this.props.members[this.actorIndex()].player.deck.length >= 3
    )
  }
  inspectDeck(at: Date) {
    const source = this.turnChoiceSource('orderDeck')
    if (!source || !this.canInspectDeck()) return false
    const options = this.props.members[this.actorIndex()].player.deck
      .slice(0, 3)
      .map((cardId, index) => ({
        type: 'attributeCard' as const,
        cardId,
        optionId: String(index),
      }))
    this.openEffectChoice(
      { ...source, options, min: 3, max: 3, ordered: true, canDecline: false },
      at
    )
    this.registerTurnUse(
      specializationKey(source.origin, source.origin.effectIndex)
    )
    return true
  }
  canRollTwice() {
    return (
      !!this.turnChoiceSource('chooseRoll') && !this.eventEncounter?.outcome
    )
  }
  rollTwice(at: Date) {
    const source = this.turnChoiceSource('chooseRoll')
    if (!source || !this.canRollTwice()) return false
    const rng = SeededRng.fromState(this.props.rngState)
    const options = ['first', 'second'].map((optionId) => ({
      type: 'die' as const,
      roll: rng.nextInt(1, 20),
      optionId,
    }))
    this.props.rngState = rng.state()
    this.openEffectChoice(
      { ...source, options, min: 1, max: 1, ordered: false, canDecline: false },
      at
    )
    this.registerTurnUse(
      specializationKey(source.origin, source.origin.effectIndex)
    )
    return true
  }
  private challengeDice(rng: SeededRng) {
    const actor = this.props.members[this.actorIndex()]
    const key =
      actor.kind === 'aiHelper'
        ? turnEffectKey(
            actor.player.specializations,
            this.props.turn.effectUsage,
            'chooseRoll'
          )
        : null
    let used = false
    return {
      nextInt: (min: number, max: number) => {
        if (used || (!key && !this.turn.chosenRoll))
          return rng.nextInt(min, max)
        used = true
        return (
          this.turn.chosenRoll ??
          Math.max(rng.nextInt(min, max), rng.nextInt(min, max))
        )
      },
      commit: () => {
        if (!used) return
        if (key) this.registerTurnUse(key)
        this.props.turn = { ...this.props.turn, chosenRoll: undefined }
      },
    }
  }
  private turnChoiceSource(
    kind: 'inspectEvent' | 'orderDeck' | 'chooseRoll' | 'transmuteMaterials'
  ) {
    const actor = this.props.members[this.actorIndex()]
    if (actor.kind !== 'human') return
    const specs = actor.player.specializations
    const key = turnEffectKey(specs, this.props.turn.effectUsage, kind)
    if (!key) return
    for (const { source, effects } of activeSpecializations(specs)) {
      const effectIndex = effects.findIndex(
        (_, i) => specializationKey(source, i) === key
      )
      if (effectIndex >= 0)
        return {
          origin: { type: 'specialization' as const, ...source, effectIndex },
          memberId: actor.id.toValue(),
          text: effects[effectIndex].text,
        }
    }
  }

  private drawEventCard(
    zoneType: TEventDeck['zoneType'],
    cards: ReadonlyMap<string, TCard>,
    rng: SeededRng,
    combatEnabled: boolean
  ) {
    const deck = this.eventDecks.find((entry) => entry.zoneType === zoneType)
    if (!deck) return
    const eligible = (id: string) => {
      const card = cards.get(id)
      return (
        isExecutableEvent(card) ||
        (combatEnabled &&
          (!this.props.upgradedCombatDecks ||
            this.props.upgradedCombatDecks.includes(zoneType)) &&
          isExecutableCombatEvent(card))
      )
    }
    const recycle = !deck.cards.some(eligible)
    const ordered = recycle
      ? [...shuffle(deck.discard.filter(eligible), rng), ...deck.cards]
      : deck.cards
    const position = ordered.findIndex(eligible)
    if (position < 0) return
    this.updateEventDeck({
      ...deck,
      cards: ordered.filter((_, i) => i !== position),
      discard: recycle
        ? deck.discard.filter((id) => !eligible(id))
        : deck.discard,
    })
    return cards.get(ordered[position])
  }

  private engageCombat(
    index: number,
    id: string,
    zoneType: TEventDeck['zoneType'] | undefined,
    card: TCombatEventCard,
    zone: TZoneCard | null,
    dimension: TDimensionCard | null,
    cards: ReadonlyMap<string, TCard>,
    rngState: RngState,
    combatEntry: CombatEntryMode,
    finalBoss?: true
  ) {
    const started = this.resolveAbilityTriggers(
      this.props.members[index].player,
      cards,
      rngState,
      (trigger) => {
        if (trigger?.kind === 'onEngageEnemyElement')
          return card.enemies.some(({ element }) => element === trigger.element)
        if (trigger?.kind === 'onEngageEnemyType')
          return card.enemies.some(({ enemyTypes }) =>
            enemyTypes.some((type) => trigger.enemyTypes.includes(type))
          )
        return false
      },
      `${id}:combat-start`,
      zone,
      dimension,
      undefined,
      undefined,
      { type: 'combatEntry', id, card, ...(finalBoss && { finalBoss }) }
    )
    this.eventCatalog = cards
    this.props.eventEncounter = null
    this.props.combatZone = zoneType
    this.props.lastCombatResult = null
    if (this.triggeredEffectChoice) {
      this.props.rngState = started.rngState
      this.replaceActor(index, started.player)
    } else {
      this.beginCombatEntry(
        id,
        card,
        index,
        started.player,
        cards,
        started.rngState,
        combatEntry,
        finalBoss
      )
    }
  }

  private combatCandidates(initiator: PartyMember): PartyMember[] {
    return this.props.turnOrder.flatMap((id) => {
      if (id.equals(initiator.id)) return []
      const member = this.props.members.find((entry) => entry.id.equals(id))
      return member &&
        member.player.zoneId === initiator.player.zoneId &&
        !member.player.down &&
        member.player.health > 0
        ? [member]
        : []
    })
  }

  private beginCombatEntry(
    combatId: string,
    card: TCombatEventCard,
    index: number,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    rngState: RngState,
    mode: CombatEntryMode,
    finalBoss?: true
  ) {
    if (mode === 'solo') {
      this.startCombat(
        combatId,
        card,
        index,
        player,
        cards,
        rngState,
        finalBoss
      )
      return
    }
    this.replaceActor(index, player)
    this.props.rngState = rngState
    const initiator = this.props.members[index]
    const initiatorMemberId = initiator.id.toString()
    const entry = {
      combatId,
      card,
      initiatorMemberId,
      ...(finalBoss && { finalBoss }),
    }
    const candidates = this.combatCandidates(initiator)
    if (!candidates.length) {
      this.finishCombatRecruitment(entry, [], cards)
      return
    }
    if (initiator.kind === 'human') {
      this.props.combatRecruitment = {
        ...entry,
        phase: 'recruiting',
        decision: {
          type: 'roster',
          id: `${combatId}:roster`,
          combatId,
          memberId: initiatorMemberId,
          candidateMemberIds: candidates.map(({ id }) => id.toString()),
        },
        answers: [],
      }
      return
    }
    const answers: CombatInviteAnswer[] = []
    const human = candidates.find(({ kind }) => kind === 'human')
    for (const candidate of candidates) {
      const inviteeMemberId = candidate.id.toString()
      this.openCombatInvite(entry, inviteeMemberId)
      if (candidate.kind === 'aiHelper')
        answers.push(this.resolveAiCombatInvite(entry, candidate))
    }
    if (!human) {
      this.finishCombatRecruitment(entry, answers, cards)
      return
    }
    this.props.combatRecruitment = {
      ...entry,
      phase: 'recruiting',
      decision: {
        type: 'invite',
        id: `${combatId}:invite`,
        combatId,
        memberId: human.id.toString(),
        initiatorMemberId,
        cardTitle: card.title,
      },
      answers,
    }
  }

  private openCombatInvite(
    { combatId, initiatorMemberId }: CombatRecruitmentEntry,
    inviteeMemberId: string
  ) {
    this.recordCombatUpdates({
      type: 'combatInviteOpened',
      combatId,
      initiatorMemberId,
      inviteeMemberId,
    })
  }

  private resolveAiCombatInvite(
    entry: CombatRecruitmentEntry,
    candidate: PartyMember
  ) {
    return this.answerCombatInvite(
      entry,
      candidate.id.toString(),
      candidate.player.health * 2 >= candidate.maxHealth
    )
  }

  private answerCombatInvite(
    { combatId, initiatorMemberId }: CombatRecruitmentEntry,
    inviteeMemberId: string,
    accept: boolean
  ): CombatInviteAnswer {
    this.recordCombatUpdates({
      type: 'combatInviteAnswered',
      combatId,
      initiatorMemberId,
      inviteeMemberId,
      accept,
    })
    return { memberId: inviteeMemberId, accept }
  }

  private validateCombatRecruitment<
    T extends CombatRecruitmentDecision['type'],
  >(
    type: T,
    memberId: string,
    combatId: string,
    decisionId: string
  ): Either<CombatRecruitmentRefusal, CombatRecruitmentPause<T>> {
    const consumed = this.props.lastCombatRecruitmentDecision
    if (consumed?.combatId === combatId && consumed.id === decisionId)
      return left('combatDecisionExpired')
    const recruitment = this.props.combatRecruitment
    if (recruitment?.phase !== 'recruiting') {
      const closed = [
        recruitment?.combatId,
        this.props.combat?.id,
        this.lastCombatResult?.combatId,
      ].includes(combatId)
      return left(
        closed && type === 'roster'
          ? 'combatRecruitmentClosed'
          : 'combatDecisionExpired'
      )
    }
    const { decision } = recruitment
    if (
      decision.combatId !== combatId ||
      decision.id !== decisionId ||
      decision.type !== type
    )
      return left('combatDecisionExpired')
    if (decision.memberId !== memberId) return left('combatDecisionNotOwned')
    return right(recruitment as CombatRecruitmentPause<T>)
  }

  confirmCombatRoster(
    memberId: string,
    combatId: string,
    decisionId: string,
    inviteeMemberIds: readonly string[],
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<CombatRecruitmentRefusal, void> {
    const validated = this.validateCombatRecruitment(
      'roster',
      memberId,
      combatId,
      decisionId
    )
    if (validated.isLeft()) return left(validated.value)
    const recruitment = validated.value
    const decision = recruitment.decision
    const candidates = this.combatCandidates(
      this.props.members[this.actorIndex()]
    )
    const selected = new Set(inviteeMemberIds)
    const invited = candidates.filter(
      ({ id }) =>
        selected.has(id.toString()) &&
        decision.candidateMemberIds.includes(id.toString())
    )
    if (
      selected.size !== inviteeMemberIds.length ||
      invited.length !== selected.size
    )
      return left('combatCandidateIneligible')
    const answers = invited.map((candidate) => {
      this.openCombatInvite(recruitment, candidate.id.toString())
      return this.resolveAiCombatInvite(recruitment, candidate)
    })
    this.props.savedAt = at
    this.finishCombatRecruitment(recruitment, answers, cards)
    return right(undefined)
  }

  respondCombatInvite(
    memberId: string,
    combatId: string,
    decisionId: string,
    accept: boolean,
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<CombatRecruitmentRefusal, void> {
    const validated = this.validateCombatRecruitment(
      'invite',
      memberId,
      combatId,
      decisionId
    )
    if (validated.isLeft()) return left(validated.value)
    const recruitment = validated.value
    const answer = this.answerCombatInvite(recruitment, memberId, accept)
    this.props.savedAt = at
    this.finishCombatRecruitment(
      recruitment,
      [...recruitment.answers, answer],
      cards
    )
    return right(undefined)
  }

  private finishCombatRecruitment(
    entry: CombatRecruitmentEntry,
    answers: readonly CombatInviteAnswer[],
    cards: ReadonlyMap<string, TCard>
  ) {
    const { combatId, card, initiatorMemberId, finalBoss } = entry
    const decision = this.props.combatRecruitment?.decision
    if (decision)
      this.props.lastCombatRecruitmentDecision = { id: decision.id, combatId }
    const accepted = new Map(
      answers.map(({ memberId, accept }) => [memberId, accept])
    )
    const ordered = this.props.turnOrder.map((id) => id.toString())
    const participantMemberIds = [
      initiatorMemberId,
      ...ordered.filter((id) => accepted.get(id) === true),
    ]
    this.recordCombatUpdates({
      type: 'combatRosterConfirmed',
      combatId,
      initiatorMemberId,
      participantMemberIds,
      declinedMemberIds: ordered.filter((id) => accepted.get(id) === false),
    })
    if (participantMemberIds.length > 1) {
      this.props.combatRecruitment = {
        phase: 'confirmed',
        combatId,
        card,
        initiatorMemberId,
        ...(finalBoss && { finalBoss }),
        participantMemberIds,
      }
      this.prepareGroupCombat(cards)
      return
    }
    this.props.combatRecruitment = undefined
    const index = this.actorIndex()
    this.eventCatalog = cards
    this.startCombat(
      combatId,
      card,
      index,
      this.props.members[index].player,
      cards,
      this.props.rngState,
      finalBoss
    )
  }

  private recordGroupAttacker(state: TCombatState, targets: readonly string[]) {
    if (!state.group || !targets.length) return state
    const attacksThisCycle = { ...state.group.attacksThisCycle }
    for (const target of targets) {
      const attackers = attacksThisCycle[target] ?? []
      if (!attackers.includes(state.memberId))
        attacksThisCycle[target] = [...attackers, state.memberId]
    }
    return {
      ...state,
      group: {
        ...state.group,
        attacksThisCycle,
        lastAttacker: {
          ...state.group.lastAttacker,
          ...Object.fromEntries(targets.map((id) => [id, state.memberId])),
        },
      },
    }
  }

  private combatAllyTargets(state: TCombatState, effects: readonly TEffect[]) {
    const activation = effects.flatMap((effect) => effect.activation)
    const condition = activation.some(({ kind }) => kind === 'reviveAlly')
      ? 'knockedOut'
      : 'standing'
    const swaps = activation.some(({ kind }) => kind === 'swapCombatOrder')
    return (
      state.group?.participants
        .filter(
          ({ condition: status, memberId }) =>
            status === condition &&
            memberId !== state.memberId &&
            (!swaps || state.order.includes(memberId))
        )
        .map(({ memberId }) => memberId) ?? []
    )
  }

  private applyCombatAllyEffects(
    state: TCombatState,
    memberId: string,
    effects: readonly TEffect[]
  ) {
    const activation = effects.flatMap((effect) => effect.activation)
    const effect = activation.find(({ kind }) => kind === 'reviveAlly')
    const group = state.group
    if (!group) return state
    if (effect?.kind !== 'reviveAlly') {
      if (!activation.some(({ kind }) => kind === 'swapCombatOrder'))
        return state
      const order = state.order.map((id) =>
        id === state.memberId ? memberId : id === memberId ? state.memberId : id
      )
      return { ...state, order }
    }
    const index = this.combatMemberIndex(memberId)
    const member = this.props.members[index]
    const health = Math.max(
      1,
      Math.floor((member.maxHealth * effect.healthPercent) / 100)
    )
    this.replaceActor(index, { ...member.player, down: false, health })
    this.recordCombatUpdates({
      type: 'combatParticipantRevived',
      combatId: state.id,
      memberId,
    })
    this.healthReport(state.id)(
      state.memberId,
      memberId,
      member.player.health,
      health
    )
    return {
      ...state,
      group: {
        ...group,
        participants: group.participants.map((entry) =>
          entry.memberId === memberId
            ? { ...entry, condition: 'standing' as const, revived: true }
            : entry
        ),
      },
    }
  }

  private combatMemberIndex(memberId: string) {
    return this.props.members.findIndex(({ id }) => id.toString() === memberId)
  }

  private combatActorIndex(state: TCombatState) {
    if (!state.group) return this.actorIndex()
    const index = this.combatMemberIndex(
      state.group.reactionMemberId ?? state.turn.actorId
    )
    return index >= 0 ? index : this.combatMemberIndex(state.memberId)
  }

  private focusCombat(state: TCombatState, index: number) {
    return state.group
      ? { ...state, memberId: this.props.members[index].id.toString() }
      : state
  }

  private storeCombatFocus(state: TCombatState, index: number) {
    if (!state.group) return state
    return {
      ...state,
      memberId: this.props.combat?.memberId ?? this.turn.memberId.toString(),
      group: {
        ...state.group,
        reactionMemberId: this.triggeredEffectChoice
          ? this.props.members[index].id.toString()
          : undefined,
      },
    }
  }

  private groupPriority(participantIds: readonly string[]) {
    return this.turnOrder
      .map((id) => id.toString())
      .filter((id) => participantIds.includes(id))
  }

  prepareGroupCombat(cards: ReadonlyMap<string, TCard>) {
    const entry = this.props.combatRecruitment
    if (entry?.phase !== 'confirmed' || entry.decision) return
    const rng = SeededRng.fromState(this.rngState)
    for (const memberId of entry.participantMemberIds) {
      const index = this.combatMemberIndex(memberId)
      const before = this.props.members[index].player
      const after = this.rollArtist(before, entry.combatId, rng)
      if (before !== after) this.replaceActor(index, after)
    }
    this.props.rngState = rng.state()
    const priority = this.groupPriority(entry.participantMemberIds)
    const humanId = priority.find(
      (id) => this.props.members[this.combatMemberIndex(id)].kind === 'human'
    )
    if (humanId) {
      const alternative = [humanId, ...priority.filter((id) => id !== humanId)]
      const state = this.createGroupCombat(entry, priority, cards)
      const initiative = this.groupInitiative(state, cards)
      const celerity = initiative.find(({ id }) => id === humanId)!.celerity
      const changesTie = initiative.some(
        ({ id, side, celerity: speed }) =>
          side === 'player' &&
          speed === celerity &&
          priority.indexOf(id) < priority.indexOf(humanId)
      )
      if (changesTie) {
        this.props.combatRecruitment = {
          ...entry,
          decision: {
            type: 'order',
            id: entry.combatId + ':order',
            combatId: entry.combatId,
            memberId: humanId,
            defaultMemberIds: priority,
            alternativeMemberOrders: [alternative],
          },
        }
        return
      }
    }
    this.startGroupCombat(entry, priority, cards)
  }

  confirmCombatOrder(
    memberId: string,
    combatId: string,
    decisionId: string,
    memberIds: readonly string[],
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): Either<CombatRecruitmentRefusal, void> {
    const entry = this.props.combatRecruitment
    if (entry?.phase !== 'confirmed') return left('combatDecisionExpired')
    const decision = entry.decision
    if (
      !decision ||
      decision.id !== decisionId ||
      decision.combatId !== combatId
    )
      return left('combatDecisionExpired')
    if (decision.memberId !== memberId) return left('combatDecisionNotOwned')
    const priority = [
      decision.defaultMemberIds,
      ...decision.alternativeMemberOrders,
    ].find(
      (order) =>
        order.length === memberIds.length &&
        order.every((id, index) => id === memberIds[index])
    )
    if (!priority) return left('combatOrderInvalid')
    this.props.savedAt = at
    this.startGroupCombat(entry, priority, cards)
    return right(undefined)
  }

  private createGroupCombat(
    entry: Extract<CombatRecruitment, { phase: 'confirmed' }>,
    priority: readonly string[],
    cards: ReadonlyMap<string, TCard>
  ): TCombatState {
    const player =
      this.props.members[this.combatMemberIndex(entry.initiatorMemberId)].player
    const state = {
      ...createCombat(
        entry.combatId,
        entry.card,
        entry.initiatorMemberId,
        this.combatPlayer(player, cards),
        this.config
      ),
      ...(entry.finalBoss && { finalBoss: true }),
      group: {
        priority,
        participants: entry.participantMemberIds.map((memberId) => ({
          memberId,
          condition: 'standing' as const,
          knockedOut: false,
          revived: false,
          peakDelta: 0,
          vigorDelta: 0,
        })),
        lastAttacker: {},
      },
    }
    return this.refreshEnemyAura(state, cards)
  }

  private groupInitiative(
    state: TCombatState,
    cards: ReadonlyMap<string, TCard>
  ) {
    const { priority, participants } = state.group!
    return [
      ...priority.map((id) => {
        const index = this.combatMemberIndex(id)
        const player = this.props.members[index].player
        const { modifiers, extraAttacks } = this.combatPlayer(
          player,
          cards,
          undefined,
          false,
          this.focusCombat(state, index)
        )
        return {
          id,
          side: 'player' as const,
          extraAttacks,
          health:
            participants.find(({ memberId }) => memberId === id)?.condition ===
            'standing'
              ? player.health
              : 0,
          celerity: modifiers.celerity,
        }
      }),
      ...state.enemies.map((enemy) => ({
        id: enemy.id,
        side: 'enemy' as const,
        health: enemy.health,
        celerity: enemy.effectiveModifiers.celerity,
      })),
    ]
  }

  private afterPact(player: TPlayerState) {
    if (
      player.health <= 0 ||
      !player.statuses.some((s) =>
        s.activation.some((a) => a.kind === 'combatPact')
      )
    )
      return player.health
    return Math.max(1, player.health - Math.floor(maxHealthOf(player) / 5))
  }
  private rollArtist(player: TPlayerState, id: string, rng: SeededRng) {
    for (const { source, effects } of activeSpecializations(
      player.specializations
    )) {
      const index = effects.findIndex((e) =>
        e.activation.some((a) => a.kind === 'rollCombatBonus')
      )
      if (index < 0) continue
      const roll = rng.nextInt(1, 20)
      const status = abilityEffectStatus(
        {
          text: 'Artista · D20 ' + roll,
          activation: artistBonus(roll),
          duration: { kind: 'untilNextCombatEnd' },
          mark: 'buff',
        },
        source,
        id + ':artist',
        index
      )!
      return { ...player, statuses: [...player.statuses, status] }
    }
    return player
  }
  private startGroupCombat(
    entry: Extract<CombatRecruitment, { phase: 'confirmed' }>,
    priority: readonly string[],
    cards: ReadonlyMap<string, TCard>
  ) {
    const state = this.createGroupCombat(entry, priority, cards)
    const initiative = this.groupInitiative(state, cards)
    const order = cycleOrder(initiative)
    const active = {
      ...state,
      order,
      turn: {
        ...state.turn,
        actorId: order[0],
        attacksRemaining: attacksPerTurn(initiative, order[0]),
      },
    }
    this.props.combatRecruitment = undefined
    this.props.combat = active
    this.eventCatalog = cards
    this.recordCombatUpdates(
      {
        type: 'combatStarted',
        combatId: active.id,
        cardId: active.card.id,
        cardTitle: active.card.title,
        participants: [
          ...entry.participantMemberIds.map((id) => ({
            type: 'player' as const,
            id,
            name: this.props.members[this.combatMemberIndex(id)].characterName,
          })),
          ...active.enemies.map(({ id, blockIndex }) => ({
            type: 'enemy' as const,
            id,
            name: active.card.enemies[blockIndex].name,
            blockIndex,
          })),
        ],
      },
      combatTurnStarted(active)
    )
    this.advanceGroupEnemies(cards)
  }

  private standingCombatMembers(state: TCombatState) {
    return this.groupPriority(state.group!.priority).flatMap((memberId) => {
      if (
        !state.group!.participants.some(
          (entry) =>
            entry.memberId === memberId && entry.condition === 'standing'
        )
      )
        return []
      const index = this.combatMemberIndex(memberId)
      return [{ memberId, index, player: this.props.members[index].player }]
    })
  }

  private resolveGroupAreaReaction(
    state: TCombatState,
    cards: ReadonlyMap<string, TCard>
  ) {
    const [reaction, ...rest] = state.group!.areaReactions!
    if (!reaction) {
      const active = {
        ...state,
        group: {
          ...state.group!,
          areaReactions: undefined,
          cycleEnding: undefined,
        },
      }
      this.props.combat = active
      if (this.finishGroupIfTerminal(active, cards)) return
      if (state.group!.cycleEnding) {
        this.startGroupTurn(
          nextCombatTurn(active, this.groupInitiative(active, cards)),
          cards
        )
      }
      return
    }
    const index = this.combatMemberIndex(reaction.memberId)
    const player = this.props.members[index].player
    const focused = this.focusCombat(
      { ...state, group: { ...state.group!, areaReactions: rest } },
      index
    )
    const changed = this.resolveCombatReactions(
      player,
      cards,
      this.rngState,
      focused,
      reaction.notices
    )
    this.props.rngState = changed.rngState
    this.settleGroupStep(
      index,
      changed.battle ?? focused,
      changed.player,
      cards,
      false
    )
  }

  private combatFighters(
    state: TCombatState,
    cards: ReadonlyMap<string, TCard>
  ) {
    const members = state.group
      ? this.standingCombatMembers(state)
      : [{ memberId: state.memberId, index: this.combatActorIndex(state) }]
    return members.map(({ index, memberId }) => {
      const player = this.props.members[index].player
      const {
        health,
        modifiers,
        modifiersAgainst,
        statuses,
        shield,
        passiveDefenses,
        elementBonuses,
        elementalAdvantages,
        extraAttacks,
      } = this.combatPlayer(
        player,
        cards,
        undefined,
        false,
        this.focusCombat(state, index)
      )
      return {
        memberId,
        index,
        health,
        modifiers,
        modifiersAgainst,
        statuses,
        shield,
        passiveDefenses,
        elementBonuses,
        elementalAdvantages,
        extraAttacks,
        healer: () => this.supportsAllies(state, memberId, player, cards),
      }
    })
  }

  /** REQ-287 (`healer`): cura ou buff em aliado pronto; o custo não é conferido. */
  private supportsAllies(
    state: TCombatState,
    memberId: string,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>
  ) {
    return ABILITY_SLOTS.some((slot) =>
      this.abilityCard(player, slot, cards)?.abilities.some(
        (ability) =>
          ability.id !== undefined &&
          ability.form !== 'passive' &&
          ability.target === 'ally' &&
          ability.effects.some(
            ({ mark, activation }) =>
              mark === 'buff' || activation.some(({ kind }) => kind === 'heal')
          ) &&
          equippedAbility(player, cards, slot, ability.id, true) !== null &&
          !combatAbilityUsage(state, memberId, slot, ability.id)?.cooldown
      )
    )
  }

  combatForecast(cards: ReadonlyMap<string, TCard>) {
    const battle = this.props.combat
    if (!battle) return null
    const state = this.focusCombat(battle, this.combatActorIndex(battle))
    return {
      state,
      fighters: this.combatFighters(state, cards),
      forecastPlayer: (
        player: TPlayerState,
        power?: number,
        projectile = false,
        index?: number,
        used?: TUsedAbility
      ) => {
        const { modifiers, modifiersAgainst, statuses, health } =
          this.combatPlayer(
            player,
            cards,
            power,
            projectile,
            index === undefined ? state : this.focusCombat(state, index),
            used
          )
        return { modifiers, modifiersAgainst, statuses, health }
      },
    }
  }

  private advanceGroupEnemies(cards: ReadonlyMap<string, TCard>) {
    while (!this.triggeredEffectChoice) {
      const state = this.props.combat
      if (!state?.group) return
      if (state.group.areaReactions) {
        this.resolveGroupAreaReaction(state, cards)
        continue
      }
      const enemy = state.enemies.find(({ id }) => id === state.turn.actorId)
      if (!enemy) return
      const candidates = this.combatFighters(state, cards)
      const target =
        candidates.find(
          ({ memberId }) => memberId === state.turn.targetMemberId
        ) ??
        enemyTarget(
          currentEnemyBlock(state, enemy),
          enemy,
          candidates,
          this.config,
          state.group.lastAttacker[enemy.id]
        )
      if (!target) return
      this.finishCombatTurn(
        this.focusCombat(
          {
            ...state,
            turn: { ...state.turn, targetMemberId: target.memberId },
          },
          target.index
        ),
        target.index,
        this.props.members[target.index].player,
        cards,
        undefined,
        false,
        false,
        false
      )
    }
  }

  private settleGroupStep(
    index: number,
    state: TCombatState,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    turnCompleted: boolean,
    escaped = false
  ) {
    state = this.storeCombatFocus(state, index)
    const memberId = this.props.members[index].id.toString()
    this.replaceActor(index, player)
    if (escaped) state = this.markGroupEscape(state, memberId)
    const participants = state.group!.participants.map(
      (entry): CombatGroupParticipant => {
        if (entry.condition !== 'standing') return entry
        const memberIndex = this.combatMemberIndex(entry.memberId)
        const current = this.props.members[memberIndex].player
        if (current.health > 0) return entry
        this.replaceActor(memberIndex, { ...current, down: true })
        this.recordCombatUpdates({
          type: 'combatParticipantKnockedOut',
          combatId: state.id,
          memberId: entry.memberId,
        })
        return { ...entry, condition: 'knockedOut', knockedOut: true }
      }
    )
    state = { ...state, group: { ...state.group!, participants } }
    if (player.health === 0)
      turnCompleted ||=
        memberId === state.turn.actorId || state.turn.attacksRemaining === 0
    state = this.refreshEnemyAura(state, cards)
    this.props.combat = state
    if (this.triggeredEffectChoice || state.group?.areaReactions) return
    if (this.finishGroupIfTerminal(state, cards)) return
    if (!turnCompleted) return
    const advanced = this.advanceGroupTurn(state, cards)
    if (advanced.group?.cycleEnding) this.props.combat = advanced
    else this.startGroupTurn(advanced, cards)
  }

  private startGroupTurn(
    state: TCombatState,
    cards: ReadonlyMap<string, TCard>
  ) {
    this.props.combat = state
    if (this.finishGroupIfTerminal(state, cards)) return
    this.recordCombatUpdates(combatTurnStarted(state))
    const next = tickPoison(state, this.config, this.healthReport(state.id))
    if (next !== state) {
      this.props.combat = next
      this.finishGroupIfTerminal(next, cards)
    }
  }

  private tickGroupCombat(state: TCombatState, cycle: boolean) {
    const actorId = state.turn.actorId
    for (const { memberId, condition } of state.group!.participants) {
      if (condition === 'escaped' || (!cycle && memberId !== actorId)) continue
      const index = this.combatMemberIndex(memberId)
      const player = this.props.members[index].player
      this.replaceActor(index, {
        ...player,
        statuses: combatStatusesAfterTurn(player.statuses, !cycle, cycle),
      })
    }
    return {
      ...state,
      enemies: state.enemies.map((enemy) =>
        cycle || enemy.id === actorId
          ? enemyWithModifiers(
              state,
              {
                ...enemy,
                statuses: combatStatusesAfterTurn(
                  enemy.statuses,
                  !cycle,
                  cycle
                ),
              },
              this.config
            )
          : enemy
      ),
    }
  }

  private advanceGroupTurn(
    state: TCombatState,
    cards: ReadonlyMap<string, TCard>
  ) {
    const ticked = this.tickGroupCombat(state, false)
    const next = nextCombatTurn(ticked, this.groupInitiative(ticked, cards))
    if (next.cycle === state.cycle) return next
    const cycle = this.tickGroupCombat(ticked, true)
    const expiring = { ...cycle, cycle: next.cycle }
    for (const { memberId, condition } of state.group!.participants) {
      if (condition === 'escaped') continue
      const index = this.combatMemberIndex(memberId)
      const player = this.props.members[index].player
      this.replaceActor(index, {
        ...player,
        statuses: combatActiveStatuses(expiring, memberId, player.statuses),
      })
    }
    const refreshed = {
      ...cycle,
      enemies: cycle.enemies.map((enemy) =>
        enemyWithModifiers(
          expiring,
          {
            ...enemy,
            statuses: combatActiveStatuses(expiring, enemy.id, enemy.statuses),
          },
          this.config
        )
      ),
    }
    // REQ-351: quem reage ao fim do ciclo age antes de a ordem nova ser feita.
    const areaReactions =
      next.cycle > state.maxCycles
        ? []
        : this.standingCombatMembers(refreshed).flatMap(
            ({ memberId, index, player }) =>
              this.abilityTriggerSources(
                player,
                cards,
                this.focusCombat(refreshed, index)
              ).some(({ effects }) =>
                effects.some(
                  ({ trigger }) => trigger?.kind === 'onCombatCycleEnd'
                )
              )
                ? [
                    {
                      memberId,
                      notices: [{ type: 'combatCycleEnded' as const }],
                    },
                  ]
                : []
          )
    if (areaReactions.length)
      return {
        ...refreshed,
        group: {
          ...refreshed.group!,
          cycleEnding: true as const,
          areaReactions,
        },
      }
    return nextCombatTurn(refreshed, this.groupInitiative(refreshed, cards))
  }

  private markGroupEscape(state: TCombatState, memberId: string) {
    const index = this.combatMemberIndex(memberId)
    const player = this.props.members[index].player
    const peak = Math.max(0, player.peak - this.config.combatEscapePeakLoss)
    const vigor = Math.min(peak, player.vigor)
    const health = Math.min(player.health, maxHealthOf({ ...player, peak }))
    this.replaceActor(index, { ...player, peak, vigor, health })
    this.healthReport(state.id)(null, memberId, player.health, health)
    const group = state.group!
    return {
      ...state,
      group: {
        ...group,
        participants: group.participants.map((entry) =>
          entry.memberId === memberId
            ? {
                ...entry,
                condition: 'escaped' as const,
                peakDelta: peak - player.peak,
                vigorDelta: entry.vigorDelta + vigor - player.vigor,
              }
            : entry
        ),
      },
    }
  }

  /** Rolagens por ouro de quem venceu de pé (REQ-395). */
  private rollVictoryGold(
    combatId: string,
    memberId: string,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>
  ): TPlayerState {
    for (const { effects } of passiveSourcesOf(player, cards).sources)
      for (const { trigger, text, activation } of effects) {
        if (trigger?.kind !== 'onCombatWon') continue
        for (const entry of activation) {
          if (entry.kind !== 'rollGold') continue
          const rng = SeededRng.fromState(this.props.rngState)
          const roll = rng.nextInt(1, 20)
          this.props.rngState = rng.state()
          const room =
            capacitiesOf(this.config, player.expansions).purse - player.gold
          const gold =
            roll >= entry.minimum
              ? Math.max(0, Math.min(entry.amount, room))
              : 0
          player = { ...player, gold: player.gold + gold }
          this.recordCombatUpdates({
            type: 'combatGoldRolled',
            combatId,
            memberId,
            text,
            roll,
            minimum: entry.minimum,
            gold,
          })
        }
      }
    return player
  }

  private finishGroupIfTerminal(
    state: TCombatState,
    cards: ReadonlyMap<string, TCard>
  ) {
    const won = state.enemies.every(({ health }) => health === 0)
    const limited = state.cycle > state.maxCycles
    if (!won && limited) {
      for (const { memberId, condition } of state.group!.participants) {
        if (condition === 'standing')
          state = this.markGroupEscape(state, memberId)
      }
    }
    const participants = state.group!.participants
    if (!won && participants.some(({ condition }) => condition === 'standing'))
      return false
    const defeated =
      !won && participants.some(({ condition }) => condition === 'knockedOut')
    const initiatorZone = cards.get(
      this.props.members[this.combatMemberIndex(state.memberId)].player.zoneId
    )
    const zoneType =
      this.props.combatZone ??
      (state.finalBoss && initiatorZone?.type === 'zone'
        ? initiatorZone.zoneType
        : undefined)
    this.props.combat = null
    this.props.combatZone = undefined
    const standing = cycleOrder(this.groupInitiative(state, cards))
    const recipients = standing.includes(state.memberId)
      ? [state.memberId]
      : standing
    const activations = (state.card.goodOutcome.steps ?? []).flatMap((step) =>
      step.type === 'effect' ? step.effect.activation : []
    )
    const explicitPeak = activations.flatMap((effect) =>
      effect.kind === 'gainPeak' ? [effect.amount] : []
    )
    const victoryPeak =
      explicitPeak.reduce((total, amount) => total + amount, 0) +
      state.card.enemies.reduce(
        (total, enemy) =>
          total +
          (enemy.enemyCategory === 'boss'
            ? this.config.bossPeakGain
            : explicitPeak.length
              ? 0
              : enemy.enemyCategory === 'elite'
                ? 3
                : 1),
        0
      )
    const victoryVigor = activations.reduce(
      (total, effect) =>
        total + (effect.kind === 'restoreVigor' ? effect.amount : 0),
      0
    )
    const gold = activations.reduce(
      (total, effect) =>
        total + (effect.kind === 'gainGold' ? effect.amount : 0),
      0
    )
    const results = participants.map((entry) => {
      const { memberId, condition } = entry
      const index = this.combatMemberIndex(memberId)
      const before = this.props.members[index].player
      const rewarded = won && condition === 'standing'
      const peak = before.peak + (rewarded ? victoryPeak : 0)
      const player = this.recordQuestOutcome(
        {
          ...(rewarded
            ? this.rollVictoryGold(state.id, memberId, before, cards)
            : before),
          peak,
          vigor: Math.min(peak, before.vigor + (rewarded ? victoryVigor : 0)),
          abilityUsage: undefined,
          health: this.afterPact(before),
          statuses: combatStatusesAfterEnd(before.statuses, won),
        },
        state.id,
        won,
        rewarded ? 'combatVictories' : null,
        cards,
        memberId === state.memberId
      )
      this.replaceActor(index, player)
      return {
        ...entry,
        peakDelta: entry.peakDelta + player.peak - before.peak,
        vigorDelta: entry.vigorDelta + player.vigor - before.vigor,
        goldGranted: 0,
        rewardIds: [],
        respawned: false,
        skipsNextTurn: false,
      }
    })
    const initiator = results.find(
      ({ memberId }) => memberId === state.memberId
    )!
    this.props.lastCombatResult = {
      combatId: state.id,
      cardId: state.card.id,
      memberId: state.memberId,
      ...(state.finalBoss && { finalBoss: true }),
      resolution: won ? 'victory' : defeated ? 'defeat' : 'escaped',
      cause: won
        ? 'enemiesDefeated'
        : limited
          ? 'cycleLimit'
          : defeated
            ? 'playerDown'
            : 'escapeSucceeded',
      playerDown: initiator.condition === 'knockedOut',
      peakDelta: initiator.peakDelta,
      participants: results,
    }
    if (won && recipients.length) this.grantGroupCombatGold(recipients, gold)
    const deliveryMembers = won
      ? recipients
      : defeated
        ? results
            .filter(({ condition }) => condition === 'knockedOut')
            .map(({ memberId }) => memberId)
        : []
    if (zoneType !== undefined && deliveryMembers.length) {
      this.props.combatOutcome = {
        card: state.card,
        zoneType,
        cursor: { nextStep: 0 },
        startingPeak: 0,
        victoryPeak: 0,
        group: { recipients: deliveryMembers, nextRecipient: 0 },
      }
      this.finishGroupCombatOutcome(cards)
    } else {
      this.closeGroupCombatOutcome(state.card, zoneType, cards)
    }
    return true
  }

  private grantGroupCombatGold(recipients: readonly string[], amount: number) {
    const share = Math.floor(amount / recipients.length)
    for (const entry of this.props.lastCombatResult!.participants!) {
      if (!recipients.includes(entry.memberId)) continue
      const index = this.combatMemberIndex(entry.memberId)
      const player = this.props.members[index].player
      const granted = Math.min(
        share,
        Math.max(
          0,
          capacitiesOf(this.config, player.expansions).purse - player.gold
        )
      )
      entry.goldGranted += granted
      this.replaceActor(index, { ...player, gold: player.gold + granted })
    }
  }

  private finishGroupCombatOutcome(
    cards: ReadonlyMap<string, TCard>,
    ids?: IdGenerator
  ) {
    const pending = this.props.combatOutcome!
    const { card, zoneType } = pending
    const group = pending.group!
    const result = this.props.lastCombatResult!
    const won = result.resolution === 'victory'
    const steps = (won ? card.goodOutcome : card.badOutcome).steps ?? []
    while (group.nextRecipient < group.recipients.length) {
      const { nextStep, nextCopy = 0 } = pending.cursor
      const step = steps[nextStep]
      if (!step) {
        if (won) break
        group.nextRecipient++
        pending.cursor = { nextStep: 0 }
        continue
      }
      const memberId = group.recipients[group.nextRecipient]
      const index = this.combatMemberIndex(memberId)
      const before = this.props.members[index].player
      let player = before
      let drawnGold = 0
      if (step.type === 'effect') {
        const activation = won
          ? step.effect.activation.filter(
              ({ kind }) =>
                kind !== 'gainPeak' &&
                kind !== 'restoreVigor' &&
                kind !== 'gainGold'
            )
          : step.effect.activation
        if (activation.length)
          player = this.applyEventOutcomeEffect(
            player,
            { ...step.effect, activation },
            card.id,
            nextStep,
            result.combatId,
            won ? 'success' : 'setback',
            ids,
            true
          )
        pending.cursor = { nextStep: nextStep + 1 }
      } else {
        const count =
          step.type === 'drawRewards'
            ? step.count
            : step.type === 'grantReward'
              ? step.copies
              : 1
        if (nextCopy >= count) {
          pending.cursor = { nextStep: nextStep + 1 }
          continue
        }
        pending.cursor =
          nextCopy + 1 < count
            ? { nextStep, nextCopy: nextCopy + 1 }
            : { nextStep: nextStep + 1 }
        const delivered = this.resolveOutcomeSteps(
          player,
          [
            step.type === 'drawRewards'
              ? { ...step, count: 1 }
              : step.type === 'grantReward'
                ? { ...step, copies: 1 }
                : step,
          ],
          { nextStep: 0 },
          zoneType,
          card.id,
          result.combatId,
          won ? 'success' : 'setback',
          { type: 'combatEvent', combatId: result.combatId },
          cards,
          ids,
          memberId,
          won
            ? (amount) => {
                drawnGold = amount
              }
            : undefined
        )
        player = delivered.player
        const reward = this.props.pendingReward
        const delivery = player.lastRewardDelivery
        if (reward || delivery !== before.lastRewardDelivery) {
          if (won) {
            if (reward && group.recipients.length > 1)
              reward.roundRobinPosition = group.nextRecipient + 1
            group.nextRecipient =
              (group.nextRecipient + 1) % group.recipients.length
          }
          if (!reward && delivery)
            this.recordGroupCombatReward(memberId, delivery.rewardId)
        }
      }
      const entry = result.participants!.find(
        (entry) => entry.memberId === memberId
      )!
      entry.peakDelta += player.peak - before.peak
      entry.vigorDelta += player.vigor - before.vigor
      if (memberId === result.memberId) result.peakDelta = entry.peakDelta
      this.replaceActor(
        index,
        won ? player : { ...player, health: 0, down: true }
      )
      if (drawnGold) this.grantGroupCombatGold(group.recipients, drawnGold)
      if (this.props.pendingReward) {
        if (this.props.members[index].kind === 'human') return
        this.settleReward(
          {
            type: 'resolveReward',
            rewardId: this.props.pendingReward.id,
            choice: 'leave',
          },
          cards,
          this.savedAt,
          ids
        )
      }
    }
    this.closeGroupCombatOutcome(card, zoneType, cards, ids)
  }

  private recordGroupCombatReward(memberId: string, rewardId: string) {
    const result = this.props.lastCombatResult!
    result
      .participants!.find((entry) => entry.memberId === memberId)!
      .rewardIds.push(rewardId)
    this.recordCombatUpdates({
      type: 'combatRewardDelivered',
      combatId: result.combatId,
      memberId,
      rewardId,
    })
  }

  private closeGroupCombatOutcome(
    card: TCombatEventCard,
    zoneType: TEventDeck['zoneType'] | undefined,
    cards: ReadonlyMap<string, TCard>,
    ids?: IdGenerator
  ) {
    const result = this.props.lastCombatResult!
    for (const entry of result.participants!) {
      if (entry.condition !== 'knockedOut') continue
      const index = this.combatMemberIndex(entry.memberId)
      const before = this.props.members[index].player
      this.respawn(index, this.savedAt, cards, result.combatId, ids, false)
      const after = this.props.members[index].player
      entry.peakDelta += after.peak - before.peak
      entry.vigorDelta += after.vigor - before.vigor
      entry.respawned = true
      entry.skipsNextTurn = after.skipNextTurn === true
    }
    result.peakDelta = result.participants!.find(
      ({ memberId }) => memberId === result.memberId
    )!.peakDelta
    this.props.combatOutcome = null
    if (zoneType !== undefined && !result.finalBoss)
      this.releaseEventCard(
        result.combatId,
        zoneType,
        card.id,
        result.resolution === 'victory' && hasBoss(card)
      )
    this.recordCombatUpdates({
      type: 'combatEnded',
      combatId: result.combatId,
      result: this.lastCombatResult!,
    })
  }

  private startCombat(
    id: string,
    card: TCombatEventCard,
    index: number,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    rngState: RngState,
    finalBoss?: true
  ) {
    const rng = SeededRng.fromState(rngState)
    player = this.rollArtist({ ...player, abilityUsage: undefined }, id, rng)
    rngState = rng.state()
    const state = createCombat(
      id,
      card,
      this.turn.memberId.toString(),
      this.combatPlayer(player, cards),
      this.config
    )
    if (finalBoss) state.finalBoss = finalBoss
    this.recordCombatUpdates(
      {
        type: 'combatStarted',
        combatId: state.id,
        cardId: card.id,
        cardTitle: card.title,
        participants: [
          {
            type: 'player',
            id: state.memberId,
            name: this.props.members[index].characterName,
          },
          ...state.enemies.map(({ id, blockIndex }) => ({
            type: 'enemy' as const,
            id,
            name: card.enemies[blockIndex].name,
            blockIndex,
          })),
        ],
      },
      combatTurnStarted(state)
    )
    this.props.rngState = rngState
    if (state.turn.actorId !== state.memberId) {
      this.finishCombatTurn(state, index, player, cards)
    } else {
      this.settleCombat(index, state, player, cards)
    }
  }

  private rollEscape(
    player: TPlayerState,
    escape: { automatic: boolean; threshold: number },
    rng: SeededRng
  ) {
    const dice = this.challengeDice(rng)
    const naturalRoll = escape.automatic ? null : dice.nextInt(1, 20)
    dice.commit()
    const total =
      naturalRoll === null
        ? null
        : player.statuses
            .flatMap(({ activation }) => activation)
            .reduce(
              (roll, effect) =>
                effect.kind === 'diceResultModifier'
                  ? roll +
                    (effect.amount === 'minusHandCount'
                      ? -player.hand.length
                      : effect.amount)
                  : roll,
              naturalRoll
            )
    const succeeded = total === null || total > escape.threshold
    return { naturalRoll, total, succeeded }
  }

  private escapeOption(
    player: TPlayerState,
    baseThreshold: number,
    noEscape: boolean,
    cards: ReadonlyMap<string, TCard>
  ) {
    const automatic = player.automaticEventEscape === true
    const vigorCost = automatic
      ? 0
      : Math.max(
          1,
          Math.floor((player.peak * this.props.config.escapeVigorPercent) / 100)
        )
    // Os passivos entram antes: um valor fixo ativo os troca (REQ-358).
    const threshold = [
      ...passiveActivationsOf(player, cards).filter(
        ({ kind }) => kind === 'fleeTargetModifier'
      ),
      ...player.statuses.flatMap(({ activation }) => activation),
    ].reduce((value, effect) => {
      if (effect.kind === 'fleeTargetOverride') return effect.value
      if (effect.kind === 'fleeTargetModifier')
        return (
          value +
          (effect.amount === 'minusHandCount'
            ? -player.hand.length
            : effect.amount)
        )
      return value
    }, baseThreshold)
    const unavailableReason =
      noEscape || (!automatic && player.peak === 0)
        ? ('escapeForbidden' as const)
        : player.vigor < vigorCost
          ? ('notEnoughVigor' as const)
          : null
    return { automatic, vigorCost, threshold, unavailableReason }
  }

  private eventEscape(
    encounter: TEventEncounter,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>
  ) {
    const escape = this.escapeOption(
      player,
      encounter.card?.escapeThreshold ?? 10,
      encounter.card?.noEscape ?? false,
      cards
    )
    return {
      ...escape,
      unavailableReason: encounter.payments.length
        ? ('eventPaymentStarted' as const)
        : (escape.unavailableReason ??
          (escape.vigorCost > 0 && restrictedDebit(player, cards, 'spendVigor')
            ? ('paymentRestricted' as const)
            : null)),
    }
  }

  private combatEscape(
    state: TCombatState,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>,
    checkRestrictions = true
  ) {
    const escape = this.escapeOption(
      player,
      state.card.escapeThreshold ?? this.config.combatEscapeThreshold,
      state.card.noEscape,
      cards
    )
    return {
      ...escape,
      unavailableReason:
        escape.unavailableReason ??
        (checkRestrictions &&
        escape.vigorCost > 0 &&
        restrictedDebit(player, cards, 'spendVigor')
          ? ('paymentRestricted' as const)
          : null),
    }
  }

  private resolveCombatEscape(
    state: TCombatState,
    index: number,
    player: TPlayerState,
    cards: ReadonlyMap<string, TCard>
  ) {
    if (combatIsTerminal(state, player.health)) {
      this.settleCombat(index, state, player, cards)
      return
    }
    const escape = this.combatEscape(state, player, cards, false)
    if (escape.unavailableReason) {
      this.settleCombat(index, state, player, cards)
      return
    }
    const rng = SeededRng.fromState(this.rngState)
    const receipt = this.rollEscape(player, escape, rng)
    this.recordCombatUpdates({
      type: 'combatEscapeAttempted',
      combatId: state.id,
      actorId: state.memberId,
      threshold: escape.threshold,
      vigorSpent: escape.vigorCost,
      ...receipt,
    })
    this.props.rngState = rng.state()
    const paid = { ...player, vigor: player.vigor - escape.vigorCost }
    if (state.group && receipt.succeeded) {
      state = {
        ...state,
        group: {
          ...state.group,
          participants: state.group.participants.map((entry) =>
            entry.memberId === state.memberId
              ? { ...entry, vigorDelta: entry.vigorDelta - escape.vigorCost }
              : entry
          ),
        },
      }
    }
    if (receipt.succeeded)
      this.settleCombat(index, state, paid, cards, { escaped: true })
    else
      this.finishCombatTurn(state, index, paid, cards, undefined, false, true)
  }

  private updateEventDeck(deck: TEventDeck): void {
    this.props.eventDecks = [
      ...this.eventDecks.filter(({ zoneType }) => zoneType !== deck.zoneType),
      deck,
    ]
  }

  private finishEvent(
    index: number,
    encounter: TEventEncounter,
    card: TExecutableEvent,
    player: TPlayerState,
    cause: TEventResult['cause'],
    escape: TEscapeReceipt | null,
    payments: TEventEncounter['payments'],
    ids: IdGenerator | undefined,
    cards: ReadonlyMap<string, TCard>
  ): void {
    const resolution =
      cause === 'requirementsMet'
        ? 'success'
        : cause === 'escapeSucceeded'
          ? 'escaped'
          : 'setback'
    if (resolution !== 'escaped' && encounter.phase !== resolution)
      this.automaticTurnEvents?.push({
        type: 'randomEventPhaseChanged',
        payload: { encounterId: encounter.id, phase: resolution },
      })
    const startingPeak = encounter.outcome?.startingPeak ?? player.peak
    const outcome =
      resolution === 'success'
        ? card.goodOutcome
        : resolution === 'setback'
          ? card.badOutcome
          : null
    if (!encounter.outcome)
      player = this.recordQuestOutcome(
        player,
        encounter.id,
        resolution === 'success',
        resolution === 'success' ? 'randomEventSuccesses' : null,
        cards
      )
    const resolved = this.resolveOutcomeSteps(
      player,
      outcome?.steps ?? [],
      encounter.outcome ?? { nextStep: 0, nextCopy: 0 },
      encounter.zoneType,
      card.id,
      encounter.id,
      resolution === 'success' ? 'success' : 'setback',
      { type: 'randomEvent', encounterId: encounter.id },
      cards,
      ids
    )
    player = resolved.player
    if (resolved.cursor && resolution !== 'escaped') {
      this.props.eventEncounter = {
        ...encounter,
        payments,
        phase: resolution,
        outcome: { ...resolved.cursor, startingPeak, cause, escape },
      }
      this.replaceActor(index, player)
      return
    }
    const peak = Math.max(
      0,
      player.peak +
        (resolution === 'success' ? 1 : resolution === 'setback' ? -1 : 0)
    )
    const requested = payments.reduce(
      (total, receipt) =>
        total +
        (receipt.handCards?.length ?? 0) +
        (receipt.movedAttributeCards?.length ?? 0),
      0
    )
    const drawn = player.deck.slice(0, requested)
    const next = reconcileHand(player, {
      ...player,
      peak,
      vigor: Math.min(peak, player.vigor),
      statuses: player.statuses.filter(
        ({ duration }) =>
          duration.kind !== 'untilEventEnd' &&
          duration.kind !== 'untilEventPhaseEnd'
      ),
      health: Math.min(player.health, maxHealthOf({ ...player, peak })),
      hand: [...player.hand, ...drawn],
      deck: player.deck.slice(drawn.length),
      lastRandomEvent: {
        encounterId: encounter.id,
        cardId: card.id,
        resolution,
        cause,
        payments,
        peakDelta: peak - startingPeak,
        replacement: { requested, drawn: drawn.length },
        escape,
      },
    })
    this.automaticTurnEvents?.push({
      type: 'randomEventEnded',
      payload: {
        encounterId: encounter.id,
        cardId: card.id,
        resolution,
        cause,
      },
    })
    this.releaseEventCard(encounter.id, encounter.zoneType, card.id)
    this.props.eventEncounter = null
    this.replaceActor(index, next)
  }

  private releaseEventCard(
    encounterId: string,
    zoneType: TEventDeck['zoneType'],
    cardId: string,
    bossDefeated = false
  ) {
    if (this.questAttempt?.encounterId === encounterId) {
      this.props.questAttempt = undefined
      return
    }
    if (bossDefeated) {
      // REQ-258: o chefe vencido sai de todas as compras e descartes da dimensão.
      this.props.defeatedEventBossIds = [
        ...(this.props.defeatedEventBossIds ?? []),
        cardId,
      ]
      this.props.eventDecks = this.eventDecks.map((entry) => ({
        ...entry,
        cards: entry.cards.filter((id) => id !== cardId),
        discard: entry.discard.filter((id) => id !== cardId),
      }))
      return
    }
    const deck = this.eventDecks.find((entry) => entry.zoneType === zoneType)
    if (deck)
      this.updateEventDeck({ ...deck, discard: [...deck.discard, cardId] })
  }

  private isDefeatedEventBoss(cardId: string): boolean {
    return this.props.defeatedEventBossIds?.includes(cardId) === true
  }

  private resolveOutcomeSteps(
    player: TPlayerState,
    steps: readonly TRandomEventOutcomeStep[],
    cursor: OutcomeCursor,
    zoneType: TEventDeck['zoneType'],
    cardId: string,
    outcomeId: string,
    phase: 'success' | 'setback',
    source: TPendingReward['source'],
    cards: ReadonlyMap<string, TCard>,
    ids?: IdGenerator,
    memberId = this.turn.memberId.toString(),
    distributeGold?: (amount: number) => void
  ): { player: TPlayerState; cursor?: OutcomeCursor } {
    const firstStep = cursor.nextStep
    for (let nextStep = firstStep; nextStep < steps.length; nextStep++) {
      const step = steps[nextStep]
      if (step.type === 'effect') {
        const activation =
          source.type === 'quest'
            ? step.effect.activation.filter(({ kind }) => kind !== 'gainPeak')
            : step.effect.activation
        if (source.type === 'quest' && activation.length === 0) continue
        player = this.applyEventOutcomeEffect(
          player,
          { ...step.effect, activation },
          cardId,
          nextStep,
          outcomeId,
          phase,
          ids,
          source.type === 'combatEvent'
        )
        continue
      }
      const count =
        step.type === 'searchReward'
          ? 1
          : step.type === 'drawRewards'
            ? step.count
            : step.copies
      const firstCopy = nextStep === firstStep ? (cursor.nextCopy ?? 0) : 0
      for (let copy = firstCopy; copy < count; copy++) {
        let reward: { cardId: string; origin: TRewardOrigin } | null
        switch (step.type) {
          case 'drawRewards': {
            const drawn = this.drawReward(zoneType)
            if (drawn.type === 'gold') {
              if (distributeGold) {
                distributeGold(drawn.amount)
                continue
              }
              player = {
                ...player,
                gold: Math.min(
                  capacitiesOf(this.config, player.expansions).purse,
                  player.gold + drawn.amount
                ),
              }
              continue
            }
            reward = drawn
            break
          }
          case 'searchReward': {
            const found = this.searchReward(zoneType, step.cardId)
            player = {
              ...player,
              lastRewardSearch: {
                encounterId: outcomeId,
                cardId: step.cardId,
                found,
              },
            }
            reward = found
              ? {
                  cardId: step.cardId,
                  origin: {
                    type: 'rewardDeck',
                    zoneType: zoneType,
                  },
                }
              : null
            break
          }
          case 'grantReward':
            reward = { cardId: step.cardId, origin: { type: 'fixed' } }
            break
        }
        if (!reward) continue
        const rewardCard = cards.get(reward.cardId)
        if (rewardCard?.type === 'mount') {
          player = this.deliverMountReward(
            player,
            reward,
            ids,
            this.props.members[this.combatMemberIndex(memberId)].id
          )
          continue
        }
        if (
          rewardCard?.type !== 'attribute' &&
          rewardCard?.type !== 'item' &&
          rewardCard?.type !== 'equipment'
        )
          continue
        const delivered = this.addReward(player, rewardCard)
        if (delivered) {
          player = {
            ...delivered.player,
            lastRewardDelivery: {
              rewardId: this.nextRewardId(ids),
              cardId: reward.cardId,
              origin: reward.origin,
              disposition: 'kept',
              space: delivered.space,
            },
          }
          continue
        }
        this.props.pendingReward = this.makePendingReward(
          player,
          rewardCard,
          reward.origin,
          source,
          ids,
          memberId
        )
        return { player, cursor: { nextStep, nextCopy: copy + 1 } }
      }
    }
    return { player }
  }

  private updateRewardDeck(
    zoneType: TPartyRewardDeck['zoneType'],
    cards: readonly string[]
  ): void {
    this.props.rewardDecks = this.rewardDecks.map((deck) =>
      deck.zoneType === zoneType ? { zoneType, cards } : deck
    )
  }

  private searchReward(
    zoneType: TPartyRewardDeck['zoneType'],
    cardId: string
  ): boolean {
    const deck = this.rewardDecks.find((entry) => entry.zoneType === zoneType)
    if (!deck) return false
    const position = deck.cards.indexOf(cardId)
    const remaining = deck.cards.filter((_, index) => index !== position)
    const rng = SeededRng.fromState(this.props.rngState)
    this.updateRewardDeck(zoneType, shuffle(remaining, rng))
    this.props.rngState = rng.state()
    return position >= 0
  }

  private drawReward(
    zoneType: TPartyRewardDeck['zoneType']
  ):
    | { cardId: string; origin: TRewardOrigin; type: 'card' }
    | { type: 'gold'; amount: number } {
    const deck = this.rewardDecks.find((entry) => entry.zoneType === zoneType)
    if (deck?.cards.length) {
      const [cardId, ...remaining] = deck.cards
      this.updateRewardDeck(zoneType, remaining)
      return { type: 'card', cardId, origin: { type: 'rewardDeck', zoneType } }
    }
    const rng = SeededRng.fromState(this.props.rngState)
    const entry = drawReserve(this.config.reserveDeck, rng)
    this.props.rngState = rng.state()
    return entry.type === 'gold'
      ? entry
      : { ...entry, origin: { type: 'reserveDeck' } }
  }

  private addCompletionItem(
    player: TPlayerState,
    cardId: string,
    quantity: number
  ): TPlayerState {
    const owned = player.completionItems.find(
      (entry) => entry.cardId === cardId
    )
    return {
      ...player,
      completionItems: sortedByCardId([
        ...player.completionItems.filter((entry) => entry.cardId !== cardId),
        { cardId, quantity: (owned?.quantity ?? 0) + quantity },
      ]),
    }
  }

  private addReward(
    player: TPlayerState,
    card: TAttributeCard | TItemCard | TEquipmentCard
  ): { player: TPlayerState; space: TReceiveSpace | null } | null {
    if (card.type === 'item' && card.completionItem) {
      return { player: this.addCompletionItem(player, card.id, 1), space: null }
    }
    // REQ-159: inventário/pasta e, cheio, a montaria.
    const received = receiveCard(
      player,
      card,
      1,
      receiveCapacitiesOf(this.config, player.expansions)
    )
    return received
      ? { player: received.player, space: received.received[0].space }
      : null
  }

  /**
   * Montaria como recompensa (REQ-162; D-154): sem montaria, vira a montaria,
   * vazia; com montaria, volta ao fundo do deck de recompensas de origem ou vai
   * ao limbo. Nunca abre escolha.
   */
  private deliverMountReward(
    player: TPlayerState,
    reward: { cardId: string; origin: TRewardOrigin },
    ids: IdGenerator | undefined,
    memberId = this.turn.memberId
  ): TPlayerState {
    const { cardId, origin } = reward
    let disposition: TRewardDelivery['disposition'] = 'kept'
    if (!player.mount) {
      player = { ...player, mount: { cardId, inventory: [], tcgFolder: [] } }
    } else if (origin.type === 'rewardDeck') {
      const deck = this.rewardDecks.find(
        ({ zoneType }) => zoneType === origin.zoneType
      )
      this.updateRewardDeck(origin.zoneType, [...(deck?.cards ?? []), cardId])
      disposition = 'returnedToDeck'
    } else {
      this.pendingLimbo.push({ cardId, quantity: 1, from: 'mount', memberId })
      disposition = 'sentToLimbo'
    }
    return {
      ...player,
      lastRewardDelivery: {
        rewardId: this.nextRewardId(ids),
        cardId,
        origin,
        disposition,
        space: null,
      },
    }
  }

  private nextRewardId(ids: IdGenerator | undefined): string {
    if (ids) return ids.next().toValue()
    const sequence = (this.props.rewardSequence ?? 0) + 1
    this.props.rewardSequence = sequence
    return `${this.id.toString()}-reward-${sequence}`
  }

  private openReward(
    player: TPlayerState,
    card: TAttributeCard | TItemCard | TEquipmentCard,
    origin: TRewardOrigin,
    source: TPendingReward['source'],
    ids: IdGenerator | undefined
  ): void {
    this.props.pendingReward = this.makePendingReward(
      player,
      card,
      origin,
      source,
      ids,
      this.turn.memberId.toString()
    )
  }

  private makePendingReward(
    player: TPlayerState,
    card: TAttributeCard | TItemCard | TEquipmentCard,
    origin: TRewardOrigin,
    source: TPendingReward['source'],
    ids: IdGenerator | undefined,
    memberId: string
  ): TPendingReward {
    const destination = card.type === 'attribute' ? 'tcgFolder' : 'inventory'
    // REQ-159: uma opção por carta e espaço, principal antes da montaria.
    return {
      id: this.nextRewardId(ids),
      memberId,
      cardId: card.id,
      origin,
      source,
      destination,
      discardOptions: this.rewardDiscardOptions(player, destination),
      decisionDeadlineAt: null,
    }
  }

  private rewardDiscardOptions(
    player: TPlayerState,
    destination: TPendingReward['destination']
  ) {
    const discardOptions = rewardSpaces(destination).flatMap((space) => {
      const holdings = new Map<string, number>()
      for (const { cardId, copies } of holdingsIn(player, space))
        holdings.set(cardId, (holdings.get(cardId) ?? 0) + copies)
      return [...holdings].map(([cardId, maxCopies]) => ({
        cardId,
        space,
        maxCopies,
      }))
    })
    return sortedByCardId(discardOptions)
  }

  resolveReward(
    action: TResolveRewardAction,
    cards: ReadonlyMap<string, TCard>,
    at: Date,
    ids: IdGenerator | undefined
  ): Either<TRewardRefusal, void> {
    const settled = this.settleReward(action, cards, at, ids)
    if (settled.isRight() && this.props.combatOutcome?.group)
      this.finishGroupCombatOutcome(cards, ids)
    return settled
  }

  private settleReward(
    action: TResolveRewardAction,
    cards: ReadonlyMap<string, TCard>,
    at: Date,
    ids: IdGenerator | undefined
  ): Either<TRewardRefusal, void> {
    const reward = this.pendingRewards.find(({ id }) => id === action.rewardId)
    if (!reward) return left('staleReward')
    if (
      reward.source.type !== 'grandPrize' &&
      !this.props.combatOutcome?.group &&
      reward.memberId !== this.turn.memberId.toString()
    )
      return left('staleReward')
    const index = this.members.findIndex(
      ({ id }) => id.toString() === reward.memberId
    )
    if (index < 0) return left('staleReward')
    const actor = this.props.members[index]
    let { player } = actor
    const { cardId, origin, source, destination } = reward
    const delivery = this.props.questRewardDelivery
    if (source.type === 'quest' && !delivery) return left('staleReward')
    const discarded: (TRewardDiscard & { space: TReceiveSpace })[] = []
    let disposition: TRewardDelivery['disposition']
    let keptSpace: TReceiveSpace | null = null
    if (action.choice === 'keep') {
      const [mainSpace, mountSpace] = rewardSpaces(destination)
      // REQ-159: cópias por carta em cada espaço; `space` ausente = principal.
      const quantities = new Map<TReceiveSpace, Map<string, number>>([
        [mainSpace, new Map()],
        [mountSpace, new Map()],
      ])
      for (const entry of action.discard) {
        const space = entry.space ?? mainSpace
        const inSpace = quantities.get(space)
        if (!inSpace || !Number.isSafeInteger(entry.copies) || entry.copies < 1)
          return left('paymentInvalid')
        const copies = (inSpace.get(entry.cardId) ?? 0) + entry.copies
        const option = reward.discardOptions.find(
          (o) => o.cardId === entry.cardId && o.space === space
        )
        // REQ-159: cópias acima do que há naquele espaço.
        if (!option || copies > option.maxCopies)
          return left('rewardDoesNotFit')
        inSpace.set(entry.cardId, copies)
      }
      for (const [space, inSpace] of quantities)
        discarded.push(
          ...[...inSpace].map(([cardId, copies]) => ({
            cardId,
            space,
            copies,
          }))
        )
      const remaining =
        (inSpace: Map<string, number>) => (id: string, count: number) => {
          const removed = Math.min(inSpace.get(id) ?? 0, count)
          inSpace.set(id, (inSpace.get(id) ?? 0) - removed)
          return count - removed
        }
      const takeSlots = (
        slots: readonly TInventorySlot[],
        inSpace: Map<string, number>
      ) =>
        slots
          .map((slot) => ({
            ...slot,
            quantity: remaining(inSpace)(slot.cardId, slot.quantity),
          }))
          .filter(({ quantity }) => quantity > 0)
      const takeFolder = (
        folder: readonly TStarterDeckEntry[],
        inSpace: Map<string, number>
      ) =>
        folder
          .map((entry) => ({
            ...entry,
            copies: remaining(inSpace)(entry.cardId, entry.copies),
          }))
          .filter(({ copies }) => copies > 0)
      const main = quantities.get(mainSpace) ?? new Map<string, number>()
      const extra = quantities.get(mountSpace) ?? new Map<string, number>()
      const mount = player.mount ?? null
      const candidate: TPlayerState =
        destination === 'inventory'
          ? {
              ...player,
              inventory: takeSlots(player.inventory, main),
              mount: mount && {
                ...mount,
                inventory: takeSlots(mount.inventory, extra),
              },
            }
          : {
              ...player,
              tcgFolder: takeFolder(player.tcgFolder, main),
              mount: mount && {
                ...mount,
                tcgFolder: takeFolder(mount.tcgFolder, extra),
              },
            }
      if ([...main.values(), ...extra.values()].some((copies) => copies !== 0))
        return left('paymentInvalid')
      const card = cards.get(cardId)
      if (
        card?.type !== 'attribute' &&
        card?.type !== 'equipment' &&
        card?.type !== 'item'
      )
        return left('paymentInvalid')
      const delivered = this.addReward(candidate, card)
      if (!delivered) return left('rewardDoesNotFit')
      player = delivered.player
      keptSpace = delivered.space
      disposition = 'kept'
    } else {
      switch (origin.type) {
        case 'rewardDeck': {
          const deck = this.rewardDecks.find(
            ({ zoneType }) => zoneType === origin.zoneType
          )
          this.updateRewardDeck(origin.zoneType, [
            ...(deck?.cards ?? []),
            cardId,
          ])
          disposition = 'returnedToDeck'
          break
        }
        case 'reserveDeck':
          disposition = 'removed'
          break
        case 'fixed':
          discarded.push({ cardId, space: destination, copies: 1 })
          disposition = 'sentToLimbo'
          break
      }
    }
    for (const entry of discarded) {
      this.addDomainEvent({
        type: 'SentToLimbo',
        memberId: actor.id,
        cardId: entry.cardId,
        quantity: entry.copies,
        from: entry.space,
        occurredAt: at,
        aggregateId: this.id,
      })
    }
    player = {
      ...player,
      lastRewardDelivery: {
        rewardId: reward.id,
        cardId,
        origin,
        disposition,
        space: keptSpace,
      },
    }
    this.props.pendingReward = null
    this.props.savedAt = at
    if (source.type === 'grandPrize') {
      this.replaceActor(index, player)
      this.props.grandPrizeRewards = this.props.grandPrizeRewards
        ?.filter(({ id }) => id !== reward.id)
        .map((pending) =>
          pending.memberId === reward.memberId
            ? {
                ...pending,
                discardOptions: this.rewardDiscardOptions(
                  player,
                  pending.destination
                ),
              }
            : pending
        )
    } else if (source.type === 'scavenge') {
      const last = player.lastScavenge
      const delivery =
        keptSpace === 'mountInventory'
          ? 'mountInventory'
          : action.choice === 'keep'
            ? 'inventory'
            : 'left'
      this.replaceActor(index, {
        ...player,
        lastScavenge:
          last?.extra?.delivery === 'pending'
            ? { ...last, extra: { cardId, delivery } }
            : {
                cardId,
                found: true,
                delivery,
                ...(last?.extra && { extra: last.extra }),
              },
      })
    } else if (source.type === 'booster') {
      this.replaceActor(index, player)
      this.openNextBoosterReward(index, source, cards, ids)
    } else if (source.type === 'combatEvent') {
      if (this.props.combatOutcome?.group) {
        this.replaceActor(index, player)
        this.recordGroupCombatReward(reward.memberId, reward.id)
      } else {
        this.finishCombatOutcome(index, player, cards, ids)
      }
    } else if (source.type === 'quest' && delivery) {
      this.deliverQuestRewards(index, player, delivery, source, cards, ids)
    } else {
      const encounter = this.eventEncounter
      if (encounter?.card && encounter.outcome) {
        const { cause, escape } = encounter.outcome
        this.eventCatalog = cards
        this.finishEvent(
          index,
          encounter,
          encounter.card,
          player,
          cause,
          escape,
          encounter.payments,
          ids,
          cards
        )
      }
    }
    return right(undefined)
  }

  /** Abre a próxima entrega pendente da fila do booster; a carta que o catálogo não tem é pulada (D-128). */
  private openNextBoosterReward(
    index: number,
    source: Extract<TPendingReward['source'], { type: 'booster' }>,
    cards: ReadonlyMap<string, TCard>,
    ids: IdGenerator | undefined
  ): void {
    const [next, ...rest] = this.props.boosterQueue?.remaining ?? []
    this.props.boosterQueue =
      rest.length > 0
        ? { boosterCardId: source.boosterCardId, remaining: rest }
        : undefined
    if (next === undefined) return
    const card = cards.get(next)
    if (
      card?.type !== 'attribute' &&
      card?.type !== 'equipment' &&
      card?.type !== 'item'
    ) {
      this.openNextBoosterReward(index, source, cards, ids)
      return
    }
    this.openReward(
      this.props.members[index].player,
      card,
      { type: 'fixed' },
      source,
      ids
    )
  }

  private applyEventOutcomeEffect(
    player: TPlayerState,
    effect: Extract<TRandomEventOutcomeStep, { type: 'effect' }>['effect'],
    cardId: string,
    effectIndex: number,
    encounterId: string,
    phase: 'success' | 'setback',
    ids: IdGenerator | undefined,
    inCombatOutcome: boolean
  ): TPlayerState {
    const activations = effect.activation
      .filter(isExecutableActivation)
      .filter(({ kind }) => !inCombatOutcome || kind !== 'heal')
    if (activations.length === 0 && inCombatOutcome) return player
    const { player: changed, limbo } = applyActivations(
      player,
      activations,
      capacitiesOf(this.props.config, player.expansions).purse
    )
    if (limbo.length) this.limboSink.push(...limbo)
    const next = reconcileHand(player, changed)
    const { mark, text } = effect
    const duration =
      effect.duration.kind === 'untilEventPhaseEnd'
        ? { kind: 'untilEventPhaseEnd' as const, phase }
        : effect.duration
    if (!isStatusDuration(duration) || mark === null) return next
    return {
      ...next,
      statuses: [
        ...next.statuses,
        {
          statusId:
            ids?.next().toValue() ?? `${encounterId}-effect-${effectIndex}`,
          effectIndex,
          sourceCardId: cardId,
          duration,
          mark,
          text,
          activation: activations,
          remaining:
            duration.kind === 'forOwnTurns'
              ? duration.turns
              : duration.kind === 'forRounds'
                ? duration.rounds
                : null,
        },
      ],
    }
  }

  get turnOrder(): readonly UniqueEntityID[] {
    return [...this.props.turnOrder]
  }

  get turn(): TPartyTurn {
    return { ...this.props.turn }
  }

  get createdAt(): Date {
    return this.props.createdAt
  }

  get revision(): number {
    return this.props.revision ?? 1
  }

  recordSavedRevision(revision: number): void {
    this.props.revision = revision
  }

  get savedAt(): Date {
    return this.props.savedAt
  }

  /**
   * Conteúdo que este save usa (REQ-39, REQ-78): a Carta de Dimensão, as zonas
   * do mapa, as dos decks de recompensas, as cartas da build, da pasta, do
   * inventário, do cofre (slots e decks, REQ-94) e dos equipamentos em uso de
   * cada jogador e as classes deles.
   */
  contentInUse(): { cardIds: string[]; playerClasses: string[] } {
    const cardIds = new Set<string>([
      this.props.dimension.dimensionCardId,
      ...this.props.dimension.map.zones.flatMap((zone) => [
        zone.zoneId,
        ...(zone.questDeck ?? []),
        ...(zone.questReferenceIds ?? []),
      ]),
      ...this.props.rewardDecks.flatMap((deck) => deck.cards),
      ...this.eventDecks.flatMap(({ cards, discard }) => [
        ...cards,
        ...discard,
      ]),
      ...this.pendingRewards.map(({ cardId }) => cardId),
      ...this.pendingRewards.flatMap(({ source }) =>
        source.type === 'quest'
          ? [source.questCardId]
          : source.type === 'grandPrize'
            ? [source.dimensionCardId]
            : []
      ),
      ...(this.props.boosterQueue?.remaining ?? []),
      ...(this.questRewardDelivery?.steps.flatMap((step) =>
        step.type === 'grantReward' || step.type === 'searchReward'
          ? [step.cardId]
          : []
      ) ?? []),
      ...this.props.config.reserveDeck.flatMap((entry) =>
        entry.type === 'card' ? [entry.cardId] : []
      ),
      ...this.marketPool.map(({ cardId }) => cardId),
      ...this.markets.flatMap(({ stock, showcase }) => [
        ...stock.map(({ cardId }) => cardId),
        ...showcase.flatMap((cardId) => (cardId === null ? [] : [cardId])),
      ]),
    ])
    const combatCard = this.combatOutcomeCard
    if (combatCard) {
      cardIds.add(combatCard.id)
      for (const step of [
        ...(combatCard.goodOutcome.steps ?? []),
        ...(combatCard.badOutcome.steps ?? []),
      ]) {
        if (step.type === 'grantReward' || step.type === 'searchReward')
          cardIds.add(step.cardId)
      }
    }
    const playerClasses = new Set<string>()
    for (const member of this.props.members) {
      const { build, tcgFolder, inventory, equipment, vault, statuses } =
        member.player
      for (const entry of [
        ...build,
        ...tcgFolder,
        ...inventory,
        ...vault.slots,
        ...vault.decks.flat(),
      ]) {
        cardIds.add(entry.cardId)
      }
      for (const cardId of Object.values(equipment)) {
        if (cardId !== null) cardIds.add(cardId)
      }
      for (const { sourceCardId } of statuses)
        if (sourceCardId !== null) cardIds.add(sourceCardId)
      for (const { playerClass } of member.player.playerClasses) {
        playerClasses.add(playerClass)
      }
    }
    return { cardIds: [...cardIds], playerClasses: [...playerClasses] }
  }

  isHost(member: PartyMember): boolean {
    return member.id.equals(this.props.hostMemberId)
  }

  /**
   * Grupo de 1 com o host, já preparado (README 10.1; REQ-16, REQ-17, REQ-31
   * a REQ-36). Primeiro os dados do pedido (problemas na ordem `name`,
   * `characterName`, `playerClass`, `techniqueAttribute`, `avatarId`, `build`, `members`), depois a dimensão. Os ids só
   * são gerados quando tudo é válido. Sorteios na ordem: mapa, deck de cada
   * membro, ordem dos jogadores e, por último, os decks de recompensas
   * (REQ-89, D-87: não mudam os anteriores).
   */
  static create(
    input: TCreatePartyInput,
    ids: IdGenerator
  ): Either<TCreatePartyFailure, Party> {
    const issues: TPartyIssue[] = []
    const name = checkName('name', input.name, PARTY_NAME_MAX_LENGTH, issues)
    const characterName = checkName(
      'characterName',
      input.characterName,
      CHARACTER_NAME_MAX_LENGTH,
      issues
    )
    const classDefinition = checkPlayerClass(input, issues)
    const techniqueAttribute = checkTechnique(input, classDefinition, issues)
    let avatarId: string | null = null
    if (input.avatarId !== undefined) {
      if (typeof input.avatarId !== 'string') {
        issues.push({ field: 'avatarId', reason: 'notString' })
      } else if (!(input.avatarIds ?? []).includes(input.avatarId)) {
        issues.push({ field: 'avatarId', reason: 'unknownAvatar' })
      } else {
        avatarId = input.avatarId
      }
    }
    const starterBuild = checkBuild(input, classDefinition, issues)
    const helperCount =
      input.aiHelperCount === undefined ? 0 : input.aiHelperCount
    if (typeof helperCount !== 'number' || !Number.isInteger(helperCount)) {
      issues.push({ field: 'aiHelperCount', reason: 'notInteger' })
    } else if (helperCount < 0) {
      issues.push({ field: 'aiHelperCount', reason: 'outOfRange' })
    } else if (helperCount + 1 < input.config.minPlayers) {
      issues.push({ field: 'aiHelperCount', reason: 'belowMinPlayers' })
    } else if (helperCount + 1 > input.config.maxPlayers) {
      issues.push({ field: 'aiHelperCount', reason: 'aboveMaxPlayers' })
    }

    if (
      issues.length > 0 ||
      typeof helperCount !== 'number' ||
      name === null ||
      characterName === null ||
      classDefinition === null
    ) {
      return left({ type: 'invalid', issues })
    }

    return Party.assemble(
      input,
      name,
      {
        characterName,
        classDefinition,
        techniqueAttribute,
        avatarId,
        starterBuild,
      },
      helperCount,
      input.helperClasses?.length
        ? input.helperClasses
        : [{ classDefinition, attributeCards: input.attributeCards }],
      ids
    )
  }

  /**
   * Campanha só de ajudantes de IA, para a simulação do laboratório
   * (REQ-197, D-160). Mesma preparação e ordem de sorteios de `create`, sem
   * o humano: nenhum membro é o host (`hostMemberId` = id do grupo), então o
   * avanço nunca espera decisão humana. Nunca é gravada.
   */
  static createAiSimulation(
    input: Omit<
      TCreatePartyInput,
      | 'name'
      | 'characterName'
      | 'playerClass'
      | 'classDefinition'
      | 'attributeCards'
      | 'aiHelperCount'
      | 'helperClasses'
    > & {
      aiCount: number
      helperClasses: NonNullable<TCreatePartyInput['helperClasses']>
    },
    ids: IdGenerator
  ): Either<Extract<TCreatePartyFailure, { type: 'dimensionInvalid' }>, Party> {
    return Party.assemble(
      input,
      'Simulação',
      null,
      input.aiCount,
      input.helperClasses,
      ids
    )
  }

  private static assemble(
    input: Pick<
      TCreatePartyInput,
      | 'dimension'
      | 'zones'
      | 'dimensionCards'
      | 'marketCandidates'
      | 'config'
      | 'rngState'
      | 'now'
    > &
      Partial<Pick<TCreatePartyInput, 'attributeCards' | 'galleryAvatarIds'>>,
    name: string,
    human: {
      characterName: string
      classDefinition: TClassDefinition
      techniqueAttribute: TAttribute | undefined
      avatarId: string | null
      /** A build escolhida e validada (REQ-232); `null` = o `starterDeck`. */
      starterBuild: {
        entries: readonly TBuildEntry[]
        attributeCards: readonly TAttributeCard[]
      } | null
    } | null,
    helperCount: number,
    helperClasses: NonNullable<TCreatePartyInput['helperClasses']>,
    ids: IdGenerator
  ): Either<Extract<TCreatePartyFailure, { type: 'dimensionInvalid' }>, Party> {
    const { dimension, zones } = input
    const problems = checkDimensionComposition({
      dimension,
      zones,
      cards: input.dimensionCards,
    })
    if (dimension === null || problems.length > 0) {
      return left({
        type: 'dimensionInvalid',
        dimensionCardId: dimension?.id ?? null,
        problems,
      })
    }

    const rng = SeededRng.fromState(input.rngState)
    const prepared = prepareDimensionMap(
      dimension,
      input.dimensionCards ?? [],
      input.config,
      rng,
      zones
    )
    if (prepared.isLeft()) return left(prepared.value)
    const { startingCityZoneId, map, mapWithQuestDecks } = prepared.value

    const partyId = ids.next()
    const host =
      human &&
      PartyMember.create(
        {
          characterName: human.characterName,
          kind: 'human',
          avatarId: human.avatarId,
          player: {
            ...createStartingPlayer({
              config: input.config,
              classDefinition: human.classDefinition,
              attributeCards:
                human.starterBuild?.attributeCards ??
                input.attributeCards ??
                [],
              starterDeck: human.starterBuild?.entries,
              startingCityZoneId,
              rng,
            }),
            ...(human.techniqueAttribute && {
              techniqueAttribute: human.techniqueAttribute,
            }),
          },
        },
        ids.next()
      )
    const members = host ? [host] : []
    for (let index = 0; index < helperCount; index++) {
      const starter = helperClasses[rng.nextInt(0, helperClasses.length - 1)]
      members.push(
        PartyMember.create(
          {
            characterName: `Ajudante ${index + 1}`,
            kind: 'aiHelper',
            avatarId: helperAvatarId(
              starter.classDefinition.playerClass,
              input.galleryAvatarIds ?? []
            ),
            player: createStartingPlayer({
              config: input.config,
              ...starter,
              startingCityZoneId,
              rng,
            }),
          },
          ids.next()
        )
      )
    }
    const turnOrder = rollTurnOrder(
      members.map((member) => member.id),
      rng
    )
    const rewardDecks = assembleRewardDecks(dimension.rewardDecks, rng)
    const marketState = drawMarkets(
      marketZonesOf(
        map.zones.map(({ zoneId }) => zoneId),
        zones
      ),
      input.marketCandidates ?? [],
      input.config,
      rng
    )

    const party = new Party(
      {
        name,
        members,
        hostMemberId: host?.id ?? partyId,
        status: 'idle',
        config: deepFreeze(structuredClone(input.config)),
        rngState: rng.state(),
        dimension: {
          dimensionCardId: dimension.id,
          commercialCollectionIds: commercialCollectionsOf(dimension),
          startingCityZoneId,
          map: mapWithQuestDecks,
        },
        rewardDecks,
        markets: marketState.markets,
        marketPool: marketState.pool,
        turnOrder,
        turn: {
          round: 1,
          memberId: turnOrder[0],
          actionPoints: input.config.actionPointsPerTurn,
        },
        createdAt: input.now,
        savedAt: input.now,
      },
      partyId
    )
    const at = { occurredAt: input.now, aggregateId: partyId }
    party.addDomainEvent({ type: 'PartyCreated', ...at })
    party.addDomainEvent({ type: 'MapAssembled', ...at })
    for (const member of members) {
      party.addDomainEvent({
        type: 'StarterDeckGiven',
        memberId: member.id,
        ...at,
      })
    }
    party.addDomainEvent({ type: 'TurnOrderDecided', ...at })
    party.addDomainEvent({ type: 'PlayersArrived', ...at })
    party.addDomainEvent({
      type: 'TurnStarted',
      memberId: turnOrder[0],
      round: 1,
      ...at,
    })
    return right(party)
  }

  /** Reconstrói um save gravado (repositórios, factories). Não registra eventos. */
  static restore(props: TPartyProps, id: UniqueEntityID): Party {
    return new Party(
      {
        ...props,
        members: [...props.members],
        config: deepFreeze(structuredClone(props.config)),
        rewardDecks: props.rewardDecks.map((deck) => ({
          zoneType: deck.zoneType,
          cards: [...deck.cards],
        })),
        turnOrder: [...props.turnOrder],
      },
      id
    )
  }

  /**
   * Continuar (REQ-20). Já em sessão: nada muda (D-29). Devolve se mudou,
   * para o caso de uso só gravar quando há mudança.
   */
  startSession(at: Date): boolean {
    switch (this.props.status) {
      case 'inSession':
      case 'frozen':
        return false
      case 'idle':
        this.props.status = 'inSession'
        this.props.savedAt = at
        this.addDomainEvent({
          type: 'SessionStarted',
          occurredAt: at,
          aggregateId: this.id,
        })
        return true
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }
  }

  /** Encerrar sessão (REQ-21). Fora de sessão é rejeitado e nada muda. */
  endSession(at: Date): Either<'sessionNotActive' | 'combatInProgress', void> {
    if (
      this.props.combat ||
      this.props.combatRecruitment ||
      this.props.pendingTriggeredEffects?.continuation?.type === 'combatEntry'
    )
      return left('combatInProgress')
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        this.props.status = 'idle'
        if (this.props.playTime)
          this.props.playTime = settlePlayTime(this.props.playTime, at)
        this.props.savedAt = at
        this.addDomainEvent({
          type: 'SessionEnded',
          occurredAt: at,
          aggregateId: this.id,
        })
        return right(undefined)
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }
  }

  /**
   * Movimentar (README 12.2; REQ-51 a REQ-53, REQ-56). Quem age é o membro da
   * vez (D-63) e o gasto é 1 ponto de ação. Ordem das recusas: fora de sessão,
   * zona fora do mapa, sem pontos, zona sem travessia (inclusive a própria).
   * Recusado, nada muda. O RNG não é usado.
   */
  move(
    zoneId: string,
    at: Date,
    viaZoneId?: string,
    origin?: TCard
  ): Either<
    | 'sessionNotActive'
    | 'zoneNotInMap'
    | 'viaZoneNotInMap'
    | 'noActionPoints'
    | 'noMount'
    | 'notConnected'
    | TPaymentRestricted,
    void
  > {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    const { map } = this.props.dimension
    if (!map.zones.some((zone) => zone.zoneId === zoneId)) {
      return left('zoneNotInMap')
    }
    if (
      viaZoneId !== undefined &&
      !map.zones.some((zone) => zone.zoneId === viaZoneId)
    ) {
      return left('viaZoneNotInMap')
    }

    if (this.props.turn.actionPoints < 1) {
      return left('noActionPoints')
    }

    const index = this.props.members.findIndex((member) =>
      member.id.equals(this.props.turn.memberId)
    )
    const actor = this.props.members[index]
    const fromZoneId = actor.player.zoneId
    const withMount = actor.player.mount !== null
    if (viaZoneId !== undefined && !withMount) return left('noMount')
    const route = moveRoutes(map, fromZoneId, withMount).find(
      (candidate) => candidate.zoneId === zoneId
    )
    if (!route) return left('notConnected')
    // D-145: sem via, a 1 travessia é movimento simples; só a 2, o primeiro meio por id.
    let via: string | null
    if (viaZoneId !== undefined) {
      if (!route.via.includes(viaZoneId)) return left('notConnected')
      via = viaZoneId
    } else {
      via = route.direct ? null : route.via[0]
    }

    const cards = new Map(origin ? [[origin.id, origin]] : [])
    if (
      paymentRestrictionsOf(actor.player, cards).costKinds.includes(
        'actionPoints'
      )
    ) {
      return left({
        reason: 'paymentRestricted',
        costKinds: ['actionPoints'],
        attributes: [],
      })
    }

    this.props.turn = {
      ...this.props.turn,
      actionPoints: this.props.turn.actionPoints - 1,
    }
    this.replaceActor(index, { ...actor.player, zoneId })
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'PlayerMoved',
      memberId: actor.id,
      fromZoneId,
      toZoneId: zoneId,
      viaZoneId: via,
      occurredAt: at,
      aggregateId: this.id,
    })
    this.props.members[index] = this.updateStatuses(
      this.props.members[index],
      (status) =>
        status.duration.kind === 'untilLeaveZone' ||
        status.duration.kind === 'whileInThisZone'
          ? null
          : status,
      at
    )
    return right(undefined)
  }

  get canResumeLegacyKnockout(): boolean {
    const member = this.props.members[this.actorIndex()]
    const result = this.props.lastCombatResult
    return (
      member.player.down === true &&
      member.player.health === 0 &&
      result?.playerDown === true &&
      result.memberId === member.id.toString() &&
      !this.props.combat &&
      !this.props.combatOutcome &&
      !this.eventEncounter &&
      !this.triggeredEffectChoice &&
      !this.pendingRewards.length
    )
  }

  resumeLegacyKnockout(
    at: Date,
    cards: ReadonlyMap<string, TCard>,
    ids: IdGenerator
  ): boolean {
    if (!this.canResumeLegacyKnockout) return false
    this.respawn(
      this.actorIndex(),
      at,
      cards,
      this.props.lastCombatResult!.combatId,
      ids
    )
    return true
  }

  completeKnockout(ids?: IdGenerator, rewardCombatId?: string): void {
    if (
      this.props.combat ||
      this.triggeredEffectChoice ||
      this.pendingRewards.length
    )
      return

    const index = this.actorIndex()
    let player = this.props.members[index].player
    if (player.health !== 0) return
    const encounter = this.eventEncounter
    if (encounter?.phase === 'encounter' && encounter.card) {
      this.finishEvent(
        index,
        encounter,
        encounter.card,
        { ...player, down: true },
        'gaveUp',
        null,
        encounter.payments,
        ids,
        this.eventCatalog
      )
      if (this.pendingRewards.length) return
      player = this.props.members[index].player
    } else if (encounter?.phase === 'anticipation') {
      if (this.questAttempt?.encounterId === encounter.id) {
        player = this.recordQuestOutcome(
          player,
          encounter.id,
          false,
          null,
          this.eventCatalog
        )
        this.replaceActor(index, player)
        this.props.questAttempt = undefined
      }
      this.props.eventEncounter = null
    }

    const ended = this.updates.find((update) => update.type === 'combatEnded')
    this.respawn(
      index,
      this.savedAt,
      this.eventCatalog,
      rewardCombatId ?? ended?.combatId ?? null,
      ids
    )
  }

  private respawn(
    index: number,
    at: Date,
    cards: ReadonlyMap<string, TCard>,
    combatId: string | null,
    ids?: IdGenerator,
    advanceTurn = true
  ): void {
    let player = this.props.members[index].player
    const config = this.config
    const solo = this.turnOrder.length === 1
    const roundAtKnockout = this.turn.round
    const equipped = EQUIPMENT_SLOTS.flatMap((slot) => {
      const card = this.equippedCard(player, slot, cards)
      return card ? [card] : []
    })
    const inactiveSources = new Set(
      equipped
        .filter(
          (card) =>
            !equipmentWorks(card, player.peak) ||
            player.brokenEquipment?.includes(card.slot)
        )
        .map(({ id }) => id)
    )
    const protectsPeak = (effect: {
      activation: readonly { kind: string }[]
    }) => effect.activation.some(({ kind }) => kind === 'keepPeakOnKnockout')
    const peakProtected =
      player.statuses.some(
        (status) =>
          (status.sourceCardId === null ||
            !inactiveSources.has(status.sourceCardId)) &&
          protectsPeak(status)
      ) ||
      [
        ...equipped.filter(({ id }) => !inactiveSources.has(id)),
        ...activeSpecializations(player.specializations),
      ].some(({ effects }) =>
        effects.some(
          (effect) =>
            effect.trigger === null &&
            effect.cost.length === 0 &&
            effect.duration.kind === 'whileSourceActive' &&
            protectsPeak(effect)
        )
      )
    this.props.members[index] = this.updateStatuses(
      this.props.members[index],
      // REQ-241: todo nocaute encerra os buffs; `peakProtected` já foi lido acima (D-197).
      (status) =>
        status.duration.kind === 'untilKnockout' || status.mark === 'buff'
          ? null
          : status,
      at
    )
    player = this.props.members[index].player

    const peakLoss =
      peakProtected || player.peak === 0 || config.knockoutPeakLossPercent === 0
        ? 0
        : Math.max(
            1,
            Math.floor((player.peak * config.knockoutPeakLossPercent) / 100)
          )
    const peak = Math.max(0, player.peak - peakLoss)
    const maxHealth = maxHealthOf({ ...player, peak })
    const vigor = Math.min(
      player.vigor,
      Math.floor((peak * config.knockoutVigorCapPercent) / 100)
    )
    const health = Math.max(
      1,
      Math.floor((maxHealth * config.knockoutHealthPercent) / 100)
    )
    const purseGoldLost = solo
      ? Math.floor((player.gold * config.soloKnockoutGoldLossPercent) / 100)
      : 0
    const respawnZoneId = player.respawnZoneId
    this.replaceActor(index, {
      ...player,
      down: false,
      skipNextTurn: !solo,
      zoneId: respawnZoneId,
      peak,
      vigor,
      health,
      gold: player.gold - purseGoldLost,
    })
    this.addDomainEvent({
      type: 'MemberKnockedOut',
      memberId: this.props.members[index].id,
      round: roundAtKnockout,
      occurredAt: at,
      aggregateId: this.id,
    })
    if (respawnZoneId !== player.zoneId) {
      this.props.members[index] = this.updateStatuses(
        this.props.members[index],
        (status) =>
          status.duration.kind === 'whileInThisZone' ||
          status.duration.kind === 'untilLeaveZone'
            ? null
            : status,
        at
      )
    }
    if (advanceTurn) this.advancePlayableTurn(at)
    if (solo && advanceTurn)
      for (let round = 0; round < config.soloKnockoutWaitRounds; round++)
        this.advancePlayableTurn(at)
    const member = this.props.members[index]
    this.replaceActor(index, {
      ...member.player,
      lastKnockout: {
        id:
          ids?.next().toValue() ??
          `${member.id.toString()}-knockout-${roundAtKnockout}`,
        combatId,
        respawnZoneId,
        healthRestored: health,
        peakLost: player.peak - peak,
        vigorLost: player.vigor - vigor,
        purseGoldLost,
        roundAtKnockout,
        roundAfterRespawn: this.turn.round,
      },
    })
  }

  /** Motivo do estado do grupo ou do combate que impede a Técnica do membro (REQ-332). */
  private techniqueStateBlock(member: PartyMember): string | null {
    if (member.kind === 'aiHelper') return 'Ajudantes não usam a Técnica.'
    if (this.status === 'frozen') return 'A dimensão já foi concluída.'
    if (this.status !== 'inSession') return 'A sessão está encerrada.'
    if (
      this.pendingTrade ||
      this.choosing ||
      this.props.combatRecruitment ||
      this.pendingRewards.length ||
      this.eventEncounter?.outcome ||
      this.questRewardDelivery
    )
      return 'Resolva antes a escolha pendente.'
    const battle = this.props.combat
    const memberId = member.id.toString()
    const fighting =
      battle &&
      (battle.group
        ? battle.group.participants.some((one) => one.memberId === memberId)
        : battle.memberId === memberId)
    if (!fighting)
      return member.id.equals(this.turn.memberId) ? null : 'Só na sua vez.'
    const index = this.combatActorIndex(battle)
    const state = this.focusCombat(battle, index)
    if (combatIsTerminal(state, this.props.members[index].player.health))
      return 'O combate já acabou.'
    if (battle.turn.actorId !== memberId) return 'Só no seu turno.'
    return battle.turn.phase === 'prepare'
      ? null
      : UNAVAILABLE_REASONS.preparationOver
  }

  /** As Técnicas das classes do membro (README 8.9; REQ-321). */
  classTechniques(
    member: PartyMember,
    cards: ReadonlyMap<string, TCard>,
    classes: readonly TClassDefinition[]
  ): TClassTechnique[] {
    return classTechniquesOf(
      member.player,
      this.techniqueStateBlock(member),
      this.config,
      cards,
      classes
    )
  }

  /**
   * Usar a Técnica do host (README 8.9; REQ-322, REQ-323, REQ-333). Não gasta
   * ponto nem altera o encontro ou o turno de combate em andamento.
   */
  useClassTechnique(
    action: TClassTechniqueIntent | TCombatTechniqueAction,
    cards: ReadonlyMap<string, TCard>,
    classes: readonly TClassDefinition[],
    at: Date
  ): Either<TClassTechniqueRefusal, void> {
    if (this.status !== 'inSession') return left('sessionNotActive')
    const battle = this.props.combat
    if ('combatId' in action) {
      if (battle?.id !== action.combatId) return left('staleCombat')
      if (battle.turn.id !== action.turnId) return left('staleCombatTurn')
    } else if (battle) return left('techniqueUnavailable')
    const index = this.members.findIndex((entry) => this.isHost(entry))
    const member = this.members[index]
    if (!member || this.techniqueStateBlock(member) !== null)
      return left('techniqueUnavailable')
    const applied = applyClassTechnique(
      member.player,
      action.playerClass,
      action.discardCopyIds,
      this.config,
      cards,
      classes,
      this.props.rngState
    )
    if (applied.isLeft()) return left(applied.value)
    const { player, rngState, ...used } = applied.value
    this.replaceActor(index, player)
    this.props.rngState = rngState
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'ClassTechniqueUsed',
      memberId: member.id,
      playerClass: action.playerClass,
      ...used,
      occurredAt: at,
      aggregateId: this.id,
    })
    return right(undefined)
  }

  /**
   * Encerrar a vez (README 11.1, 2.1; REQ-57). Passa ao membro seguinte de
   * `turnOrder` com os pontos cheios; do último para o primeiro a rodada sobe.
   * Aceito com qualquer quantidade de pontos (K2). O RNG não é usado.
   */
  endTurn(at: Date): Either<'sessionNotActive', void> {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    this.advancePlayableTurn(at)
    return right(undefined)
  }

  private advancePlayableTurn(at: Date): void {
    let skipped = this.advanceTurn(at)
    while (skipped) skipped = this.advanceTurn(at)
  }

  private advanceTurn(at: Date): boolean {
    this.props.automaticTradeAttempted = undefined
    const ended = this.props.turn
    const position = this.props.turnOrder.findIndex((id) =>
      id.equals(ended.memberId)
    )
    const nextPosition = (position + 1) % this.props.turnOrder.length
    const round = nextPosition === 0 ? ended.round + 1 : ended.round
    const memberId = this.props.turnOrder[nextPosition]
    const nextIndex = this.props.members.findIndex((member) =>
      member.id.equals(memberId)
    )
    const nextPlayer = this.props.members[nextIndex].player
    const skip = this.turnOrder.length > 1 && nextPlayer.skipNextTurn === true
    if (nextPlayer.abilityUsage) {
      this.replaceActor(nextIndex, {
        ...nextPlayer,
        abilityUsage: Object.fromEntries(
          Object.entries(nextPlayer.abilityUsage)
            .filter(([, value]) => value.cooldown > 1)
            .map(([key, value]) => [
              key,
              { uses: 0, cooldown: value.cooldown - 1 },
            ])
        ),
      })
    }
    const debt = nextPlayer.nextTurnActionPointDebt ?? 0
    if (debt > 0 || skip)
      this.replaceActor(nextIndex, {
        ...this.props.members[nextIndex].player,
        nextTurnActionPointDebt: 0,
        ...(skip && { skipNextTurn: false }),
      })
    if (nextPlayer.classTechniquesUsed)
      this.replaceActor(nextIndex, {
        ...this.props.members[nextIndex].player,
        classTechniquesUsed: undefined,
      })

    this.props.turn = {
      round,
      memberId,
      actionPoints: skip
        ? 0
        : Math.max(0, this.props.config.actionPointsPerTurn - debt),
    }
    this.props.savedAt = at
    const base = { occurredAt: at, aggregateId: this.id }
    this.addDomainEvent({
      type: 'TurnEnded',
      memberId: ended.memberId,
      round: ended.round,
      ...base,
    })
    this.addDomainEvent({ type: 'TurnStarted', memberId, round, ...base })
    const roundEnded = round !== ended.round
    if (roundEnded) this.decayMarkets()
    this.props.members = this.props.members.map((member) => {
      const ownTurnEnded = member.id.equals(ended.memberId)
      const ownTurnStarted = member.id.equals(memberId)
      if (!roundEnded && !ownTurnEnded && !ownTurnStarted) return member
      return this.updateStatuses(
        member,
        (status) =>
          statusAfterTurn(status, { ownTurnEnded, ownTurnStarted, roundEnded }),
        at
      )
    })
    return skip
  }

  /** Decaimento dos singles no fim da rodada (README 24.4; REQ-139). Sem singles, não usa o RNG. */
  private decayMarkets(): void {
    if (!this.hasSinglesMarkets) return
    const rng = SeededRng.fromState(this.props.rngState)
    const next = decayMarkets(
      { markets: this.markets, pool: this.marketPool },
      this.marketCandidates,
      this.props.config,
      rng
    )
    this.props.markets = next.markets
    this.props.marketPool = next.pool
    this.props.rngState = rng.state()
  }

  /**
   * Recuperar (README 12.2, 12.5, 7.3 item 6; REQ-63). Quem age é o membro da
   * vez (D-63); gasta 1 ponto. Vida e Vigor sobem a porcentagem da config (no
   * mínimo 1) sem passar de `maxHealth` e do Pico. `shuffleHand` e
   * `shuffleDiscard` juntam as cartas ao deck (o deck primeiro) e o embaralham
   * com o RNG; `drawToHand` não usa o RNG. Aceito mesmo sem efeito.
   */
  recover(
    option: TRecoverOption,
    at: Date,
    zone?: TCard
  ): Either<'sessionNotActive' | 'noActionPoints' | TPaymentRestricted, void> {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    if (this.props.turn.actionPoints < 1) {
      return left('noActionPoints')
    }

    const { config } = this.props
    const index = this.actorIndex()
    const actor = this.props.members[index]
    const { player } = actor

    const restricted = restrictedDebit(
      player,
      new Map(zone ? [[zone.id, zone]] : []),
      'actionPoints'
    )
    if (restricted) return left(restricted)

    const maxHealth = maxHealthOf(player)
    const health = Math.min(
      maxHealth,
      player.health +
        Math.max(1, Math.floor((maxHealth * config.recoverHealthPercent) / 100))
    )
    const vigor = Math.min(
      player.peak,
      player.vigor +
        Math.max(
          1,
          Math.floor((player.peak * config.recoverVigorPercent) / 100)
        )
    )

    let { deck, hand, discard } = player
    let cardsDrawn = 0
    switch (option) {
      case 'none':
        break
      case 'drawToHand': {
        cardsDrawn = Math.min(
          Math.max(0, config.recoverHandSize - hand.length),
          deck.length
        )
        hand = [...hand, ...deck.slice(0, cardsDrawn)]
        deck = deck.slice(cardsDrawn)
        break
      }
      case 'shuffleHand': {
        const rng = SeededRng.fromState(this.props.rngState)
        deck = shuffle([...deck, ...hand], rng)
        hand = []
        this.props.rngState = rng.state()
        break
      }
      case 'shuffleDiscard': {
        const rng = SeededRng.fromState(this.props.rngState)
        deck = shuffle([...deck, ...discard], rng)
        discard = []
        this.props.rngState = rng.state()
        break
      }
      default: {
        const _exhaustive: never = option
        return _exhaustive
      }
    }

    this.spendActionPoint()
    this.replaceActor(index, { ...player, health, vigor, deck, hand, discard })
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'PlayerRecovered',
      memberId: actor.id,
      option,
      healthRestored: health - player.health,
      vigorRestored: vigor - player.vigor,
      cardsDrawn,
      occurredAt: at,
      aggregateId: this.id,
    })
    return right(undefined)
  }

  /**
   * O que a ação de zona aceita dispara no membro da vez (REQ-381, REQ-385),
   * no estado que ela deixou. O status do mesmo efeito é renovado, não somado.
   */
  resolveZoneMoment(
    moment: TZoneMoment,
    cards: ReadonlyMap<string, TCard>,
    at: Date
  ): void {
    const index = this.actorIndex()
    const { player } = this.props.members[index]
    const zone = cards.get(player.zoneId)
    if (zone?.type !== 'zone') return
    for (const { source, effect, effectIndex } of zoneMomentEffects(
      player,
      moment,
      zone,
      cards
    )) {
      const owner = this.props.members[index].player
      if (owner.health === 0) return
      const sequence = (this.props.triggeredEffectSequence ?? 0) + 1
      this.props.triggeredEffectSequence = sequence
      const statusId = `${this.id.toString()}:zone-moment:${sequence}`
      const applied = this.applyTriggeredEffect(
        owner,
        // A cura da zona não é de quem entra (REQ-387).
        source === zone.id
          ? effect
          : boostedEffect(effect, null, passiveActivationsOf(owner, cards)),
        source,
        statusId,
        effectIndex
      )
      this.replaceActor(index, {
        ...applied,
        statuses: renewStatus(applied.statuses, statusId),
      })
      if (applied.statuses.some((status) => status.statusId === statusId))
        this.addDomainEvent({
          type: 'StatusApplied',
          memberId: this.props.members[index].id,
          statusId,
          occurredAt: at,
          aggregateId: this.id,
        })
      for (const entry of effect.activation)
        if (entry.kind === 'restoreVigorInZone')
          this.restoreVigorInZone(player.zoneId, entry.amount)
    }
  }

  private restoreVigorInZone(zoneId: string, amount: number): void {
    this.props.members.forEach(({ player }, index) => {
      if (player.zoneId === zoneId && player.health > 0)
        this.replaceActor(index, {
          ...player,
          vigor: Math.min(player.peak, player.vigor + amount),
        })
    })
  }

  /**
   * Ajustar deck (README 4.4 passos 1 a 4, 6.3, 8.2, 12.2; REQ-65, REQ-66).
   * `build` é a build nova inteira (D-68). Ordem das recusas: fora de sessão,
   * sem pontos, `notOwned`, `copyLimitExceeded`, `buildBelowMinimum`,
   * `tcgFolderFull`. `catalog` traz as cartas de atributo e as classes do
   * jogador (D-71). O deck novo é embaralhado com o RNG e o jogador compra de
   * volta a mesma quantidade de cartas que tinha na mão. Recusado, nada muda.
   */
  adjustDeck(
    build: readonly TStarterDeckEntry[],
    catalog: {
      cards: readonly TAttributeCard[]
      classes: readonly TClassDefinition[]
    },
    at: Date,
    zone?: TCard
  ): Either<TAdjustDeckRefusal, void> {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    if (this.props.turn.actionPoints < 1) {
      return left('noActionPoints')
    }

    const { config } = this.props
    const index = this.actorIndex()
    const actor = this.props.members[index]
    const { player } = actor

    // REQ-159: o conjunto disponível inclui a pasta extra.
    const mount = player.mount ?? null
    const extraFolder = mount?.tcgFolder ?? []
    const standardIds = new Set(
      catalog.cards
        .filter((card) => classifyAttributeArt(card) === 'standard')
        .map(({ id }) => id)
    )
    const pool = new Map<string, number>()
    for (const { cardId, copies } of [
      ...player.build,
      ...player.tcgFolder,
      ...extraFolder,
    ]) {
      pool.set(cardId, (pool.get(cardId) ?? 0) + copies)
    }

    for (const { cardId, copies } of build) {
      if (!standardIds.has(cardId) && copies > (pool.get(cardId) ?? 0)) {
        return left({ reason: 'notOwned', cardId })
      }
    }
    for (const { cardId, copies } of build) {
      const card = catalog.cards.find((c) => c.id === cardId)
      if (
        card &&
        card.attributeKind !== 'basic' &&
        copies > config.maxCopiesPerCard
      ) {
        return left({ reason: 'copyLimitExceeded', cardId })
      }
    }

    const buildSize = build.reduce((sum, { copies }) => sum + copies, 0)
    if (buildSize < config.minDeckSize) {
      return left('buildBelowMinimum')
    }

    const spaces = adjustFolders({
      oldBuild: player.build.filter(({ cardId }) => !standardIds.has(cardId)),
      tcgFolder: player.tcgFolder,
      mountTcgFolder: mount === null ? null : extraFolder,
      newBuild: build.filter(({ cardId }) => !standardIds.has(cardId)),
      capacities: receiveCapacitiesOf(config, player.expansions),
    })
    if (spaces === null) return left('tcgFolderFull')
    const restricted = restrictedDebit(
      player,
      new Map(zone ? [[zone.id, zone]] : []),
      'actionPoints'
    )
    if (restricted) return left(restricted)
    const { tcgFolder } = spaces

    const newBuild = sortedByCardId(
      build.map(({ cardId, copies }) => ({ cardId, copies }))
    )
    const rng = SeededRng.fromState(this.props.rngState)
    const rebuilt = rebuildPlayerDeck(player, newBuild, catalog, config, rng)

    this.props.rngState = rng.state()
    this.spendActionPoint()
    this.replaceActor(index, {
      ...player,
      ...rebuilt,
      build: newBuild,
      tcgFolder,
      ...(mount !== null && {
        mount: { ...mount, tcgFolder: spaces.mountTcgFolder ?? [] },
      }),
    })
    this.props.savedAt = at
    this.addDeckEvents(actor.id, player, rebuilt, buildSize, at)
    return right(undefined)
  }

  /**
   * Usar cofre (README 6.4, 6.5, 12.2; REQ-84 a REQ-88; D-82). Quem age é o
   * membro da vez; gasta 1 ponto. `catalog.zoneActions` são as ações da zona
   * atual; `cards` as cartas que as operações, o cofre, a build e a pasta
   * citam; `classes`, as do jogador. Ordem das recusas: fora de sessão, sem
   * pontos, zona sem `useVault`, a primeira operação que falha (simulando em
   * ordem, com `operationIndex`). Recusado, nada muda. Com `swapBuild` ou
   * `editBuild` no lote, no fim acontecem uma vez os passos de 4.4 (RNG); sem
   * eles o RNG não é usado. Eventos: `VaultUsed`, `SentToLimbo` por
   * Descartar, e `DeckAdjusted`/`DeckLockChanged` se a build mudou.
   */
  useVault(
    operations: readonly TVaultOperation[],
    catalog: {
      cards: readonly TCard[]
      classes: readonly TClassDefinition[]
      zoneActions: readonly TZoneAction[]
      zone?: TCard | null
    },
    at: Date
  ): Either<TUseVaultRefusal, void> {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    if (this.props.turn.actionPoints < 1) {
      return left('noActionPoints')
    }
    if (!catalog.zoneActions.includes('useVault')) {
      return left('zoneActionUnavailable')
    }

    const { config } = this.props
    const index = this.actorIndex()
    const actor = this.props.members[index]
    const rng = SeededRng.fromState(this.props.rngState)
    const applied = applyVaultOperations({
      player: actor.player,
      config,
      cards: catalog.cards,
      operations,
      rng,
    })
    if (applied.isLeft()) return left(applied.value)
    const restricted = restrictedDebit(
      actor.player,
      new Map(catalog.zone ? [[catalog.zone.id, catalog.zone]] : []),
      'actionPoints'
    )
    if (restricted) return left(restricted)
    const { limbo, buildChanged, lastBoosterOpening } = applied.value
    const changed =
      lastBoosterOpening === null
        ? applied.value.player
        : { ...applied.value.player, lastBoosterOpening }

    let next = changed
    let rebuilt: ReturnType<typeof rebuildPlayerDeck> | null = null
    if (buildChanged) {
      rebuilt = rebuildPlayerDeck(changed, changed.build, catalog, config, rng)
      next = { ...changed, ...rebuilt }
    }
    this.props.rngState = rng.state()

    this.spendActionPoint()
    this.replaceActor(index, next)
    this.props.savedAt = at
    const base = { memberId: actor.id, occurredAt: at, aggregateId: this.id }
    this.addDomainEvent({
      type: 'VaultUsed',
      operationCount: operations.length,
      ...base,
    })
    for (const { cardId, quantity } of limbo) {
      this.addDomainEvent({
        type: 'SentToLimbo',
        cardId,
        quantity,
        from: 'vault',
        ...base,
      })
    }
    if (rebuilt !== null) {
      const buildSize = changed.build.reduce((sum, e) => sum + e.copies, 0)
      this.addDeckEvents(actor.id, actor.player, rebuilt, buildSize, at)
    }
    return right(undefined)
  }

  /**
   * Ir ao Mercado (README 12.2, 24; REQ-140 a REQ-142; D-118, D-119). Quem age
   * é o membro da vez; gasta 1 ponto. `catalog.zone` é a carta da zona atual;
   * `cards` as que as operações, o estoque, as vitrines e o jogador citam;
   * `collectionId` a coleção vigente (boosters, D-116). Ordem das recusas: fora
   * de sessão, sem pontos, zona sem `visitMarket`, a primeira operação que falha
   * (simulando em ordem, com `operationIndex`). Recusado, nada muda: nem ponto,
   * ouro, cartas, vitrine ou RNG. Aceito: grava `lastMarketVisit` e registra
   * `MarketVisited`.
   */
  visitMarket(
    operations: readonly TMarketOperation[],
    catalog: {
      zone: TZoneCard | null
      cards: readonly TCard[]
      collectionId: string | null
      commercialCollectionIds?: readonly string[]
    },
    at: Date
  ): Either<TVisitMarketRefusal, void> {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    if (this.props.turn.actionPoints < 1) return left('noActionPoints')
    const { zone } = catalog
    if (!zone?.zoneActions.includes('visitMarket') || !zone.market) {
      return left('zoneActionUnavailable')
    }

    const index = this.actorIndex()
    const actor = this.props.members[index]
    const rng = SeededRng.fromState(this.props.rngState)
    const applied = applyMarketOperations({
      player: actor.player,
      config: this.props.config,
      cards: new Map(catalog.cards.map((card) => [card.id, card])),
      operations,
      zoneId: zone.id,
      zoneStock: zone.market.stock,
      zoneMounts: zone.market.mounts,
      collectionId: catalog.collectionId,
      commercialCollectionIds:
        this.dimension.commercialCollectionIds ??
        catalog.commercialCollectionIds,
      state: { markets: this.markets, pool: this.marketPool },
      candidates: this.marketCandidates,
      rng,
    })
    if (applied.isLeft()) return left(applied.value)
    const { player, state, result } = applied.value
    const restricted = restrictedDebit(
      actor.player,
      new Map([[zone.id, zone]]),
      'actionPoints',
      ...(result.results.some(({ gold }) => gold < 0)
        ? ['payGold' as const]
        : [])
    )
    if (restricted) return left(restricted)

    this.props.markets = state.markets
    this.props.marketPool = state.pool
    this.props.rngState = rng.state()
    this.spendActionPoint()
    this.replaceActor(index, { ...player, lastMarketVisit: result })
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'MarketVisited',
      memberId: actor.id,
      zoneId: result.zoneId,
      results: result.results,
      goldLost: result.goldLost,
      occurredAt: at,
      aggregateId: this.id,
    })
    return right(undefined)
  }

  /**
   * Projeção do mercado para o membro da vez numa zona com mercado (REQ-140);
   * `null` para os demais, ou se a carta da zona não está em `cards`.
   * `cards` precisa trazer o estoque, as cartas da vitrine, os boosters, o
   * inventário e a pasta do membro.
   */
  describeMarket(
    member: PartyMember,
    cards: ReadonlyMap<string, TCard>
  ): TMarketView | null {
    if (!this.props.turn.memberId.equals(member.id)) return null
    const zone = cards.get(member.player.zoneId)
    if (zone?.type !== 'zone' || !zone.market) return null
    const dimension = cards.get(this.props.dimension.dimensionCardId)
    const view = describeMarket({
      config: this.props.config,
      player: member.player,
      cards,
      zoneId: zone.id,
      zoneStock: zone.market.stock,
      zoneMounts: zone.market.mounts,
      collectionId:
        dimension?.type === 'dimension' ? dimension.collectionId : null,
      commercialCollectionIds: this.dimension.commercialCollectionIds,
      state: { markets: this.markets, pool: this.marketPool },
    })
    if (!restrictedDebit(member.player, cards, 'payGold')) return view
    return {
      ...view,
      stock: view.stock.filter(({ price }) => price === 0),
      boosters: view.boosters.filter(({ price }) => price === 0),
      showcase:
        view.showcase?.map((slot) =>
          slot.offer && slot.offer.price > 0 ? { ...slot, offer: null } : slot
        ) ?? null,
      services: view.services.filter(({ price }) => price === 0),
      stable: view.stable && {
        ...view.stable,
        offers: view.stable.offers.filter(({ price }) => price === 0),
      },
    }
  }

  /**
   * Ir ao Ferreiro (README 12.2, 25; REQ-149, REQ-150, REQ-152; D-132). Quem
   * age é o membro da vez; gasta **todos** os pontos restantes. `catalog.zone`
   * é a carta da zona atual; `cards`, os equipamentos, receitas e o que as
   * receitas criam. Ordem das recusas: fora de sessão, sem pontos, zona sem
   * `visitBlacksmith`, a primeira operação que falha (conferida sem rolar, com
   * `operationIndex`). Recusado, nada muda: nem ponto, ouro, cartas ou RNG.
   * Aceito: grava `lastBlacksmithVisit` e registra `BlacksmithVisited`.
   */
  visitBlacksmith(
    operations: readonly TBlacksmithOperation[],
    catalog: { zone: TZoneCard | null; cards: readonly TCard[] },
    at: Date
  ): Either<TVisitBlacksmithRefusal, void> {
    if (this.props.status !== 'inSession') return left('sessionNotActive')
    const actionPoints = this.props.turn.actionPoints
    if (actionPoints < 1) return left('noActionPoints')
    const { zone } = catalog
    if (!zone?.zoneActions.includes('visitBlacksmith') || !zone.blacksmith) {
      return left('zoneActionUnavailable')
    }

    const index = this.actorIndex()
    const actor = this.props.members[index]
    const rng = SeededRng.fromState(this.props.rngState)
    const dice = this.challengeDice(rng)
    const applied = applyBlacksmithOperations({
      player: actor.player,
      config: this.props.config,
      cards: new Map(catalog.cards.map((card) => [card.id, card])),
      operations,
      zoneId: zone.id,
      enchantments: zone.blacksmith?.enchantments ?? [],
      actionPointsSpent: actionPoints,
      rng: dice,
    })
    if (applied.isLeft()) return left(applied.value)
    const { player, result, debits } = applied.value
    const restricted = restrictedDebit(
      actor.player,
      new Map([[zone.id, zone]]),
      'actionPoints',
      ...debits
    )
    if (restricted) return left(restricted)

    dice.commit()
    this.props.rngState = rng.state()
    this.props.turn = { ...this.props.turn, actionPoints: 0 }
    this.replaceActor(index, { ...player, lastBlacksmithVisit: result })
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'BlacksmithVisited',
      memberId: actor.id,
      source: result.source,
      zoneId: result.zoneId,
      actionPointsSpent: result.actionPointsSpent,
      results: result.results,
      occurredAt: at,
      aggregateId: this.id,
    })
    return right(undefined)
  }

  /**
   * Oficina do Artífice (README 25.5, 12.2; REQ-153; D-133, D-134). Como o
   * Ir ao Ferreiro, em qualquer zona, mas gasta **1** ponto e pode repetir.
   * Ordem das recusas: fora de sessão, sem pontos, sem Artífice ativo, a
   * primeira operação que falha. `catalog.cards` como no `visitBlacksmith`.
   */
  artificerWorkshop(
    operations: readonly TBlacksmithOperation[],
    catalog: { cards: readonly TCard[]; zone?: TZoneCard | null },
    at: Date
  ): Either<TArtificerWorkshopRefusal, void> {
    if (this.props.status !== 'inSession') return left('sessionNotActive')
    if (this.props.turn.actionPoints < 1) return left('noActionPoints')
    const index = this.actorIndex()
    const actor = this.props.members[index]
    if (!artificerActive(actor.player)) return left('artificerInactive')

    const rng = SeededRng.fromState(this.props.rngState)
    const dice = this.challengeDice(rng)
    const applied = applyBlacksmithOperations({
      player: actor.player,
      config: this.props.config,
      cards: new Map(catalog.cards.map((card) => [card.id, card])),
      operations,
      source: 'workshop',
      zoneId: actor.player.zoneId,
      enchantments: [],
      actionPointsSpent: 1,
      rng: dice,
    })
    if (applied.isLeft()) return left(applied.value)
    const { player, result, debits } = applied.value
    const restricted = restrictedDebit(
      actor.player,
      new Map(catalog.zone ? [[catalog.zone.id, catalog.zone]] : []),
      'actionPoints',
      ...debits
    )
    if (restricted) return left(restricted)

    dice.commit()
    this.props.rngState = rng.state()
    this.props.turn = {
      ...this.props.turn,
      actionPoints: this.props.turn.actionPoints - 1,
    }
    this.replaceActor(index, { ...player, lastBlacksmithVisit: result })
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'BlacksmithVisited',
      memberId: actor.id,
      source: result.source,
      zoneId: result.zoneId,
      actionPointsSpent: result.actionPointsSpent,
      results: result.results,
      occurredAt: at,
      aggregateId: this.id,
    })
    return right(undefined)
  }

  /**
   * Projeção do ferreiro para o membro da vez numa zona com ferreiro
   * (REQ-149); `null` para os demais, ou se a carta da zona não está em
   * `cards`. `cards` precisa trazer o equipamento em uso e o inventário do
   * membro, e as cartas que as receitas criam não são necessárias.
   */
  describeBlacksmith(
    member: PartyMember,
    cards: ReadonlyMap<string, TCard>
  ): TBlacksmithView | null {
    if (!this.props.turn.memberId.equals(member.id)) return null
    const zone = cards.get(member.player.zoneId)
    if (zone?.type !== 'zone') return null
    return describeBlacksmith({
      config: this.props.config,
      player: member.player,
      cards,
      zone,
    })
  }

  saveRespawnPoint(
    zone: TZoneCard | null,
    at: Date
  ): Either<
    | 'sessionNotActive'
    | 'combatInProgress'
    | 'choicePending'
    | 'playerDown'
    | 'noActionPoints'
    | 'zoneActionUnavailable'
    | TPaymentRestricted,
    void
  > {
    if (this.status !== 'inSession') return left('sessionNotActive')
    if (this.props.combat) return left('combatInProgress')
    if (this.choosing || this.pendingRewards.length || this.eventEncounter)
      return left('choicePending')
    const index = this.actorIndex()
    const player = this.props.members[index].player
    if (player.down) return left('playerDown')
    if (this.turn.actionPoints < 1) return left('noActionPoints')
    if (zone?.zoneType !== 'urban' || zone.id !== player.zoneId)
      return left('zoneActionUnavailable')
    const restricted = restrictedDebit(
      player,
      new Map([[zone.id, zone]]),
      'actionPoints'
    )
    if (restricted) return left(restricted)

    this.spendActionPoint()
    this.replaceActor(index, { ...player, respawnZoneId: player.zoneId })
    this.props.savedAt = at
    return right(undefined)
  }

  /**
   * Vasculhar (README 12.2, 12.6; REQ-90 a REQ-92, REQ-96; D-74, D-88). Quem
   * age é o membro da vez; gasta 1 ponto. `catalog.zone` é a carta da zona
   * atual e `dimension` a Carta de Dimensão do grupo (`null` se o catálogo não
   * tem); `cards`, as do inventário e as citadas pelo deck da zona. Ordem das
   * recusas: fora de sessão, sem pontos, zona sem `scavenge`,
   * `notScavengeable`, `inventoryFull` (C abriria slot novo). Recusado, nada
   * muda. Aceito: a cópia de C mais perto do topo vai ao inventário (REQ-70);
   * com ou sem achado, o deck do tipo da zona é embaralhado pelo RNG. As
   * especializações podem poupar o ponto e dar a carta do topo (REQ-393).
   */
  scavenge(
    cardId: string,
    catalog: {
      zone: TZoneCard | null
      dimension: TDimensionCard | null
      cards: readonly TCard[]
    },
    at: Date,
    ids?: IdGenerator,
    rewardsEnabled = true
  ): Either<TScavengeRefusal, void> {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    const freeKey = this.turnEffectKey('freeScavenge')
    if (this.props.turn.actionPoints < 1 && freeKey === null) {
      return left('noActionPoints')
    }
    const { zone } = catalog
    if (zone === null || !zone.zoneActions.includes('scavenge')) {
      return left('zoneActionUnavailable')
    }

    const index = this.actorIndex()
    const actor = this.props.members[index]
    const { player } = actor
    const targets = scavengeTargets({ player, ...catalog })
    const card = catalog.cards.find((c) => c.id === cardId)
    if (
      !targets.includes(cardId) ||
      (card?.type !== 'item' && card?.type !== 'equipment')
    ) {
      return left('notScavengeable')
    }
    // REQ-159: inventário e, cheio, o inventário extra.
    const tool = catalog.cards.find(
      (t) =>
        t.type === 'item' &&
        t.itemCategory === 'tool' &&
        t.toolKind === card.scavengeTool &&
        t.scavengeZoneTypes.includes(zone.zoneType) &&
        player.inventory.some((s) => s.cardId === t.id)
    )
    const inventory =
      tool?.type === 'item' && tool.breakOnScavenge
        ? removeFromInventory(player.inventory, tool.id, 1)
        : null
    const searching = inventory ? { ...player, inventory } : player
    const withCard = this.addReward(searching, card)
    if (!rewardsEnabled && withCard === null) return left('inventoryFull')
    const restricted =
      freeKey === null &&
      restrictedDebit(player, new Map([[zone.id, zone]]), 'actionPoints')
    if (restricted) return left(restricted)
    if (inventory && tool)
      this.addDomainEvent({
        type: 'SentToLimbo',
        cardId: tool.id,
        quantity: 1,
        from: 'inventory',
        memberId: actor.id,
        occurredAt: at,
        aggregateId: this.id,
      })
    const found = this.searchReward(zone.zoneType, cardId)
    const origin = { type: 'rewardDeck', zoneType: zone.zoneType } as const
    const kept = found && withCard ? withCard : null
    const extraKey = rewardsEnabled ? this.turnEffectKey('extraScavenge') : null
    if (freeKey === null) this.spendActionPoint()
    else this.registerTurnUse(freeKey)
    if (extraKey !== null) this.registerTurnUse(extraKey)
    const pending = found && withCard === null
    const { player: after, extra } =
      extraKey === null
        ? { player: kept?.player ?? searching, extra: null }
        : this.deliverExtraScavenge(
            kept?.player ?? searching,
            zone.zoneType,
            catalog.cards,
            ids,
            !pending
          )
    if (pending) this.openReward(after, card, origin, { type: 'scavenge' }, ids)

    this.replaceActor(index, {
      ...after,
      ...(rewardsEnabled && kept
        ? {
            lastRewardDelivery: {
              rewardId: this.nextRewardId(ids),
              cardId,
              origin,
              disposition: 'kept',
              space: kept.space,
            },
          }
        : {}),
      lastScavenge: rewardsEnabled
        ? {
            cardId,
            found,
            delivery: found
              ? kept
                ? kept.space === 'mountInventory'
                  ? 'mountInventory'
                  : kept.space === 'inventory'
                    ? 'inventory'
                    : 'none'
                : 'pending'
              : 'none',
            ...(extra && { extra }),
          }
        : { cardId, found },
    })
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'Scavenged',
      memberId: actor.id,
      zoneId: player.zoneId,
      cardId,
      found,
      occurredAt: at,
      aggregateId: this.id,
    })
    return right(undefined)
  }

  private turnEffectKey(kind: 'freeScavenge' | 'extraScavenge') {
    return turnEffectKey(
      this.props.members[this.actorIndex()].player.specializations,
      this.props.turn.effectUsage,
      kind
    )
  }

  private registerTurnUse(key: string): void {
    this.props.turn = {
      ...this.props.turn,
      effectUsage: registerTurnUse(this.props.turn.effectUsage, key),
    }
  }

  /**
   * A carta do topo do deck da zona (REQ-393). Sem espaço, abre a escolha; se
   * a carta procurada já vai abrir uma, volta ao fundo.
   */
  private deliverExtraScavenge(
    player: TPlayerState,
    zoneType: TPartyRewardDeck['zoneType'],
    cards: readonly TCard[],
    ids: IdGenerator | undefined,
    canOpen: boolean
  ): { player: TPlayerState; extra: TScavengeExtra | null } {
    const [cardId, ...rest] =
      this.rewardDecks.find((deck) => deck.zoneType === zoneType)?.cards ?? []
    if (cardId === undefined) return { player, extra: null }
    this.updateRewardDeck(zoneType, rest)
    const origin = { type: 'rewardDeck', zoneType } as const
    const card = cards.find(({ id }) => id === cardId)
    if (card?.type === 'mount') {
      const next = this.deliverMountReward(player, { cardId, origin }, ids)
      return {
        player: next,
        extra: { cardId, delivery: player.mount ? 'returned' : 'none' },
      }
    }
    if (
      card?.type === 'attribute' ||
      card?.type === 'item' ||
      card?.type === 'equipment'
    ) {
      const added = this.addReward(player, card)
      if (added)
        return {
          player: added.player,
          extra: {
            cardId,
            delivery:
              added.space === 'inventory' || added.space === 'mountInventory'
                ? added.space
                : 'none',
          },
        }
      if (canOpen) {
        this.openReward(player, card, origin, { type: 'scavenge' }, ids)
        return { player, extra: { cardId, delivery: 'pending' } }
      }
    }
    this.updateRewardDeck(zoneType, [...rest, cardId])
    return { player, extra: { cardId, delivery: 'returned' } }
  }

  /** `DeckAdjusted` e, para cada classe cuja trava mudou, `DeckLockChanged` (REQ-65, REQ-87). */
  private addDeckEvents(
    memberId: UniqueEntityID,
    before: TPlayerState,
    rebuilt: ReturnType<typeof rebuildPlayerDeck>,
    buildSize: number,
    at: Date
  ): void {
    const base = { occurredAt: at, aggregateId: this.id }
    this.addDomainEvent({
      type: 'DeckAdjusted',
      memberId,
      buildSize,
      handSize: rebuilt.hand.length,
      ...base,
    })
    rebuilt.playerClasses.forEach((entry, i) => {
      if (entry.deckLockMet !== before.playerClasses[i].deckLockMet) {
        this.addDomainEvent({
          type: 'DeckLockChanged',
          memberId,
          playerClass: entry.playerClass,
          deckLockMet: entry.deckLockMet,
          ...base,
        })
      }
    })
  }

  /**
   * Preparar, parte a (README 12.2, 5.1; REQ-72 a REQ-74; D-77, D-79). Quem age
   * é o membro da vez; gratuita (K2), aceita com 0 pontos. `catalog.cards`
   * traz a carta a equipar e os equipamentos em uso. Ordem das recusas: fora
   * de sessão; no `equip`, `notInInventory`, `notEquipment`,
   * `peakRequirementNotMet`, `classRestricted`, `shieldBlocked`,
   * `inventoryFull`; no `unequip`, `slotEmpty`, `inventoryFull`. Recusado,
   * nada muda. O RNG não é usado.
   */
  prepare(
    operation: Exclude<
      TPrepareOperation,
      { operation: 'useAbility' | 'useClassTechnique' }
    >,
    catalog: { cards: readonly TCard[] },
    at: Date,
    ids: IdGenerator
  ): Either<TPrepareRefusal, void>
  prepare(
    operation: Extract<
      TPrepareOperation,
      { operation: 'equip' | 'unequip' | 'openBooster' | 'transferMount' }
    >,
    catalog: { cards: readonly TCard[] },
    at: Date,
    ids?: IdGenerator
  ): Either<TPrepareRefusal, void>
  prepare(
    operation: Exclude<
      TPrepareOperation,
      { operation: 'useAbility' | 'useClassTechnique' }
    >,
    catalog: { cards: readonly TCard[] },
    at: Date,
    ids?: IdGenerator
  ): Either<TPrepareRefusal, void> {
    switch (this.props.status) {
      case 'idle':
      case 'frozen':
        return left('sessionNotActive')
      case 'inSession':
        break
      default: {
        const _exhaustive: never = this.props.status
        return _exhaustive
      }
    }

    const capacity = this.props.config.inventoryCapacity
    const index = this.actorIndex()
    const actor = this.props.members[index]
    const { player } = actor
    const base = { memberId: actor.id, occurredAt: at, aggregateId: this.id }

    switch (operation.operation) {
      case 'transferMount': {
        // REQ-160: gratuita, sem PA; recusas sem efeito.
        const card = catalog.cards.find((c) => c.id === operation.cardId)
        const moved = transferMount({
          player,
          direction: operation.direction,
          space: operation.space,
          cardId: operation.cardId,
          quantity: operation.quantity,
          ...(operation.inventorySlotIndex !== undefined && {
            inventorySlotIndex: operation.inventorySlotIndex,
          }),
          card:
            card?.type === 'equipment' ||
            card?.type === 'item' ||
            card?.type === 'attribute'
              ? card
              : null,
          capacities: receiveCapacitiesOf(this.props.config, player.expansions),
        })
        if (moved.isLeft()) return left({ reason: moved.value })
        this.replaceActor(index, moved.value)
        this.props.savedAt = at
        return right(undefined)
      }
      case 'activate': {
        if (!ids) throw new TypeError('An IdGenerator is required for activate')
        const prepared = prepareEffect(
          player,
          operation,
          catalog.cards,
          this.props.rngState,
          this.eventEncounter?.phase
        )
        if (prepared.isLeft()) return left(prepared.value)

        const { targetMemberId = actor.id.toString() } = operation
        const receiverIndex = this.props.members.findIndex(
          ({ id }) => id.toString() === targetMemberId
        )
        if (
          receiverIndex !== index &&
          !this.effectAllies(
            actor,
            { ...operation, source: 'inventory' },
            new Map(catalog.cards.map((card) => [card.id, card]))
          ).includes(targetMemberId)
        )
          return left({ reason: 'targetUnavailable' })
        const { paid, consumed } = prepared.value
        const byId = new Map(catalog.cards.map((card) => [card.id, card]))
        const effect = boostedEffect(
          prepared.value.effect,
          byId.get(operation.cardId),
          passiveActivationsOf(player, byId)
        )
        // Só depois das recusas: quem usa paga e o alvo recebe (REQ-389).
        this.replaceActor(index, prepared.value.player)
        const receiver = this.props.members[receiverIndex].player
        const {
          player: changed,
          applied,
          limbo,
        } = applyActivations(
          receiver,
          effect.activation,
          capacitiesOf(this.props.config, receiver.expansions).purse
        )
        const { cardId, effectIndex } = operation
        const { duration, mark, text } = effect
        const status: TPlayerStatus | null =
          duration.kind !== 'immediate' && mark !== null
            ? {
                statusId: ids.next().toValue(),
                sourceCardId: cardId,
                effectIndex,
                text,
                mark,
                activation: structuredClone(effect.activation),
                duration: structuredClone(duration),
                remaining:
                  duration.kind === 'forOwnTurns'
                    ? duration.turns
                    : duration.kind === 'forRounds'
                      ? duration.rounds
                      : null,
              }
            : null

        this.replaceActor(
          receiverIndex,
          status === null
            ? changed
            : {
                ...changed,
                statuses: [...changed.statuses, status],
              }
        )
        this.props.rngState = prepared.value.rngState ?? this.props.rngState
        this.props.savedAt = at
        this.addDomainEvent({
          ...base,
          type: 'EffectActivated',
          cardId,
          effectIndex,
        })
        for (const cost of paid)
          this.addDomainEvent({ ...base, type: 'EffectCostPaid', ...cost })
        for (const activation of applied)
          this.addDomainEvent({
            ...base,
            type: 'EffectActivationApplied',
            ...activation,
          })
        if (consumed)
          this.addDomainEvent({
            ...base,
            type: 'SentToLimbo',
            cardId,
            quantity: 1,
            from: 'inventory',
          })
        for (const entry of limbo)
          this.addDomainEvent({ ...base, type: 'SentToLimbo', ...entry })
        if (status)
          this.addDomainEvent({
            ...base,
            memberId: this.props.members[receiverIndex].id,
            type: 'StatusApplied',
            statusId: status.statusId,
          })
        if (changed.down) {
          this.eventCatalog = new Map(
            catalog.cards.map((card) => [card.id, card])
          )
          this.completeKnockout(ids)
        }
        return right(undefined)
      }
      case 'equip': {
        const { cardId } = operation
        const position = player.inventory.findIndex(
          (slot) => slot.cardId === cardId
        )
        if (position < 0) return left({ reason: 'notInInventory' })

        const card = catalog.cards.find((c) => c.id === cardId)
        if (!card || card.type !== 'equipment') {
          return left({ reason: 'notEquipment' })
        }
        if (
          card.peakRequirement !== null &&
          player.peak < card.peakRequirement
        ) {
          return left({ reason: 'peakRequirementNotMet' })
        }
        // 8.2: a classe conta mesmo inativa.
        // REQ-263: classe listada OU especialização listada; basta ter.
        const specializationRestriction = card.specializationRestriction ?? []
        if (
          (card.classRestriction.length > 0 ||
            specializationRestriction.length > 0) &&
          !player.playerClasses.some(({ playerClass }) =>
            card.classRestriction.includes(playerClass)
          ) &&
          !(player.specializations ?? []).some(
            ({ playerClass, specializationId }) =>
              specializationRestriction.some(
                (ref) =>
                  ref.classId === playerClass &&
                  ref.specializationId === specializationId
              )
          )
        ) {
          return left({ reason: 'classRestricted' })
        }
        const weapon = catalog.cards.find(
          (c) => c.id === player.equipment.weapon
        )
        if (
          card.slot === 'shield' &&
          weapon?.type === 'equipment' &&
          weapon.blocksShield
        ) {
          return left({ reason: 'shieldBlocked' })
        }

        const previous = player.equipment[card.slot]
        const previousState = wornStateOf(player, card.slot)
        const shield =
          card.slot === 'weapon' && card.blocksShield
            ? player.equipment.shield
            : null
        const shieldState = wornStateOf(player, 'shield')
        const incomingState = player.inventory[position].equipmentState
        const removed = player.inventory.flatMap((slot, i) =>
          i !== position
            ? [slot]
            : slot.quantity > 1
              ? [{ cardId: slot.cardId, quantity: slot.quantity - 1 }]
              : []
        )
        const withPrevious = [
          ...removed,
          ...(previous !== null ? [copySlot(previous, previousState)] : []),
        ]
        if (withPrevious.length > capacity)
          return left({ reason: 'inventoryFull' })
        // B J1: o escudo precisa de slot livre depois de E sair e da arma
        // antiga entrar; cheio, vai ao inventário extra (REQ-159).
        const mount = player.mount ?? null
        const shieldToMount =
          shield !== null &&
          withPrevious.length >= capacity &&
          mount !== null &&
          mount.inventory.length < this.props.config.mountInventorySlots
        if (
          shield !== null &&
          withPrevious.length >= capacity &&
          !shieldToMount
        )
          return left({ reason: 'inventoryFull' })
        const inventory =
          shield !== null && !shieldToMount
            ? [...withPrevious, copySlot(shield, shieldState)]
            : withPrevious

        // O estado vai com a cópia (REQ-147): sai o do que estava em uso, entra o da nova.
        const cleared =
          shield !== null ? withWornState(player, 'shield', undefined) : player
        this.replaceActor(index, {
          ...withWornState(cleared, card.slot, incomingState),
          inventory,
          ...(shieldToMount &&
            mount !== null &&
            shield !== null && {
              mount: {
                ...mount,
                inventory: [...mount.inventory, copySlot(shield, shieldState)],
              },
            }),
          equipment: {
            ...player.equipment,
            ...(shield !== null ? { shield: null } : {}),
            [card.slot]: cardId,
          },
        })
        this.props.savedAt = at
        if (previous !== null) {
          this.addDomainEvent({
            type: 'EquipmentUnequipped',
            cardId: previous,
            slot: card.slot,
            ...base,
          })
        }
        if (shield !== null) {
          this.addDomainEvent({
            type: 'EquipmentUnequipped',
            cardId: shield,
            slot: 'shield',
            ...base,
          })
        }
        this.addDomainEvent({
          type: 'EquipmentEquipped',
          cardId,
          slot: card.slot,
          ...base,
        })
        return right(undefined)
      }
      case 'openBooster': {
        const { cardId } = operation
        const position = player.inventory.findIndex(
          (entry) => entry.cardId === cardId
        )
        if (position < 0) return left({ reason: 'notInInventory' })
        const booster = catalog.cards.find((c) => c.id === cardId)
        if (!isBooster(booster)) return left({ reason: 'notBooster' })
        // REQ-159: a vaga soma a pasta e a pasta extra.
        const receiveCapacities = receiveCapacitiesOf(
          this.props.config,
          player.expansions
        )
        if (
          freeFolderCopies({
            tcgFolder: player.tcgFolder,
            mount: player.mount,
            capacities: receiveCapacities,
          }) < this.props.config.boosterCardCount
        )
          return left({ reason: 'tcgFolderFull' })

        const rng = SeededRng.fromState(this.props.rngState)
        const drawn = drawBoosterCards(
          boosterCandidatesOf(catalog.cards, booster.boosterCollectionId),
          this.props.config,
          rng
        )
        if (drawn === null) return left({ reason: 'boosterEmpty' })

        // A embalagem sai antes: o slot dela já vale para as cartas (README 6.5).
        const emptied = removeFromInventory(player.inventory, cardId, 1)
        const placed = placeBoosterInPrepare({
          player: { ...player, inventory: emptied ?? player.inventory },
          cards: catalog.cards,
          drawn,
          capacities: receiveCapacities,
        })
        const source = { type: 'booster', boosterCardId: cardId } as const
        const pendingIds = drawn.filter(
          (_, i) => placed.destinations[i] === 'pending'
        )
        const opened: TPlayerState = {
          ...placed.player,
          lastBoosterOpening: {
            boosterCardId: cardId,
            via: 'prepare',
            cards: drawn.map((drawnId, i) => ({
              cardId: drawnId,
              destination: placed.destinations[i],
            })),
          },
        }

        this.props.rngState = rng.state()
        this.props.savedAt = at
        this.replaceActor(index, opened)
        this.addDomainEvent({
          type: 'SentToLimbo',
          cardId,
          quantity: 1,
          from: 'inventory',
          ...base,
        })
        if (pendingIds.length > 0) {
          this.props.boosterQueue = {
            boosterCardId: cardId,
            remaining: pendingIds,
          }
          this.openNextBoosterReward(
            index,
            source,
            new Map(catalog.cards.map((card) => [card.id, card])),
            ids
          )
        }
        return right(undefined)
      }
      case 'unequip': {
        const { slot } = operation
        const cardId = player.equipment[slot]
        if (cardId === null) return left({ reason: 'slotEmpty' })
        if (player.inventory.length >= capacity) {
          return left({ reason: 'inventoryFull' })
        }

        this.replaceActor(index, {
          ...withWornState(player, slot, undefined),
          inventory: [
            ...player.inventory,
            copySlot(cardId, wornStateOf(player, slot)),
          ],
          equipment: { ...player.equipment, [slot]: null },
        })
        this.props.savedAt = at
        this.addDomainEvent({
          type: 'EquipmentUnequipped',
          cardId,
          slot,
          ...base,
        })
        return right(undefined)
      }
      default: {
        const _exhaustive: never = operation
        return _exhaustive
      }
    }
  }

  /**
   * Doação do laboratório (REQ-76, REQ-77; D-78). Não é ação do jogo: vale
   * com o grupo `idle`, para qualquer membro, sem gastar pontos. Carta
   * `equipment`/`item` → inventário (empilhamento de REQ-70); `attribute` →
   * pasta. Não cabe inteira → recusa e nada muda. Ouro → bolsa; o excedente é
   * perdido (5.3). O RNG não é usado.
   */
  grant(
    memberId: UniqueEntityID,
    grant: TLabGrant,
    at: Date
  ): Either<
    'memberNotFound' | 'inventoryFull' | 'tcgFolderFull' | 'mountAlreadyOwned',
    void
  > {
    const index = this.props.members.findIndex((m) => m.id.equals(memberId))
    if (index < 0) return left('memberNotFound')
    const { config } = this.props
    const { player } = this.props.members[index]

    let next: TPlayerState
    let event: TLabGrantAppliedPayload
    switch (grant.type) {
      case 'card': {
        const { card, quantity } = grant
        if (card.type === 'mount') {
          // Sem montaria, a carta vira a montaria, vazia (REQ-157). Uma por
          // vez (README 26): a 2ª cópia não caberia (D-150 e).
          if (player.mount || quantity > 1) return left('mountAlreadyOwned')
          next = {
            ...player,
            mount: { cardId: card.id, inventory: [], tcgFolder: [] },
          }
        } else if (card.type === 'item' && card.completionItem) {
          next = this.addCompletionItem(player, card.id, quantity)
        } else {
          // REQ-159: o que não cabe no inventário/pasta vai à montaria.
          const received = receiveCard(
            player,
            card,
            quantity,
            receiveCapacitiesOf(config, player.expansions)
          )
          if (received === null) {
            return left(
              card.type === 'attribute' ? 'tcgFolderFull' : 'inventoryFull'
            )
          }
          next = received.player
        }
        event = { type: 'card', cardId: card.id, quantity }
        break
      }
      case 'gold': {
        const gold = Math.min(
          capacitiesOf(config, player.expansions).purse,
          player.gold + grant.amount
        )
        const received = gold - player.gold
        next = { ...player, gold }
        event = {
          type: 'gold',
          amount: grant.amount,
          received,
          lost: grant.amount - received,
        }
        break
      }
      default: {
        const _exhaustive: never = grant
        return _exhaustive
      }
    }

    this.replaceActor(index, next)
    this.props.savedAt = at
    this.addDomainEvent({
      type: 'LabGrantApplied',
      memberId,
      grant: event,
      occurredAt: at,
      aggregateId: this.id,
    })
    return right(undefined)
  }

  /** Os outros membros que podem receber este efeito fora de combate (REQ-389). */
  effectAllies(
    member: PartyMember,
    {
      cardId,
      effectIndex,
      source,
    }: Pick<TActivatableEffect, 'cardId' | 'effectIndex' | 'source'>,
    cards: ReadonlyMap<string, TCard>
  ): string[] {
    const card = cards.get(cardId)
    if (
      source !== 'inventory' ||
      card?.type !== 'item' ||
      this.props.combat ||
      this.eventEncounter ||
      // A busca no descarte já vem resolvida para quem usa (REQ-101).
      card.effects[effectIndex]?.activation.some(
        ({ kind }) => kind === 'searchAttribute'
      ) ||
      !servesAllies(card, passiveActivationsOf(member.player, cards))
    )
      return []
    return this.props.members
      .filter(
        ({ id, player }) =>
          !id.equals(member.id) &&
          player.zoneId === member.player.zoneId &&
          player.health > 0 &&
          !player.down
      )
      .map(({ id }) => id.toString())
  }

  /** Posição do membro da vez (D-63). */
  private actorIndex(): number {
    return this.props.members.findIndex((member) =>
      member.id.equals(this.props.turn.memberId)
    )
  }

  private spendActionPoint(): void {
    this.props.turn = {
      ...this.props.turn,
      actionPoints: this.props.turn.actionPoints - 1,
    }
  }

  private replaceActor(index: number, player: TPlayerState): void {
    this.props.members = this.props.members.map((member, i) =>
      i === index
        ? PartyMember.create(
            {
              characterName: member.characterName,
              avatarId: member.avatarId,
              kind: member.kind,
              player: reconcileHand(member.player, player),
            },
            member.id
          )
        : member
    )
  }

  private updateStatuses(
    member: PartyMember,
    update: (status: TPlayerStatus) => TPlayerStatus | null,
    at: Date
  ): PartyMember {
    const active: TPlayerStatus[] = []
    let changed = false
    for (const status of member.player.statuses) {
      const next = update(status)
      if (next !== status) changed = true
      if (next === null) {
        this.addDomainEvent({
          type: 'StatusExpired',
          memberId: member.id,
          statusId: status.statusId,
          occurredAt: at,
          aggregateId: this.id,
        })
      } else {
        active.push(next)
      }
    }
    if (!changed) return member

    return PartyMember.create(
      {
        characterName: member.characterName,
        avatarId: member.avatarId,
        kind: member.kind,
        player: { ...member.player, statuses: active },
      },
      member.id
    )
  }

  /** Abandonar (REQ-24): vale em qualquer status; o save é apagado pelo repositório. */
  abandon(at: Date): void {
    this.addDomainEvent({
      type: 'PartyAbandoned',
      occurredAt: at,
      aggregateId: this.id,
    })
  }
}

/**
 * README 4.4 passos 1 a 4 (REQ-65, REQ-87): a build nova, embaralhada pelo RNG,
 * vira o deck; a mão volta com o mesmo tamanho que tinha, o descarte esvazia; a
 * trava de cada classe e especialização e os modificadores (da 1ª classe
 * ativa, REQ-134) são refeitos.
 * A carta ou a classe que o catálogo não tem: sem trava recalculada.
 */
function rebuildPlayerDeck(
  player: TPlayerState,
  newBuild: readonly TStarterDeckEntry[],
  catalog: {
    cards: readonly TCard[]
    classes: readonly TClassDefinition[]
  },
  config: TGameConfigValues,
  rng: SeededRng
): Pick<
  TPlayerState,
  | 'health'
  | 'playerClasses'
  | 'specializations'
  | 'deck'
  | 'hand'
  | 'discard'
  | 'modifiers'
> {
  const shuffled = shuffle(
    newBuild.flatMap(({ cardId, copies }) =>
      Array.from({ length: copies }, () => cardId)
    ),
    rng
  )
  const hand = shuffled.slice(0, player.hand.length)
  const deck = shuffled.slice(hand.length)

  const lockEntries = newBuild.flatMap(({ cardId, copies }) => {
    const card = catalog.cards.find((c) => c.id === cardId)
    return card?.type === 'attribute' ? [{ card, copies }] : []
  })
  const playerClasses = player.playerClasses.map((entry) => {
    const definition = catalog.classes.find(
      (c) => c.playerClass === entry.playerClass
    )
    if (!definition) return entry
    return {
      playerClass: entry.playerClass,
      deckLockMet: isClassActive({
        build: lockEntries,
        essentialAttributes: definition.essentialAttributes,
        lockOneEssential: config.lockOneEssential,
        lockTwoEssentials: config.lockTwoEssentials,
      }),
    }
  })
  // Cada especialização usa a própria trava (README 8.2; REQ-134). Sem a
  // classe ou a opção no catálogo, a trava fica como estava.
  const specializations = player.specializations?.map((entry) => {
    const definition = catalog.classes.find(
      (c) => c.playerClass === entry.playerClass
    )
    const option = definition?.specializations?.find(
      ({ id }) => id === entry.specializationId
    )
    if (!definition || !option) return entry
    return {
      ...entry,
      name: option.name,
      effects: option.effects,
      deckLockMet: isSpecializationActive({
        build: lockEntries,
        essentialAttributes: definition.essentialAttributes,
        reinforcedAttributes: option.reinforcedAttributes,
        additionalAttributes: option.additionalAttributes,
        lockOneEssential: config.lockOneEssential,
        lockTwoEssentials: config.lockTwoEssentials,
        lockSpecializationAdditional: config.lockSpecializationAdditional,
        lockSpecializationReinforcement: config.lockSpecializationReinforcement,
      }),
    }
  })
  // Os modificadores seguem a classe ativa mais antiga (README 8.4; REQ-134);
  // nenhuma ativa: os padrões. A classe sem definição no catálogo não muda nada.
  const firstActive = playerClasses.find(({ deckLockMet }) => deckLockMet)
  const activeDefinition = catalog.classes.find(
    (c) => c.playerClass === firstActive?.playerClass
  )
  const knowsEveryClass = playerClasses.every(({ playerClass }) =>
    catalog.classes.some((c) => c.playerClass === playerClass)
  )
  const modifiers = activeDefinition
    ? { ...activeDefinition.baseModifiers }
    : knowsEveryClass
      ? defaultModifiers(config)
      : player.modifiers
  return {
    // Sem a trava, a vida base da especialização sai do teto (REQ-374).
    health: Math.min(
      player.health,
      maxHealthOf({ ...player, specializations })
    ),
    playerClasses,
    ...(specializations && { specializations }),
    deck,
    hand,
    discard: [],
    modifiers,
  }
}

/**
 * A build escolhida (REQ-232, D-185): a forma por `parseBuild` e as regras
 * por `checkStartingBuild`, a mesma conferência do `build-check`. Cada
 * problema vira um item em `issues`; `null` quando não há build ou ela falha.
 */
function checkBuild(
  input: TCreatePartyInput,
  classDefinition: TClassDefinition | null,
  issues: TPartyIssue[]
): { entries: TBuildEntry[]; attributeCards: TAttributeCard[] } | null {
  if (input.build === undefined) return null

  const parsed = parseBuild(input.build)
  if (parsed.isLeft()) {
    for (const { field, reason } of parsed.value) {
      issues.push({ field: field ?? 'build', reason })
    }
    return null
  }
  if (classDefinition === null) return null

  const cards = input.buildCards ?? []
  const check = checkStartingBuild({
    build: parsed.value,
    cards,
    classDefinition,
    config: input.config,
  })
  if (check.issues.length > 0) {
    for (const { reason } of check.issues) {
      issues.push({ field: 'build', reason })
    }
    return null
  }

  const entries = parsed.value.filter(({ copies }) => copies > 0)
  const ids = new Set(entries.map(({ cardId }) => cardId))
  return {
    entries,
    attributeCards: cards.filter(
      (card): card is TAttributeCard & TCard =>
        card.type === 'attribute' && ids.has(card.id)
    ),
  }
}

/** REQ-35: `unknownClass` quando o texto não tem classe publicada. */
function checkPlayerClass(
  { playerClass, classDefinition }: TCreatePartyInput,
  issues: TPartyIssue[]
): TClassDefinition | null {
  if (playerClass === undefined) {
    issues.push({ field: 'playerClass', reason: 'required' })
    return null
  }
  if (typeof playerClass !== 'string') {
    issues.push({ field: 'playerClass', reason: 'notString' })
    return null
  }
  if (classDefinition === null || classDefinition.playerClass !== playerClass) {
    issues.push({ field: 'playerClass', reason: 'unknownClass' })
    return null
  }
  return classDefinition
}

/** REQ-320: ausente = o primeiro essencial da classe. */
function checkTechnique(
  { techniqueAttribute }: TCreatePartyInput,
  classDefinition: TClassDefinition | null,
  issues: TPartyIssue[]
): TAttribute | undefined {
  if (techniqueAttribute === undefined)
    return classDefinition?.essentialAttributes[0]
  if (typeof techniqueAttribute !== 'string') {
    issues.push({ field: 'techniqueAttribute', reason: 'notString' })
    return undefined
  }
  const chosen = classDefinition?.essentialAttributes.find(
    (attribute) => attribute === techniqueAttribute
  )
  if (classDefinition && !chosen)
    issues.push({ field: 'techniqueAttribute', reason: 'notEssential' })
  return chosen
}

function checkName(
  field: 'name' | 'characterName',
  value: unknown,
  maxLength: number,
  issues: TPartyIssue[]
): string | null {
  if (value === undefined) {
    issues.push({ field, reason: 'required' })
    return null
  }
  if (typeof value !== 'string') {
    issues.push({ field, reason: 'notString' })
    return null
  }
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    issues.push({ field, reason: 'blank' })
    return null
  }
  if (trimmed.length > maxLength) {
    issues.push({ field, reason: 'tooLong' })
    return null
  }
  return trimmed
}

type TLabGrantAppliedPayload = Extract<
  TPartyEvent,
  { type: 'LabGrantApplied' }
>['grant']

function openQuestCount(player: TPlayerState): number {
  return (
    (player.openZoneQuests?.length ?? 0) +
    (player.openGenericQuests?.length ?? 0)
  )
}

function prepareDimensionMap(
  dimension: TDimensionCard,
  cards: readonly TCard[],
  config: TGameConfigValues,
  rng: SeededRng,
  zones: readonly TZoneCard[] = cards.filter(
    (card): card is TZoneCard => card.type === 'zone'
  )
): Either<
  Extract<TCreatePartyFailure, { type: 'dimensionInvalid' }>,
  { startingCityZoneId: string; map: TPartyMap; mapWithQuestDecks: TPartyMap }
> {
  const assembled = assembleMap({
    zones,
    arrivalZoneTitle: dimension.arrivalZoneTitle,
    rng,
    maxAttempts: config.mapMaxAttempts,
  })
  if (assembled.isLeft()) {
    return left({
      type: 'dimensionInvalid',
      dimensionCardId: dimension.id,
      problems: [mapAttemptsProblem(config.mapMaxAttempts)],
    })
  }
  const { startingCityZoneId, map } = assembled.value
  const questDecks = new Map(zones.map(({ id, questDeck }) => [id, questDeck]))
  const questCards = new Map(
    cards.flatMap((card) =>
      card.type === 'zoneQuest' ? [[card.id, card] as const] : []
    )
  )
  const mapWithQuestDecks = {
    ...map,
    zones: map.zones.map((zone) => {
      const deck = questDecks.get(zone.zoneId)
      if (!deck?.length) return zone
      const references = deck.flatMap((id) => {
        const card = questCards.get(id)
        return card ? questReferenceIds(card) : []
      })
      return {
        ...zone,
        questDeck: [...deck],
        questReferenceIds: [...new Set(references)],
      }
    }),
  }

  return right({ startingCityZoneId, map, mapWithQuestDecks })
}

function hasBoss(card: TCombatEventCard): boolean {
  return card.enemies.some(({ enemyCategory }) => enemyCategory === 'boss')
}
