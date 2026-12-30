import type {
  TCost,
  TDuration,
  TEffect,
  TZoneEffect,
} from '@/domain/catalog/enterprise/value-objects/effect'

/**
 * Cartas como dados (Constituição 6, D-18). Espelham os tipos do CONTRATO
 * FEAT-04; os nomes dos enums vêm do glossário (CONTRATO §2.3, §2.5, §2.7).
 * São imutáveis: o catálogo nunca muda uma carta (README 27).
 */

export const CARD_TYPES = [
  'zone',
  'attribute',
  'equipment',
  'item',
  'randomEvent',
  'combatEvent',
  'zoneQuest',
  'dimension',
  'mount',
] as const
export type TCardType = (typeof CARD_TYPES)[number]

/** README 24.3 */
export const RARITIES = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
] as const
export type TRarity = (typeof RARITIES)[number]

/** README 3.3 */
export const ZONE_TYPES = [
  'mountainous',
  'forest',
  'coastal',
  'lacustrine',
  'swamp',
  'grassland',
  'desert',
  'volcanic',
  'fluvial',
  'underground',
  'urban',
  'rural',
  'inhabited',
  'fortified',
  'religious',
  'industrial',
] as const
export type TZoneType = (typeof ZONE_TYPES)[number]

/** README 12.2, CONTRATO §2.5 */
export const ZONE_ACTIONS = [
  'move',
  'recover',
  'prepare',
  'adjustDeck',
  'negotiate',
  'abandonQuest',
  'artificerWorkshop',
  'startEvent',
  'scavenge',
  'useVault',
  'takeQuest',
  'continueQuest',
  'finishQuest',
  'takeTrialQuest',
  'completeDimension',
  'visitBlacksmith',
  'visitMarket',
  'trainWithMentor',
  'saveRespawnPoint',
] as const
export type TZoneAction = (typeof ZONE_ACTIONS)[number]

/** README 4.1, CONTRATO §2.3 */
export const ATTRIBUTES = [
  'strength',
  'dexterity',
  'endurance',
  'intelligence',
  'wisdom',
  'charisma',
  'spirit',
  'sanity',
  'luck',
] as const
export type TAttribute = (typeof ATTRIBUTES)[number]

/** README 4.3 */
export const ATTRIBUTE_KINDS = ['basic', 'synergy', 'enhanced'] as const
export type TAttributeKind = (typeof ATTRIBUTE_KINDS)[number]

/** README 7.1, CONTRATO §2.3 */
export const MODIFIERS = [
  'attack',
  'defense',
  'accuracy',
  'evasion',
  'celerity',
  'piercing',
  'reflection',
] as const
export type TModifier = (typeof MODIFIERS)[number]

/** README 5.1 */
export const EQUIPMENT_SLOTS = [
  'head',
  'torso',
  'legs',
  'feet',
  'cape',
  'weapon',
  'shield',
  'accessory',
] as const
export type TEquipmentSlot = (typeof EQUIPMENT_SLOTS)[number]

/** README 5.2 */
export const ITEM_CATEGORIES = [
  'consumable',
  'material',
  'relic',
  'tool',
  'treasure',
  'document',
  'booster',
  'special',
] as const
export type TItemCategory = (typeof ITEM_CATEGORIES)[number]

/** README 8.6 */
export const PLAYER_CLASSES = [
  'warrior',
  'mage',
  'rogue',
  'cleric',
  'ranger',
  'druid',
  'monk',
  'bard',
  'alchemist',
  'artificer',
  'warlock',
  'sorcerer',
] as const
export type TPlayerClass = (typeof PLAYER_CLASSES)[number]

/** README 16.2 */
export const ELEMENTS = [
  'earth',
  'water',
  'fire',
  'air',
  'frost',
  'electric',
  'organic',
  'toxic',
  'arcane',
  'dark',
  'celestial',
  'draconic',
  'cosmic',
  'sonic',
  'psychic',
  'blood',
  'spiritual',
] as const
export type TElement = (typeof ELEMENTS)[number]

/** README 18.2 */
export const ENEMY_TYPES = [
  'beast',
  'humanoid',
  'undead',
  'spirit',
  'demon',
  'celestial',
  'elemental',
  'construct',
  'draconic',
  'aberration',
  'plant',
] as const
export type TEnemyType = (typeof ENEMY_TYPES)[number]

/** README 18.3 (o chefe final fica na Carta de Dimensão, D-19). */
export const ENEMY_CATEGORIES = ['common', 'elite', 'boss'] as const
export type TEnemyCategory = (typeof ENEMY_CATEGORIES)[number]

/** README 18.1, 19.6 */
export const ENEMY_BEHAVIORS = [
  'aggressive',
  'defensive',
  'support',
  'hunter',
] as const
export type TEnemyBehavior = (typeof ENEMY_BEHAVIORS)[number]

export const ZONE_EFFECT_POLARITIES = ['positive', 'negative'] as const
export type TZoneEffectPolarity = (typeof ZONE_EFFECT_POLARITIES)[number]

/** Texto de regra para exibir (pt-BR); habilidades, eventos, refino e encantamento (D-98). */
export type TRuleText = Readonly<{ text: string }>

export const ABILITY_FORMS = [
  'targeted',
  'projectile',
  'area',
  'continuous',
  'channeled',
  'passive',
] as const
export type TAbilityForm = (typeof ABILITY_FORMS)[number]
export const ABILITY_RELEASE_FORMS = ['targeted', 'projectile', 'area'] as const
export const ENEMY_ABILITY_PRIORITIES = [
  'selfBuff',
  'continuous',
  'selfBuffOrContinuous',
  'supportWoundedAlly',
  'highestPower',
  'area',
  'finisher',
] as const
export type TEnemyAbilityPriority = (typeof ENEMY_ABILITY_PRIORITIES)[number]

/** README B.30 (b), REQ-287. */
export const ENEMY_TARGET_PRIORITIES = [
  'lowestDefense',
  'lowestHealth',
  'lastAttacker',
  'highestThreat',
  'knockoutChance',
  'healer',
] as const
export type TEnemyTargetPriority = (typeof ENEMY_TARGET_PRIORITIES)[number]

/** README 17.2 regra 8, REQ-250: custos aceitos em `unitCost`. */
export const AMPLIFY_COST_KINDS = [
  'discardFromHand',
  'donateLife',
  'payGold',
] as const
export const AMPLIFY_MAX_UNITS = 5
export const AMPLIFY_MAX_UNIT_COST_ITEMS = 3

/** README 17.2 regra 8 (FEAT-42): Amplificar de uma habilidade executável. */
export type TAbilityAmplify = Readonly<{
  /** Custo de UMA unidade. */
  unitCost: readonly TCost[]
  maxUnits: number
  powerPerUnit: number
  effectsPerUnit: readonly TEffect[]
  text: string
}>
/** REQ-263 (README 17.3): classe e especialização; `name` só na saída (pt-BR, da classe). */
export type TSpecializationRef = Readonly<{
  classId: TPlayerClass
  specializationId: string
  name?: string
}>
export type TExecutableAbility = Readonly<{
  id: string
  name: string
  text: string
  form: (typeof ABILITY_FORMS)[number]
  element: TElement | null
  cost: readonly TCost[]
  power: number | null
  effects: readonly TEffect[]
  cooldown: number
  timing: 'combat' | 'outsideCombat' | 'both'
  classRestriction: readonly TPlayerClass[]
  usesPerTurn: number
  target: 'self' | 'opponent' | 'ally' | 'allOpponents'
  duration: TDuration | null
  channel: Readonly<{
    chargesRequired: number
    releaseForm: (typeof ABILITY_RELEASE_FORMS)[number]
  }> | null
  /** REQ-250: ausente = `null` (D-203); a leitura do conteúdo sempre o preenche. */
  amplify?: TAbilityAmplify | null
  /** REQ-263: ausente = `[]` (D-207); a leitura do conteúdo sempre o preenche. */
  specializationRestriction?: readonly TSpecializationRef[]
  /** REQ-291: ausente = `false`; a leitura do conteúdo sempre o preenche. */
  telegraphed?: boolean
}>
export type TAbility =
  Readonly<{ name: string; text: string; id?: never }> | TExecutableAbility

/** README 3.5, D-37: forma da zona com 2 setas (lados opostos ou vizinhos). */
export const ARROW_LAYOUTS = ['straight', 'corner'] as const
export type TArrowLayout = (typeof ARROW_LAYOUTS)[number]

/** REQ-239: lados da carta onde ficam as setas, na ordem em que são gravados. */
export const ARROW_SIDES = ['north', 'east', 'south', 'west'] as const
export type TArrowSide = (typeof ARROW_SIDES)[number]

/** REQ-239: forma derivada dos lados (2 opostos = `straight`, 2 vizinhos = `corner`; senão `null`). */
export function deriveArrowLayout(
  sides: readonly TArrowSide[]
): TArrowLayout | null {
  if (sides.length !== 2) return null
  const [first, second] = sides.map((side) => ARROW_SIDES.indexOf(side))
  return Math.abs(first - second) === 2 ? 'straight' : 'corner'
}

/** REQ-240: lados de uma zona gravada sem `arrowSides` (orientação que o frontend usava). */
export function legacyArrowSides(
  connectionArrows: number,
  arrowLayout: TArrowLayout | null
): TArrowSide[] {
  if (connectionArrows === 2) {
    return arrowLayout === 'corner' ? ['north', 'east'] : ['north', 'south']
  }
  if (connectionArrows === 3) return ['north', 'east', 'west']
  return ARROW_SIDES.slice(0, Math.max(0, Math.min(4, connectionArrows)))
}

/** REQ-145, D-129: material e quantidade, sem repetir `cardId` na lista. */
export type TMaterialRequirement = Readonly<{
  cardId: string
  quantity: number
}>

/** README 25.3: o encantamento é de elemento ou de efeito/habilidade. */
export const ENCHANTMENT_KINDS = ['element', 'effect', 'ability'] as const
export type TEnchantmentKind = (typeof ENCHANTMENT_KINDS)[number]

/** REQ-145 (README 3.4, 25.3): `id` único na zona. */
export type TBlacksmithEnchantment = Readonly<{
  id: string
  name: string
  materials: readonly TMaterialRequirement[]
}> &
  (
    | Readonly<{ kind: 'element'; element: TElement; bonusPercent: number }>
    | Readonly<{
        kind: 'effect'
        effects: readonly TEffect[]
        /** Só nas cópias aplicadas antes da FEAT-43 (D-209 a); o conteúdo novo não as escreve. */
        abilities?: readonly TAbility[]
      }>
    /** REQ-261, FEAT-43: só o id da lista global; `ability` é a leitura resolvida. */
    | Readonly<{
        kind: 'ability'
        abilityId: string
        ability?: TExecutableAbility
      }>
  )

export type TZoneCard = Readonly<{
  type: 'zone'
  id: string
  collectionId: string
  title: string
  zoneType: TZoneType
  location: string
  connectionArrows: number
  /** Só com 2 setas (D-37); `null` com 1, 3 ou 4. */
  arrowLayout: TArrowLayout | null
  /** REQ-239: um lado por seta, na ordem N, L, S, O; o gerador do mapa gira a carta (README 3.5). */
  arrowSides: readonly TArrowSide[]
  zoneActions: readonly TZoneAction[]
  questDeck?: readonly string[]
  effects: readonly TZoneEffect[]
  /**
   * REQ-136, D-114: presente se e só se `zoneActions` tem `visitMarket`.
   * REQ-155: `mounts` = cartas `mount` do Estábulo (não vazia só em Rural/Habitada).
   */
  market: Readonly<{
    stock: readonly string[]
    singles: boolean
    mounts: readonly string[]
  }> | null
  /** REQ-145: presente se e só se `zoneActions` tem `visitBlacksmith`. */
  blacksmith: Readonly<{
    enchantments: readonly TBlacksmithEnchantment[]
  }> | null
}>

export const ATTRIBUTE_ART = ['standard', 'exclusive'] as const
export type TAttributeArt = (typeof ATTRIBUTE_ART)[number]

export type TAttributeCard = Readonly<{
  type: 'attribute'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: TRarity
  attributeKind: TAttributeKind
  attributeArt?: TAttributeArt
  attributes: readonly TAttribute[]
  effects: readonly TEffect[]
  /** REQ-136: ajuste de preço, 0,8 a 1,5 com até 2 casas. */
  priceMultiplier: number
}>

export type TEquipmentCard = Readonly<{
  type: 'equipment'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: TRarity
  slot: TEquipmentSlot
  tags: readonly string[]
  modifiers: readonly Readonly<{ modifier: TModifier; value: number }>[]
  peakRequirement: number | null
  classRestriction: readonly TPlayerClass[]
  /** REQ-263: ausente = `[]` (D-207); a leitura do conteúdo sempre o preenche. */
  specializationRestriction?: readonly TSpecializationRef[]
  blocksShield: boolean
  abilities: readonly TAbility[]
  /** REQ-261: ordem impressa; ausente = ids de `abilities` (D-213). A leitura do conteúdo sempre o preenche. */
  abilityIds?: readonly string[]
  effects: readonly TEffect[]
  /** REQ-145: 1 conjunto de `materials` por tentativa (README 25.2). */
  refinement: Readonly<{
    maxLevel: number
    materials: readonly TMaterialRequirement[]
  }> | null
  /** REQ-145: slots por tipo, com refino mínimo (README 25.3). */
  enchantment: Readonly<{
    slots: readonly Readonly<{
      kind: TEnchantmentKind
      minRefinement: number
    }>[]
  }> | null
  priceMultiplier: number
  /** D-86: `toolKind` da ferramenta que coleta esta carta (README 12.6). */
  scavengeTool: string | null
}>

export type TItemCard = Readonly<{
  completionItem?: boolean
  type: 'item'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: TRarity
  itemCategory: TItemCategory
  tags: readonly string[]
  effects: readonly TEffect[]
  /** D-86: só em `tool` (`kebab-case`); senão `null`. */
  toolKind: string | null
  breakOnScavenge?: boolean
  /** D-86: zonas onde a ferramenta vasculha; não vazia se e só se `toolKind`. */
  scavengeZoneTypes: readonly TZoneType[]
  /** D-86: `toolKind` da ferramenta que coleta esta carta. */
  scavengeTool: string | null
  /** REQ-136: ajuste de preço, 0,8 a 1,5 com até 2 casas. */
  priceMultiplier: number
  /** REQ-136: só em consumível, material e ferramenta; `null` = fora do estoque. */
  stockPrice: number | null
  /** REQ-136: lote; maior que 1 só com `stockPrice`. */
  stockQuantity: number
  /** REQ-136: só em booster; a coleção que ele abre. */
  boosterCollectionId: string | null
  /** REQ-145: só em documento (README 5.2); senão `null`. */
  recipe: Readonly<{
    equipmentId: string
    materials: readonly TMaterialRequirement[]
    gold: number
    consumed: boolean
  }> | null
}>

export type TRandomEventRequirement = Readonly<{ id: string; text: string }> &
  (
    | {
        kind: 'attributes'
        specific: Partial<Record<TAttribute, number>>
        any: number
      }
    | { kind: 'minimum'; stat: 'peak' | 'vigor' | TModifier; value: number }
    | Extract<
        TCost,
        { kind: Exclude<TCost['kind'], 'consumeSelf' | 'reducePeak'> }
      >
  )

export type TRandomEventOutcomeStep =
  | {
      type: 'effect'
      effect: Omit<TEffect, 'trigger' | 'cost' | 'duration'> & {
        duration: TEffect['duration'] | { kind: 'untilEventPhaseEnd' }
      }
    }
  | { type: 'drawRewards'; count: number }
  | { type: 'searchReward'; cardId: string }
  | { type: 'grantReward'; cardId: string; copies: number }

type TRandomEventOutcome = Readonly<{
  text: string
  steps: readonly TRandomEventOutcomeStep[]
}>

export type TRandomEventCard = Readonly<{
  type: 'randomEvent'
  id: string
  collectionId: string
  title: string
  flavorText: string | null
  requirements: readonly (TRuleText | TRandomEventRequirement)[]
  goodOutcome: TRuleText | TRandomEventOutcome
  badOutcome: TRuleText | TRandomEventOutcome
  noEscape: boolean
  escapeThreshold?: number | null
}>

/** README B.30 (c), REQ-290. */
export type TEnemyPhase = Readonly<{
  healthBelowPercent: number
  behavior?: TEnemyBehavior
  abilityPriority?: readonly TEnemyAbilityPriority[]
  targetPriority?: readonly TEnemyTargetPriority[]
  abilityIds?: readonly string[]
  modifiers?: Readonly<Partial<Record<TModifier, number>>>
}>

export type TEnemy = Readonly<{
  name: string
  flavorText: string | null
  enemyTypes: readonly TEnemyType[]
  creature: string
  enemyCategory: TEnemyCategory
  element: TElement | null
  health: number
  modifiers: Readonly<Record<TModifier, number>>
  vigor: number | null
  abilities: readonly TAbility[]
  /** REQ-261 (D-213). */
  abilityIds?: readonly string[]
  behavior: TEnemyBehavior
  combatRules?: Readonly<{
    abilityUsesPerTurn?: number
    abilityPriority?: readonly TEnemyAbilityPriority[]
    targetPriority?: readonly TEnemyTargetPriority[]
    preferredAbilityIds?: readonly string[]
  }>
  phases?: readonly TEnemyPhase[]
}>

export type TCombatEventCard = Readonly<{
  type: 'combatEvent'
  id: string
  collectionId: string
  title: string
  flavorText: string | null
  enemies: readonly TEnemy[]
  goodOutcome: (TRuleText & { steps?: never }) | TRandomEventOutcome
  badOutcome: (TRuleText & { steps?: never }) | TRandomEventOutcome
  noEscape: boolean
  escapeThreshold?: number | null
}>

export type TQuestLocation =
  | { type: 'zoneType'; zoneType: TZoneType }
  | { type: 'zoneTitle'; title: string }

export type TQuestCombat = Readonly<{
  enemies: readonly TEnemy[]
  goodOutcome: TRandomEventOutcome
  badOutcome: TRandomEventOutcome
  noEscape: boolean
  escapeThreshold?: number | null
}>

export type TZoneQuestStage = Readonly<{
  location: TQuestLocation
  text: string
}> &
  (
    | { type: 'interaction' }
    | {
        type: 'objectives'
        randomEventSuccesses: number
        combatVictories: number
      }
    | { type: 'randomEvent'; eventCardId: string }
    | { type: 'combatEvent'; combat: TQuestCombat }
  )

export type TZoneQuestCard = Readonly<{
  type: 'zoneQuest'
  id: string
  collectionId: string
  title: string
  summary: string
  stages: readonly TZoneQuestStage[]
  rewards: readonly TRandomEventOutcomeStep[]
}>

/** README 3.4, D-74: composição do deck de recompensas de um tipo de zona. */
export type TRewardDeck = Readonly<{
  zoneType: TZoneType
  cards: readonly Readonly<{ cardId: string; copies: number }>[]
}>

/** README 3.2, mínima (D-39): as zonas da dimensão são as da sua coleção. */
export type TFinalBoss = Readonly<{
  title: string
  flavorText: string | null
  enemies: readonly TEnemy[]
  noEscape: boolean
  escapeThreshold?: number | null
}>

export type TDimensionCompletion = Readonly<{
  zoneTitle: string
  /** `hint` (REQ-312): o schema sempre o preenche; `null` = sem dica. */
  requirement: readonly {
    cardId: string
    count: number
    hint?: string | null
  }[]
  grandPrize: Readonly<{
    cards: readonly { cardId: string; copies: number }[]
    gold: number
  }>
  finalBoss: TFinalBoss | null
}>

export type TDimensionCard = Readonly<{
  completion?: TDimensionCompletion | null
  type: 'dimension'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  releaseOrder: number
  extendedCollectionIds: readonly string[]
  reprintCollectionIds: readonly string[]
  arrivalZoneTitle: string | null
  effects: readonly TZoneEffect[]
  rewardDecks: readonly TRewardDeck[]
  eventDecks?: readonly TRewardDeck[]
}>

/** REQ-155 (README 26, D-142): sem categoria e sem `priceMultiplier`. */
export type TMountCard = Readonly<{
  type: 'mount'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: TRarity
  mountTypes: readonly TEnemyType[]
  creature: string
  effects: readonly TEffect[]
  abilities: readonly TAbility[]
  /** REQ-261 (D-213). */
  abilityIds?: readonly string[]
}>

/** REQ-208: id de um asset (D-168). Ausente em conteúdo legado = sem arte. */
export type TCardArt = Readonly<{ artAssetId?: string | null }>

export type TCard = (
  | TZoneCard
  | TAttributeCard
  | TEquipmentCard
  | TItemCard
  | TRandomEventCard
  | TCombatEventCard
  | TZoneQuestCard
  | TDimensionCard
  | TMountCard
) &
  TCardArt

/** REQ-224: classifica conteúdo anterior à introdução de attributeArt. */
export function classifyAttributeArt(
  card: TAttributeCard & TCardArt
): TAttributeArt {
  return (
    card.attributeArt ??
    (card.attributeKind === 'basic' && card.artAssetId == null
      ? 'standard'
      : 'exclusive')
  )
}

export type TCollection = Readonly<{
  id: string
  name: string
  /** Capa (REQ-230); ausente no conteúdo legado = `null`. */
  coverAssetId?: string | null
}>

/** Classe com deck pré-pronto (README 8.5 a 8.7, 4.4; D-40). Não é carta. */
export type TStarterDeckEntry = Readonly<{ cardId: string; copies: number }>

/** REQ-228: níveis de afinidade de uma classe com um atributo (README 8). */
export const ATTRIBUTE_AFFINITIES = [
  'essential',
  'high',
  'medium',
  'low',
] as const
export type TAttributeAffinity = (typeof ATTRIBUTE_AFFINITIES)[number]

/** REQ-228: textos de apresentação; ausente = conteúdo legado (`null`). */
export type TPresentationText = Readonly<{
  description?: string | null
  flavorText?: string | null
}>

export type TSpecializationDefinition = Readonly<{
  id: string
  name: string
  additionalAttributes: readonly TAttribute[]
  reinforcedAttributes: readonly TAttribute[]
  effects: readonly TEffect[]
}> &
  TPresentationText

export type TClassDefinition = Readonly<{
  playerClass: TPlayerClass
  collectionId: string
  name: string
  essentialAttributes: readonly TAttribute[]
  baseModifiers: Readonly<Record<TModifier, number>>
  starterDeck: readonly TStarterDeckEntry[]
  specializations?: readonly TSpecializationDefinition[]
  /** REQ-228: os 9 atributos; ausente = essenciais `essential`, demais `low`. */
  attributeAffinity?: Readonly<Record<TAttribute, TAttributeAffinity>>
  /** REQ-228: id de um asset (D-168); ausente = sem arte. */
  artAssetId?: string | null
  /** REQ-271: frases curtas de apresentação (0–6, 1–160 caracteres); ausente = `[]`. */
  strengths?: readonly string[]
  /** REQ-271: mesmo formato de `strengths`. */
  weaknesses?: readonly string[]
}> &
  TPresentationText

/** REQ-272: limites de `strengths` e `weaknesses` (formato do contrato, D-217 c). */
export const CLASS_TEXT_LIST_MAX_ITEMS = 6
export const CLASS_TEXT_LIST_ITEM_MAX_LENGTH = 160

/** REQ-228: a afinidade da classe, com a leitura legada para quem não a tem. */
export function resolveAttributeAffinity(
  definition: Pick<
    TClassDefinition,
    'essentialAttributes' | 'attributeAffinity'
  >
): Record<TAttribute, TAttributeAffinity> {
  return (
    definition.attributeAffinity ??
    (Object.fromEntries(
      ATTRIBUTES.map((attribute) => [
        attribute,
        definition.essentialAttributes.includes(attribute)
          ? 'essential'
          : 'low',
      ])
    ) as Record<TAttribute, TAttributeAffinity>)
  )
}

export function isCardType(value: unknown): value is TCardType {
  return (
    typeof value === 'string' &&
    (CARD_TYPES as readonly string[]).includes(value)
  )
}
