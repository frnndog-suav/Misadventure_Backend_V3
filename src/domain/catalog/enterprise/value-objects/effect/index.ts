import type {
  TAbilityForm,
  TAttribute,
  TElement,
  TEnemyBehavior,
  TEnemyCategory,
  TEnemyType,
  TEquipmentSlot,
  TItemCategory,
  TModifier,
  TPlayerClass,
  TZoneAction,
  TZoneType,
} from '@/domain/catalog/enterprise/value-objects/card'

/**
 * Modelo de efeitos (README 13, REQ-98, D-97). Espelha o CONTRATO FEAT-11 e o
 * catálogo `docs/EFEITOS-CATALOGO.md`: cada parte é uma união discriminada por
 * `kind`. Só é executado o que as FEATs trazem (D-100); o resto é dado.
 */

export const COMPARISONS = ['eq', 'lt', 'lte', 'gt', 'gte'] as const
export type TComparison = (typeof COMPARISONS)[number]

export const EVENT_PHASES = [
  'anticipation',
  'encounter',
  'success',
  'setback',
] as const
export type TEventPhase = (typeof EVENT_PHASES)[number]

export const EFFECT_MARKS = ['buff', 'debuff'] as const
export type TEffectMark = (typeof EFFECT_MARKS)[number]

export const QUANTITY_BASES = [
  'equipmentInUseCount',
  'equipmentInInventoryCount',
  'resourcesInInventoryCount',
  'relicsAndDocumentsInInventoryCount',
  'attributeDiscardCount',
  'halfHealth',
  'halfGold',
  'halfVigor',
  'allVigor',
  'highestModifier',
  'lowestModifier',
  'perEnemy',
] as const
export type TQuantityBase = (typeof QUANTITY_BASES)[number]

/** README 13.2: número fixo (≥ 0) ou fórmula; "mín. N" não alcançado = não ativa. */
export type TQuantity =
  | number
  | Readonly<{
      base: TQuantityBase
      multiplier: number
      minimum: number
    }>

export type TConstraint = 'none' | 'distinct' | 'same'

export type THandRequirement = Readonly<{
  requirements: readonly Readonly<{
    attribute: TAttribute | 'any'
    count: number
  }>[]
  excludeAttributes: readonly TAttribute[]
  constraint: TConstraint
  random: boolean
}>

export type TEquipmentSelection = Readonly<{
  slots: readonly TEquipmentSlot[]
  excludeSlots: readonly TEquipmentSlot[]
  count: number
  random: boolean
}>

export type TResourceOffer = Readonly<{
  /** `resource`: 'item' | 'equipment' | 'any' | ItemCategory | 'tag:<texto>'. */
  requirements: readonly Readonly<{ resource: string; count: number }>[]
  constraint: TConstraint
  /** 'item' | 'equipment' | ItemCategory | EquipmentSlot | 'tag:<texto>'. */
  exclude: readonly string[]
}>

export type TModifierComparison = Readonly<{
  left: readonly TModifier[]
  op: TComparison
  /** Exatamente um de `right` e `value` não é nulo. */
  right: readonly TModifier[] | null
  value: number | null
}>

export type TEffectSource = 'any' | 'inventory' | 'equipment'

export type TTrigger =
  | Readonly<{ kind: 'onEnterThisZone' }>
  | Readonly<{ kind: 'onEnterZoneTitle'; zoneTitle: string }>
  | Readonly<{
      kind: 'onEnterZoneFilter'
      zoneTypes: readonly TZoneType[]
      excludeZoneTypes: readonly TZoneType[]
      locations: readonly string[]
      excludeLocations: readonly string[]
    }>
  | Readonly<{
      kind: 'onZoneActionUsed'
      action: TZoneAction
      times: number
      consecutive: boolean
    }>
  | Readonly<{
      kind: 'onZoneActionSkipped'
      action: TZoneAction
      zones: number
    }>
  | Readonly<{
      kind: 'whileZoneActionCountBelow'
      action: TZoneAction
      max: number
    }>
  | Readonly<{ kind: 'onQuestCompleted' }>
  | Readonly<{ kind: 'onZoneQuestsCompleted' }>
  | Readonly<{ kind: 'onQuestCountReached'; count: number; perZone: boolean }>
  | Readonly<{ kind: 'onQuestAbandoned' }>
  | Readonly<{
      kind: 'onEventPhase'
      phases: readonly TEventPhase[]
      exclude: boolean
    }>
  | Readonly<{ kind: 'onEnemyDefeated'; count: number; distinct: boolean }>
  | Readonly<{ kind: 'onCombatFleeAttempt' }>
  | Readonly<{
      kind: 'onAbilityUsed'
      slots: readonly TEquipmentSlot[]
      excludeSlots: readonly TEquipmentSlot[]
      tags: readonly string[]
      cardId: string | null
    }>
  | Readonly<{
      kind: 'onResourceEffectActivated'
      source: TEffectSource
      count: number
      distinct: boolean
    }>
  | Readonly<{
      kind: 'whileResourceActivationCountBelow'
      max: number
      distinct: boolean
    }>
  | Readonly<{
      kind: 'whileInventoryResourceCount'
      count: number
      op: TComparison
      distinct: boolean
    }>
  | Readonly<{
      kind: 'whileEffectUseCount'
      source: TEffectSource
      slots: readonly TEquipmentSlot[]
      excludeSlots: readonly TEquipmentSlot[]
      itemCategories: readonly TItemCategory[]
      count: number
      op: TComparison
      distinct: boolean
    }>
  | Readonly<{
      kind: 'whileClassIs'
      classes: readonly TPlayerClass[]
      mode: 'anyOf' | 'allOf'
    }>
  | Readonly<{
      kind: 'whileSpecializationOf'
      classes: readonly TPlayerClass[]
    }>
  | Readonly<{
      kind: 'whilePrimaryClassCount'
      min: number
      max: number | null
    }>
  | Readonly<{
      kind: 'whileSpecializationCount'
      min: number
      max: number | null
    }>
  | Readonly<{ kind: 'whileHighestModifier'; modifiers: readonly TModifier[] }>
  | Readonly<{ kind: 'whileLowestModifier'; modifiers: readonly TModifier[] }>
  | (Readonly<{ kind: 'whileModifierComparison' }> & TModifierComparison)
  | Readonly<{
      kind: 'whileHandAttributeCount'
      attributes: readonly TAttribute[]
      mode: 'each' | 'any'
      count: number
      op: TComparison
    }>
  | Readonly<{
      kind: 'whileHandDistinctAttributes'
      count: number
      op: TComparison
    }>
  | Readonly<{ kind: 'whileHandCount'; count: number; op: TComparison }>
  | Readonly<{
      kind: 'whileAttributeDiscardCount'
      count: number
      op: TComparison
    }>
  | Readonly<{
      kind: 'whileAttributeDeckCount'
      count: number
      op: TComparison
    }>
  | Readonly<{ kind: 'whileHealth'; value: number; op: TComparison }>
  | Readonly<{ kind: 'whileGold'; value: number; op: TComparison }>
  | Readonly<{ kind: 'whileVigorRatio'; percent: number; op: TComparison }>
  | Readonly<{ kind: 'onVigorReached'; value: number }>
  | Readonly<{ kind: 'whilePeak'; value: number; op: TComparison }>
  | Readonly<{ kind: 'onVigorSpent'; amount: number }>
  | Readonly<{ kind: 'onPeakLost' }>
  | Readonly<{ kind: 'onElementAbilityUsed'; element: TElement }>
  | Readonly<{ kind: 'onElementalAdvantageHit' }>
  | Readonly<{ kind: 'onElementDamageTaken'; element: TElement | null }>
  | Readonly<{ kind: 'whileUsedAbilitiesSameElement' }>
  | Readonly<{ kind: 'onEngageEnemyElement'; element: TElement }>
  | Readonly<{ kind: 'onEngageEnemyType'; enemyTypes: readonly TEnemyType[] }>
  | Readonly<{ kind: 'onEnemyCategoryDefeated'; category: TEnemyCategory }>
  | Readonly<{ kind: 'whileEnemyCount'; count: number; op: TComparison }>
  | Readonly<{ kind: 'onAttackedByEnemyBehavior'; behavior: TEnemyBehavior }>
  /** Ataque básico, acertando ou não; `tags` vazia = qualquer arma (REQ-350). */
  | Readonly<{
      kind: 'onBasicAttack'
      tags: readonly string[]
      firstOfTurn: boolean
    }>
  | Readonly<{ kind: 'onCombatCycleEnd' }>
  /** Uma vez por uso em combate cujo custo tirou vida do dono (REQ-367). */
  | Readonly<{ kind: 'onLifeCostPaid' }>
  /** Vitória com o dono de pé (REQ-395). */
  | Readonly<{ kind: 'onCombatWon' }>
  /** Uma vez por uso, quando a habilidade tira vida de um inimigo (REQ-359). */
  | Readonly<{ kind: 'onElementAbilityDamage'; element: TElement }>
  /** Só nos ataques contra um alvo com algum desses tipos (REQ-354). */
  | Readonly<{
      kind: 'whileTargetEnemyType'
      enemyTypes: readonly TEnemyType[]
    }>
  /** Só nos ataques contra um alvo com essa vida, antes do golpe (REQ-363). */
  | Readonly<{
      kind: 'whileTargetHealthPercent'
      percent: number
      op: TComparison
    }>
  /** Só no primeiro ataque do dono, contra quem ainda não agiu (REQ-364). */
  | Readonly<{ kind: 'whileFirstStrike' }>
  /** Vida atual × 100 comparada com vida máxima × percent (REQ-349). */
  | Readonly<{ kind: 'whileHealthPercent'; percent: number; op: TComparison }>
  /** Nenhum equipamento nos slots; o quebrado ainda ocupa o dele (REQ-366). */
  | Readonly<{ kind: 'whileSlotEmpty'; slots: readonly TEquipmentSlot[] }>
  /** Só na habilidade usada que passa em todos os filtros; lista vazia = qualquer (REQ-371). */
  | Readonly<{
      kind: 'whileUsingAbility'
      forms: readonly TAbilityForm[]
      elements: readonly TElement[]
      sourceTags: readonly string[]
      maxHealthPercent: number | null
    }>
  /** Um equipamento em uso, funcionando, no slot e com a etiqueta (REQ-350). */
  | Readonly<{
      kind: 'whileEquipped'
      slots: readonly TEquipmentSlot[]
      tags: readonly string[]
    }>

export type TCost =
  | Readonly<{ kind: 'consumeSelf' }>
  | (Readonly<{ kind: 'discardFromHand' }> & THandRequirement)
  | Readonly<{ kind: 'discardHandDownTo'; leave: number; minimum: number }>
  | Readonly<{ kind: 'discardWholeHand'; minimum: number }>
  | Readonly<{ kind: 'donateLife'; amount: TQuantity }>
  | Readonly<{ kind: 'payGold'; amount: TQuantity }>
  | (Readonly<{ kind: 'abandonEquipment' }> & TEquipmentSelection)
  | (Readonly<{ kind: 'offerResources' }> & TResourceOffer)
  | Readonly<{
      kind: 'manipulateAttributeCards'
      mode:
        | 'millTop'
        | 'millBottom'
        | 'reshuffleDiscard'
        | 'reshuffleHand'
        | 'handToTop'
        | 'handToBottom'
      count: number
      minimum: number | null
    }>
  | Readonly<{ kind: 'spendVigor'; amount: TQuantity }>
  /** Exatamente um de `amount` e `percent` não é nulo. */
  | Readonly<{
      kind: 'reducePeak'
      amount: number | null
      percent: number | null
    }>

export type TModifierChange<K extends string> = Readonly<
  { modifier: TModifier } & { [P in K]: number }
>

export type TPaymentCostKind = TCost['kind'] | 'attributes' | 'actionPoints'

export const ENEMY_INFO = ['modifiers', 'abilities', 'vigor', 'phases'] as const
export type TEnemyInfo = (typeof ENEMY_INFO)[number]

export type TActivation =
  | Readonly<{
      kind: 'revealEnemyInfo'
      info: readonly TEnemyInfo[]
      target: 'enemy' | 'allEnemies'
    }>
  | Readonly<{ kind: 'forbidTrade' }>
  /** README 13.3 e 17.5: só na Passiva de um inimigo (REQ-337). */
  | Readonly<{ kind: 'forbidAttackBoost' }>
  /** Para o dono e os jogadores do mesmo combate; entre auras, a maior (REQ-348). */
  | Readonly<{
      kind: 'combatAuraFlat'
      changes: readonly TModifierChange<'amount'>[]
    }>
  /** Reduz os inimigos do combate; entre auras, a maior redução (REQ-368). */
  | Readonly<{
      kind: 'enemyAuraFlat'
      changes: readonly TModifierChange<'amount'>[]
    }>
  /** README 25.3: encantamentos além do limite; só em especialização (REQ-345). */
  | Readonly<{ kind: 'extraEnchantment'; count: number }>
  | Readonly<{
      kind: 'restrictPayment'
      costKinds: readonly TPaymentCostKind[]
      attributes: readonly TAttribute[]
    }>
  | Readonly<{ kind: 'gainGold'; amount: number }>
  | Readonly<{ kind: 'loseGold'; amount: number }>
  | Readonly<{ kind: 'heal'; amount: number }>
  | Readonly<{ kind: 'loseLife'; amount: number | 'halfHealth' }>
  | Readonly<{ kind: 'gainPeak'; amount: number }>
  | Readonly<{ kind: 'restoreVigor'; amount: number }>
  /** Para o dono e os jogadores de pé na mesma zona (REQ-384). */
  | Readonly<{ kind: 'restoreVigorInZone'; amount: number }>
  /** Passivo: os efeitos negativos de entrar numa zona não resolvem (REQ-385). */
  | Readonly<{ kind: 'ignoreZoneEntryHarm' }>
  /** Nas curas que o dono causa (REQ-387). */
  | Readonly<{ kind: 'healingBonus'; percent: number }>
  /** Nos consumíveis com alguma etiqueta (REQ-388); `allies` = também em aliado (REQ-389). */
  | Readonly<{
      kind: 'consumableBonus'
      tags: readonly string[]
      percent: number
      modifiers: boolean
      allies: boolean
    }>
  /** Nos consumíveis com `effectDamage` (REQ-390). */
  | Readonly<{
      kind: 'damageConsumableBonus'
      percent: number
      allEnemies: boolean
    }>
  /** Por equipamento em uso com refino 1 ou mais, até `max` (REQ-391). */
  | Readonly<{
      kind: 'refinedEquipmentBonus'
      modifier: TModifier
      amount: number
      slots: readonly TEquipmentSlot[]
      max: number
    }>
  /** A menos de cada material ao Criar, mínimo 1 (REQ-392). */
  | Readonly<{ kind: 'craftMaterialDiscount'; amount: number }>
  /** Vasculhar: cartas a mais e uso sem ponto de ação, com `limit` (REQ-393). */
  | Readonly<{ kind: 'extraScavenge'; count: number }>
  | Readonly<{ kind: 'freeScavenge' }>
  | Readonly<{ kind: 'transmuteMaterials' }>
  | Readonly<{ kind: 'charismaWildcard' }>
  | Readonly<{ kind: 'combatPact' }>
  | Readonly<{ kind: 'rollCombatBonus' }>
  | Readonly<{ kind: 'silenceEnemy' }>
  | Readonly<{ kind: 'poisonOnAttack' }>
  | Readonly<{ kind: 'chooseRoll' }>
  | Readonly<{ kind: 'orderDeck' }>
  | Readonly<{ kind: 'inspectEvent' }>
  | Readonly<{ kind: 'sanityWildcard' }>
  | Readonly<{
      kind: 'marketPriceModifier'
      buyPercent: number
      sellPercent: number
    }>
  /** D20 na vitória: com `minimum` ou mais, ganha `amount` (REQ-395). */
  | Readonly<{ kind: 'rollGold'; minimum: number; amount: number }>
  | Readonly<{
      kind: 'modifierFlat'
      changes: readonly TModifierChange<'amount'>[]
    }>
  | Readonly<{
      kind: 'modifierPercent'
      changes: readonly TModifierChange<'percent'>[]
    }>
  | Readonly<{ kind: 'zeroModifiers'; modifiers: readonly TModifier[] }>
  | Readonly<{
      kind: 'attributeValueMultiplier'
      attribute: TAttribute
      factor: number
    }>
  | Readonly<{ kind: 'effectDamage'; amount: number }>
  | Readonly<{
      kind: 'enemyModifierFlat'
      changes: readonly TModifierChange<'amount'>[]
    }>
  | Readonly<{ kind: 'gainBaseHealth'; amount: number }>
  | Readonly<{ kind: 'drawCards'; count: number }>
  | (Readonly<{ kind: 'discardHandCards' }> & THandRequirement)
  | Readonly<{ kind: 'returnDiscardToDeckTop'; count: number }>
  | Readonly<{ kind: 'millDeck'; count: number; from: 'top' | 'bottom' }>
  | Readonly<{
      kind: 'searchAttribute'
      attribute: TAttribute
      count: number
      source: 'deck' | 'discardPile'
      shuffle: boolean
    }>
  | Readonly<{ kind: 'handToDeckTop'; count: number }>
  | Readonly<{
      kind: 'nullifyEffects'
      target: 'equipment' | 'item' | 'attributeCard'
      slots: readonly TEquipmentSlot[]
      itemCategories: readonly TItemCategory[]
    }>
  | Readonly<{
      kind: 'nullifyAbilities'
      slots: readonly TEquipmentSlot[]
      tags: readonly string[]
    }>
  | Readonly<{ kind: 'keepPeakOnKnockout' }>
  | Readonly<{ kind: 'actionPointsOverride'; value: number }>
  | Readonly<{ kind: 'actionPointsBonus'; amount: number }>
  | Readonly<{ kind: 'moveDistanceBonus'; zones: number }>
  | Readonly<{ kind: 'recoverHealPercentOverride'; percent: number }>
  | Readonly<{ kind: 'skipEventBackfire' }>
  | Readonly<{ kind: 'handLimit'; max: number }>
  | Readonly<{ kind: 'fleeTargetOverride'; value: number }>
  | Readonly<{
      kind: 'fleeTargetModifier'
      amount: number | 'minusHandCount'
    }>
  | Readonly<{
      kind: 'marketShowcaseModifier'
      mode: 'add' | 'set'
      value: number
    }>
  | Readonly<{ kind: 'diceChooseResult' }>
  | Readonly<{
      kind: 'diceResultModifier'
      amount: number | 'minusHandCount'
    }>
  | Readonly<{ kind: 'breakEquipment'; slots: readonly TEquipmentSlot[] }>
  | (Readonly<{ kind: 'abandonOwnEquipment' }> & TEquipmentSelection)
  | Readonly<{ kind: 'repairEquipment'; target: 'self' | 'allyInZone' }>
  | (Readonly<{ kind: 'offerResourcesAsEffect' }> & TResourceOffer)
  | Readonly<{ kind: 'changeNextAbilityElement'; element: TElement }>
  | Readonly<{ kind: 'grantElementToAbility'; element: TElement }>
  | Readonly<{ kind: 'removeEnemyElement' }>
  | Readonly<{ kind: 'ignoreElementalDisadvantage' }>
  | Readonly<{ kind: 'elementalAdvantageOverride'; percent: number }>
  | Readonly<{ kind: 'invertElementalRelations' }>
  | Readonly<{ kind: 'elementResistance'; element: TElement }>
  | Readonly<{ kind: 'elementImmunity'; element: TElement }>
  | Readonly<{ kind: 'elementVulnerability'; element: TElement }>
  | Readonly<{
      kind: 'elementVigorCostModifier'
      element: TElement
      percent: number
    }>
  /** Só com `whileUsingAbility` (REQ-372). */
  | Readonly<{ kind: 'abilityVigorCostModifier'; percent: number }>
  /** Cargas que as Canalizadas do dono pedem; mínimo 1 (REQ-375). */
  | Readonly<{ kind: 'channelChargeModifier'; amount: number }>
  /** Nos debuffs que o dono aplica em inimigos (REQ-376). */
  | Readonly<{ kind: 'enemyDebuffBoost'; amount: number; cycles: number }>
  /** Só ativado por uma especialização, com `limit` (REQ-378). */
  | Readonly<{ kind: 'chooseNextAbilityElement' }>
  | Readonly<{ kind: 'defeatEnemy' }>
  | Readonly<{ kind: 'extraAttack'; count: number }>
  | Readonly<{ kind: 'skipEnemyTurn'; count: number }>
  | Readonly<{ kind: 'swapCombatOrder' }>
  | Readonly<{ kind: 'reviveAlly'; healthPercent: number }>
  | Readonly<{ kind: 'teleportToRespawn' }>
  | Readonly<{ kind: 'loseMount' }>
  | Readonly<{
      kind: 'moveToZoneOfType'
      zoneType: TZoneType | 'sameAsCurrent'
    }>
  | Readonly<{
      kind: 'removeDebuffs'
      target: 'self' | 'allyInZone' | 'enemy'
    }>
  | Readonly<{ kind: 'removeBuffs'; target: 'self' | 'allyInZone' | 'enemy' }>

export type TDuration =
  | Readonly<{ kind: 'immediate' }>
  | Readonly<{ kind: 'whileSourceActive' }>
  | Readonly<{ kind: 'infinite' }>
  | Readonly<{ kind: 'untilThisCardDiscarded' }>
  | Readonly<{ kind: 'untilCardDiscarded'; cardId: string }>
  | Readonly<{ kind: 'untilHandCount'; count: number; op: TComparison }>
  | Readonly<{ kind: 'untilResourcesInLimbo'; count: number }>
  | Readonly<{ kind: 'untilEndOfTurn' }>
  | Readonly<{ kind: 'untilStartOfNextTurn' }>
  | Readonly<{ kind: 'forOwnTurns'; turns: number }>
  | Readonly<{ kind: 'untilEndOfNextPlayerTurn' }>
  | Readonly<{ kind: 'untilEndOfRound' }>
  | Readonly<{ kind: 'forRounds'; rounds: number }>
  | Readonly<{ kind: 'untilStartOfNextRound' }>
  | Readonly<{ kind: 'whileInThisZone' }>
  | Readonly<{ kind: 'untilLeaveZone' }>
  | Readonly<{ kind: 'untilEnterZoneType'; zoneTypes: readonly TZoneType[] }>
  | Readonly<{ kind: 'forZonesPassed'; count: number }>
  | Readonly<{ kind: 'untilEventEnd' }>
  | Readonly<{ kind: 'forEvents'; count: number }>
  | Readonly<{ kind: 'untilEventSuccess' }>
  | Readonly<{ kind: 'untilEventFailure' }>
  | Readonly<{ kind: 'untilNextCombatEnd' }>
  /** O que vier antes: o fim do próximo combate ou da vez do dono (REQ-382). */
  | Readonly<{ kind: 'untilCombatOrTurnEnd' }>
  | Readonly<{ kind: 'forCombats'; count: number }>
  | Readonly<{ kind: 'untilCombatWon' }>
  | Readonly<{ kind: 'untilEventPhaseEnd'; phase: TEventPhase }>
  | Readonly<{ kind: 'duringEventPhases'; phases: readonly TEventPhase[] }>
  | Readonly<{
      kind: 'untilZoneActionUsed'
      action: TZoneAction
      count: number
    }>
  | Readonly<{ kind: 'forZoneActions'; count: number }>
  | Readonly<{ kind: 'untilOwnCombatTurnEnd' }>
  | Readonly<{ kind: 'forOwnCombatTurns'; turns: number }>
  | Readonly<{ kind: 'forCombatCycles'; cycles: number }>
  | Readonly<{ kind: 'untilDamageTaken' }>
  | Readonly<{ kind: 'untilAttackMade' }>
  | Readonly<{ kind: 'untilAttackMissed' }>
  | Readonly<{ kind: 'untilAbilityUsed'; element: TElement | null }>
  | Readonly<{ kind: 'forAbilitiesUsed'; count: number }>
  | Readonly<{ kind: 'whileAbilityActive'; cardId: string | null }>
  | Readonly<{ kind: 'untilOtherResourceEffectActivated' }>
  | Readonly<{ kind: 'untilAnyEffectNullified' }>
  | Readonly<{ kind: 'whileEffectActive'; cardId: string; effectIndex: number }>
  | Readonly<{
      kind: 'whileAttributeInHand'
      attribute: TAttribute
      count: number
    }>
  | Readonly<{ kind: 'untilAttributeDiscarded'; attribute: TAttribute }>
  | Readonly<{
      kind: 'untilAttributeInDiscard'
      attribute: TAttribute
      count: number
    }>
  | Readonly<{ kind: 'untilKnockout' }>
  | Readonly<{
      kind: 'whileHealthThreshold'
      value: number
      op: TComparison
    }>
  | Readonly<{ kind: 'untilHandEmpty' }>
  | Readonly<{ kind: 'untilGoldSpent'; amount: number }>
  | Readonly<{ kind: 'whileResourceInInventory'; cardId: string }>
  | Readonly<{ kind: 'untilInventoryFull' }>
  | Readonly<{ kind: 'untilResourceOffered' }>
  | Readonly<{
      kind: 'whileHighestModifierIs'
      modifiers: readonly TModifier[]
    }>
  | Readonly<{ kind: 'untilVigorBelow'; value: number }>
  | (Readonly<{ kind: 'whileModifierComparison' }> & TModifierComparison)
  | Readonly<{ kind: 'whileHasClass'; classes: readonly TPlayerClass[] }>
  | Readonly<{ kind: 'untilSpecializationGained' }>
  | Readonly<{ kind: 'whileSinglePrimaryClass' }>
  | Readonly<{ kind: 'untilPartyEnd' }>
  | Readonly<{ kind: 'untilLeaveDimension' }>

export const EFFECT_LIMIT_SCOPES = ['combatTurn', 'combat', 'turn'] as const

/** Quantas vezes um efeito com gatilho resolve (REQ-347). */
export type TEffectLimit = Readonly<{
  uses: number
  per: (typeof EFFECT_LIMIT_SCOPES)[number]
}>

type TEffectBase = {
  /** pt-BR, não vazio, para exibir. */
  text: string
  /** `null` = sem gatilho. */
  trigger: TTrigger | null
  /** Vazio = sem custo. Pago na ordem. */
  cost: readonly TCost[]
  /** Pelo menos 1. Aplicadas na ordem. */
  activation: readonly TActivation[]
  duration: TDuration
  /** Ausente = sem limite. */
  limit?: TEffectLimit
}

/** README 13, 13.6: efeito de atributo aprimorado, equipamento e item. */
export type TEffect = Readonly<TEffectBase & { mark: TEffectMark | null }>

/** README 13.6: efeito de zona e de dimensão traz `polarity` no lugar de `mark`. */
export type TZoneEffect = Readonly<
  TEffectBase & { polarity: 'positive' | 'negative' }
>

export type TTriggerKind = TTrigger['kind']
export type TCostKind = TCost['kind']
export type TActivationKind = TActivation['kind']
export type TDurationKind = TDuration['kind']
