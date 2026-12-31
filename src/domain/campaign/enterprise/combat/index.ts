import { activeSpecializations } from '../specializations'
import type { RngState, SeededRng } from '@/core/rng/seeded-rng'
import { MODIFIERS } from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TCombatEventCard,
  TElement,
  TEnemy,
  TEnemyBehavior,
  TEnemyTargetPriority,
  TEquipmentSlot,
  TExecutableAbility,
  TModifier,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TAttackTarget } from '@/domain/campaign/enterprise/passive-effects'
import type { TGameConfigValues } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import type {
  TEffect,
  TEffectLimit,
  TEnemyInfo,
  TQuantity,
  TTrigger,
} from '@/domain/catalog/enterprise/value-objects/effect'
import { effectiveModifiers } from '../effective-modifiers'
import type { TPaymentRefusal } from '../effect-payment'
import type { TPlayerState } from '../entities/party-member'
import { strongerDebuff } from './debuff-boost'
import type { TAmplifyRefusal } from './payment'
import { capacitiesOf } from '../markets'
import type { TMountLimboSink } from '../mount'
import {
  abilityEffectDuration,
  abilityEffectStatus,
  applyAbilityEffect,
} from './abilities'
import {
  combatStatusesAfterTurn,
  statusesAfterAbility,
  type TPlayerStatus,
} from '../player-status'

export type TCombatRefusal =
  | Extract<TPaymentRefusal, { reason: 'paymentRestricted' }>
  | 'boostCardNotInHand'
  | 'boostCardNotEligible'
  | 'boostForbidden'
  | 'combatInProgress'
  | 'combatDecisionPending'
  | 'choicePending'
  | 'staleCombat'
  | 'staleCombatTurn'
  | 'wrongCombatPhase'
  | 'combatTargetUnavailable'
  | 'combatAbilityUnavailable'
  | 'noMount'
  | TPaymentRefusal['reason']
  | TAmplifyRefusal
  | 'notActivatable'
  | 'playerDown'
  | 'escapeForbidden'

type Participant = {
  id: string
  side: 'player' | 'enemy'
  celerity: number
  health: number
  /** Ataques a mais em cada turno (REQ-366). */
  extraAttacks?: number
}

/** Ataques com que o turno deste participante começa (REQ-366). */
export function attacksPerTurn(
  participants: readonly Participant[],
  actorId: string
): number {
  return 1 + (participants.find(({ id }) => id === actorId)?.extraAttacks ?? 0)
}

export function cycleOrder(participants: readonly Participant[]): string[] {
  return participants
    .filter(({ health }) => health > 0)
    .sort(
      (a, b) =>
        b.celerity - a.celerity ||
        Number(b.side === 'enemy') - Number(a.side === 'enemy')
    )
    .map(({ id }) => id)
}

export function advanceCombatTurn(input: {
  cycle: number
  order: readonly string[]
  actorId: string
  participants: readonly Participant[]
}) {
  const { cycle, order, actorId, participants } = input
  const living = new Set(
    participants.filter(({ health }) => health > 0).map(({ id }) => id)
  )
  const next = order
    .slice(order.indexOf(actorId) + 1)
    .find((id) => living.has(id))
  if (next !== undefined) return { cycle, order, actorId: next }
  const nextOrder = cycleOrder(participants)
  return { cycle: cycle + 1, order: nextOrder, actorId: nextOrder[0] ?? null }
}

const advantages: Record<TElement, readonly TElement[]> = {
  earth: ['electric', 'sonic', 'air'],
  water: ['fire', 'toxic', 'earth'],
  fire: ['frost', 'cosmic'],
  air: ['toxic', 'fire'],
  frost: ['water', 'organic'],
  electric: ['water', 'air'],
  organic: ['earth', 'water'],
  toxic: ['organic', 'blood'],
  arcane: ['draconic', 'spiritual', 'cosmic'],
  dark: ['psychic', 'arcane'],
  celestial: ['dark', 'toxic'],
  draconic: ['organic', 'frost'],
  cosmic: ['electric', 'celestial'],
  sonic: ['psychic', 'frost'],
  psychic: ['blood', 'spiritual', 'arcane'],
  blood: ['celestial', 'draconic', 'sonic'],
  spiritual: ['blood', 'dark'],
}

type DamageTarget = {
  id: string
  health: number
  defense: number
  evasion: number
  reflection: number
  element: TElement | null
  resistant: boolean
  immune: boolean
  shield: boolean
  vulnerable?: boolean
}

type DamageInput = {
  targets: readonly DamageTarget[]
  element: TElement | null
  config: TGameConfigValues

  elemental?: {
    inverted: boolean
    ignoreDisadvantage: boolean
    advantagePercent: number | undefined
    /** Bônus de efetividade do elemento por encantamento ligado (README 16.1, 25.3). */
    bonusPercent?: number
  }
} & (
  | { kind: 'effect'; amount: number }
  | {
      kind: 'attack'
      form: 'basic' | 'targeted' | 'projectile' | 'area'
      attack: number
      accuracy: number
      piercing: number
      projectileAccuracyIncluded?: boolean
    }
)

function hitChance(input: DamageInput, target: DamageTarget) {
  if (input.kind === 'effect' || input.form === 'area') return 1
  if (input.accuracy <= 0) return 0
  const accuracy =
    input.accuracy *
    (input.form === 'projectile' && !input.projectileAccuracyIncluded
      ? 1 + input.config.projectileAccuracyBonusPercent / 100
      : 1)
  return accuracy / (accuracy + target.evasion)
}
function onHit(input: DamageInput, target: DamageTarget) {
  const { config, element } = input
  let damage: number
  if (input.kind === 'effect') {
    damage = input.amount
  } else {
    damage = Math.max(
      0,
      input.attack - Math.max(0, target.defense - input.piercing)
    )
    if (input.form === 'area') damage *= config.areaDamagePercent / 100
    if (input.form === 'projectile' && target.shield)
      damage *= config.shieldProjectileDamagePercent / 100
  }
  if (element !== null) {
    if (target.immune) damage = 0
    if (target.resistant) damage /= 2
    const relation = elementalRelation(
      element,
      target.element,
      input.elemental?.inverted
    )
    // Vantagem ou desvantagem e o bônus de equipamento somam num fator só (16.1).
    let percent = input.elemental?.bonusPercent ?? 0
    if (relation === 1 || target.vulnerable)
      percent +=
        input.elemental?.advantagePercent ?? config.elementAdvantageBonusPercent
    else if (relation === -1 && !input.elemental?.ignoreDisadvantage)
      percent -= config.elementDisadvantagePenaltyPercent
    if (percent !== 0) damage *= (100 + percent) / 100
  }
  const rounded = Math.floor(damage)
  const reflectedDamage =
    input.kind === 'attack' ? Math.min(rounded, target.reflection) : 0

  return { damage: rounded - reflectedDamage, reflectedDamage }
}
export function estimateCombatDamage(input: DamageInput) {
  return input.targets
    .filter((t) => t.health > 0)
    .map((target) => {
      const probability = hitChance(input, target)
      const hit = onHit(input, target)
      return {
        targetId: target.id,
        probability,
        damage: hit.damage * probability,
        reflectedDamage: hit.reflectedDamage * probability,
      }
    })
}
export function resolveCombatDamage(
  input: DamageInput & { roll: () => number }
) {
  return input.targets
    .filter((t) => t.health > 0)
    .map((target) => {
      const hit =
        input.kind === 'effect'
          ? null
          : input.form === 'area' ||
            (input.accuracy > 0 && input.roll() < hitChance(input, target))
      return {
        targetId: target.id,
        hit,
        ...(hit === false
          ? { damage: 0, reflectedDamage: 0 }
          : onHit(input, target)),
      }
    })
}

/** O elemento tem vantagem contra o do alvo (README 16.1). */
export function hasElementalAdvantage(
  element: TElement,
  target: TElement | null
): boolean {
  return elementalRelation(element, target) === 1
}

function elementalRelation(
  element: TElement,
  target: TElement | null,
  inverted = false
) {
  if (target === null) return 0
  const relation = advantages[element].includes(target)
    ? 1
    : advantages[target].includes(element)
      ? -1
      : 0
  return inverted ? -relation : relation
}

export function elementalRules(
  statuses: readonly TPlayerStatus[],
  bonusPercent?: number,
  passiveAdvantage: readonly number[] = []
) {
  const entries = statuses.flatMap(({ activation }) => activation)
  // Entre passivos e status vale o maior (REQ-357).
  const advantages = [
    ...passiveAdvantage,
    ...entries.flatMap((entry) =>
      entry.kind === 'elementalAdvantageOverride' ? [entry.percent] : []
    ),
  ]
  return {
    bonusPercent,
    inverted: entries.some(({ kind }) => kind === 'invertElementalRelations'),
    ignoreDisadvantage: entries.some(
      ({ kind }) => kind === 'ignoreElementalDisadvantage'
    ),
    advantagePercent: advantages.length ? Math.max(...advantages) : undefined,
  }
}

/** As regras do jogador ao usar este elemento, com o que vem das fontes dele. */
export function playerElementalRules(
  player: Pick<
    CombatPlayer,
    'statuses' | 'elementBonuses' | 'elementalAdvantages'
  >,
  element: TElement | null
) {
  return elementalRules(
    player.statuses ?? [],
    element ? player.elementBonuses?.[element] : undefined,
    player.elementalAdvantages
  )
}

type CombatEnemy = {
  revealedInfo: readonly TEnemyInfo[]
  id: string
  blockIndex: number
  health: number
  maxHealth: number
  vigor: number | null
  element: TElement | null
  effectiveModifiers: Readonly<Record<TModifier, number>>
  statuses: readonly TPlayerStatus[]
  skippedTurns?: number
  /** REQ-290: quantas fases já começaram. */
  phase: number
  announcement: TEnemyAnnouncement | null
}

/** REQ-291: a habilidade que o inimigo usa no próximo turno dele. */
export type TEnemyAnnouncement = {
  abilityId: string
  targetIds: readonly string[]
}

export type TCombatState = {
  finalBoss?: boolean
  group?: {
    priority: readonly string[]
    participants: readonly CombatGroupParticipant[]
    lastAttacker: Readonly<Record<string, string>>
    attacksThisCycle?: Readonly<Record<string, readonly string[]>>
    reactionMemberId?: string
    /** O ciclo espera as reações de `areaReactions` para virar (REQ-351). */
    cycleEnding?: true
    areaReactions?: readonly {
      memberId: string
      notices: readonly CombatNotice[]
    }[]
  }
  id: string
  card: TCombatEventCard
  memberId: string
  cycle: number
  maxCycles: number
  order: readonly string[]
  turn: {
    id: string
    actorId: string
    phase: 'prepare' | 'attack'
    attacksRemaining: number
    enemyAbilitiesResolved?: number
    /** O alvo é escolhido uma vez por turno (README B.30 b). */
    targetMemberId?: string
  }
  enemies: readonly CombatEnemy[]
  abilityUsage?: readonly CombatAbilityUsage[]
  /** Usos dos efeitos com `limit` neste combate (REQ-347). */
  effectUsage?: readonly CombatEffectUsage[]
  /**
   * Jogadores que já atacaram e inimigos que já agiram (REQ-364). Ausente num
   * combate salvo antes do registro: ninguém tem mais o primeiro ataque.
   */
  struck?: readonly string[]
  /** Redução que os jogadores de pé impõem a todos os inimigos (REQ-368). */
  enemyAura?: readonly { modifier: TModifier; amount: number }[]
  actedThisCycle?: readonly string[]
}

type CombatEffectUsage = {
  memberId: string
  /** Fonte e índice do efeito. */
  key: string
  uses: number
  turnId: string
  turnUses: number
}

export function effectLimitReached(
  state: TCombatState,
  key: string,
  limit: TEffectLimit | undefined
): boolean {
  if (!limit) return false
  const usage = state.effectUsage?.find(
    (entry) => entry.memberId === state.memberId && entry.key === key
  )
  if (!usage) return false
  if (limit.per === 'combat') return usage.uses >= limit.uses
  return usage.turnId === state.turn.id && usage.turnUses >= limit.uses
}

export function registerEffectUse(
  state: TCombatState,
  key: string
): TCombatState {
  const { memberId, turn } = state
  const isOwn = (entry: CombatEffectUsage) =>
    entry.memberId === memberId && entry.key === key
  const previous = state.effectUsage?.find(isOwn)
  return {
    ...state,
    effectUsage: [
      ...(state.effectUsage ?? []).filter((entry) => !isOwn(entry)),
      {
        memberId,
        key,
        uses: (previous?.uses ?? 0) + 1,
        turnId: turn.id,
        turnUses: previous?.turnId === turn.id ? previous.turnUses + 1 : 1,
      },
    ],
  }
}

export type CombatGroupParticipant = {
  memberId: string
  condition: 'standing' | 'knockedOut' | 'escaped'
  knockedOut: boolean
  revived: boolean
  peakDelta: number
  vigorDelta: number
}

type CombatAbilityUsage = {
  actorId: string
  /** `null` para inimigo e para a montaria (com `mountAbility`; D-150 b). */
  equipmentSlot: TEquipmentSlot | null
  mountAbility?: true
  abilityId: string
  sourceCardId: string
  element: TElement | null
  uses: number
  cooldown: number
  charges: number | null
  channelHealth: number | null
  activeUntilCycle: number | null
}

export type TCombatUpdate = { combatId: string } & (
  | { type: 'combatParticipantKnockedOut'; memberId: string }
  | { type: 'combatParticipantRevived'; memberId: string }
  | {
      type: 'combatInviteOpened'
      initiatorMemberId: string
      inviteeMemberId: string
    }
  | {
      type: 'combatInviteAnswered'
      initiatorMemberId: string
      inviteeMemberId: string
      accept: boolean
    }
  | {
      type: 'combatRosterConfirmed'
      initiatorMemberId: string
      participantMemberIds: string[]
      declinedMemberIds: string[]
    }
  | {
      type: 'combatStarted'
      cardId: string
      cardTitle: string
      participants: (
        | { type: 'player'; id: string; name: string }
        | {
            type: 'enemy'
            id: string
            name: string
            blockIndex: number
          }
      )[]
    }
  | {
      type: 'combatTurnStarted'
      actorId: string
      turnId: string
      cycle: number
    }
  | {
      type: 'combatAbilityUsed'
      actorId: string
      abilityId: string
      equipmentSlot: TEquipmentSlot | null
      mountAbility: boolean
      /** REQ-254: unidades de Amplificar pagas neste uso (0 sem Amplificar). */
      amplifiedUnits: number
      /** REQ-313: alvos na ordem de resolução, antes de saber quem foi acertado. */
      targetIds: string[]
    }
  | {
      type: 'combatEnemyInfoRevealed'
      actorId: string
      targetIds: string[]
      info: readonly TEnemyInfo[]
    }
  | {
      type: 'combatEffectActivated'
      actorId: string
      effectId: string
      text: string
      cardId: string | null
      targetIds: string[]
    }
  | {
      type: 'combatHealthChanged'
      /** Quem usou a habilidade ou o efeito; `null` sem autor. */
      actorId: string | null
      targetId: string
      amount: number
      targetHealth: number
    }
  | { type: 'combatPhaseEntered'; actorId: string; phase: number }
  | {
      type: 'combatAbilityAnnounced'
      actorId: string
      abilityId: string
      targetIds: string[]
    }
  | {
      type: 'combatAnnouncementCanceled'
      actorId: string
      abilityId: string
      reason: 'silenced' | 'turnSkipped' | 'noTarget' | 'unavailable'
    }
  | {
      type: 'combatAttackBoosted'
      actorId: string
      targetId: string
      cards: { copyId: string; cardId: string }[]
      bonusPercent: number
    }
  | {
      type: 'combatDamageResolved'
      actorId: string | null
      targetId: string
      source: 'attack' | 'ability' | 'effect'
      hit: boolean | null
      damage: number
      reflectedDamage: number
      targetHealth: number
      actorHealth: number | null
    }
  | {
      type: 'combatEscapeAttempted'
      actorId: string
      naturalRoll: number | null
      total: number | null
      threshold: number
      vigorSpent: number
      succeeded: boolean
    }
  | { type: 'combatRewardDelivered'; memberId: string; rewardId: string }
  | {
      type: 'combatGoldRolled'
      memberId: string
      text: string
      roll: number
      minimum: number
      /** O que entrou na bolsa. */
      gold: number
    }
  | { type: 'combatEnded'; result: import('../entities/party').TCombatResult }
)

export type CombatPlayer = {
  health: number
  modifiers: Readonly<Record<TModifier, number>>
  /** Só com um bônus que depende do alvo: os modificadores no ataque contra ele (REQ-354). */
  modifiersAgainst?: (
    target: TAttackTarget
  ) => Readonly<Record<TModifier, number>>
  shield?: boolean
  passiveDefenses?: TEffect['activation']
  projectileAccuracyIncluded?: boolean
  statuses?: readonly TPlayerStatus[]
  brokenEquipment?: readonly TEquipmentSlot[]
  /** Bônus de efetividade por elemento dos encantamentos ligados (REQ-148). */
  elementBonuses?: Readonly<Partial<Record<TElement, number>>>
  /** `elementalAdvantageOverride` passivos das fontes em uso (REQ-357). */
  elementalAdvantages?: readonly number[]
  /** `extraAttack` passivos: ataques a mais no turno que começar agora (REQ-366). */
  extraAttacks?: number
  /** O que ele soma aos debuffs que aplica em inimigos (REQ-376). */
  debuffBoost?: Readonly<{ amount: number; cycles: number }>
  /** Redução dele nos inimigos; em grupo, quem junta as de todos é o agregado (REQ-368). */
  enemyAura?: TCombatState['enemyAura']
  equippedSlots?: readonly TEquipmentSlot[]
  snapshot?: TPlayerState
  boostedAttack?: number
  update?: (update: TCombatUpdate) => void
  withSnapshot?: (player: TPlayerState) => CombatPlayer
  /** Recebe o que vai ao limbo ao perder a montaria (REQ-163). */
  limbo?: TMountLimboSink
  reactionPending?: () => boolean
  react?: (
    fighter: CombatPlayer,
    state: TCombatState,
    notices: readonly CombatNotice[],
    rng: SeededRng
  ) => { fighter: CombatPlayer; rng: SeededRng; state?: TCombatState }
  refresh?: (
    health: number,
    statuses: readonly TPlayerStatus[],
    broken: readonly TEquipmentSlot[]
  ) => CombatPlayer
}

/** Modificadores do ataque contra este alvo (REQ-354). */
export function modifiersAgainst(
  attacker: Pick<CombatPlayer, 'modifiers' | 'modifiersAgainst'>,
  target: TAttackTarget
): CombatPlayer['modifiers'] {
  return attacker.modifiersAgainst?.(target) ?? attacker.modifiers
}

/** O inimigo como alvo de quem está em `state.memberId`. */
export function attackTarget(
  state: Pick<TCombatState, 'card' | 'memberId' | 'struck'>,
  {
    id,
    blockIndex,
    health,
    maxHealth,
  }: Pick<CombatEnemy, 'id' | 'blockIndex' | 'health' | 'maxHealth'>
): TAttackTarget {
  const { card, memberId, struck } = state
  return {
    enemyTypes: card.enemies[blockIndex].enemyTypes,
    health,
    maxHealth,
    firstStrike:
      struck !== undefined &&
      !struck.includes(memberId) &&
      !struck.includes(id),
  }
}

export function withStruck(state: TCombatState, id: string): TCombatState {
  return state.struck && !state.struck.includes(id)
    ? { ...state, struck: [...state.struck, id] }
    : state
}

export type HealthReport = (
  actorId: string | null,
  targetId: string,
  before: number,
  after: number
) => void

/** REQ-314 (D-234): o saldo de um pagamento ou de um efeito; 0 não gera. */
export function healthReporter(
  update: CombatPlayer['update'],
  combatId: string
): HealthReport {
  return (actorId, targetId, before, after) => {
    if (before === after) return
    update?.({
      type: 'combatHealthChanged',
      combatId,
      actorId,
      targetId,
      amount: after - before,
      targetHealth: after,
    })
  }
}

export function combatTurnStarted(state: TCombatState): TCombatUpdate {
  return {
    type: 'combatTurnStarted',
    combatId: state.id,
    actorId: state.turn.actorId,
    turnId: state.turn.id,
    cycle: state.cycle,
  }
}

function reportDamage(
  player: CombatPlayer,
  state: TCombatState,
  actorId: string,
  source: 'attack' | 'ability' | 'effect',
  result: ReturnType<typeof resolveCombatDamage>[number],
  playerHealth: number
) {
  const health = (id: string) =>
    id === state.memberId
      ? playerHealth
      : state.enemies.find((enemy) => enemy.id === id)!.health
  player.update?.({
    type: 'combatDamageResolved',
    combatId: state.id,
    actorId,
    source,
    ...result,
    targetHealth: health(result.targetId),
    actorHealth: health(actorId),
  })
}

/** REQ-290 e REQ-291: fases iniciadas e anúncios cancelados entre dois estados. */
function reportEnemyChanges(
  player: CombatPlayer,
  before: TCombatState,
  after: TCombatState
) {
  after.enemies.forEach((enemy, index) => {
    const previous = before.enemies[index]
    const actor = { combatId: after.id, actorId: enemy.id }
    for (let phase = previous.phase + 1; phase <= enemy.phase; phase++)
      player.update?.({ type: 'combatPhaseEntered', ...actor, phase })
    if (previous.announcement && !enemy.announcement && enemy.health > 0)
      player.update?.({
        type: 'combatAnnouncementCanceled',
        ...actor,
        abilityId: previous.announcement.abilityId,
        reason: abilitiesNullified(enemy) ? 'silenced' : 'turnSkipped',
      })
  })
}

export type CombatNotice =
  | { type: 'enemyAttack'; behavior: TEnemyBehavior }
  | { type: 'elementDamage'; element: TElement }
  | { type: 'enemyDefeated'; id: string }
  | { type: 'elementalAdvantage' }
  | { type: 'elementAbilityDamage'; element: TElement }
  | { type: 'basicAttack'; firstOfTurn: boolean }
  | { type: 'combatCycleEnded' }
  | { type: 'lifeCostPaid' }

export function enemyDefeatNotices(
  before: TCombatState,
  after: TCombatState
): CombatNotice[] {
  return before.enemies.flatMap((previous, index) =>
    previous.health > 0 && after.enemies[index].health === 0
      ? [{ type: 'enemyDefeated', id: previous.id }]
      : []
  )
}

function notifyCombat(
  player: CombatPlayer,
  health: number,
  statuses: readonly TPlayerStatus[],
  brokenEquipment: readonly TEquipmentSlot[],
  state: TCombatState,
  notices: readonly CombatNotice[],
  rng: SeededRng
) {
  const fighter = player.refresh?.(health, statuses, brokenEquipment) ?? {
    ...player,
    health,
    statuses,
    brokenEquipment,
  }
  return health > 0 && notices.length && fighter.react
    ? fighter.react(fighter, state, notices, rng)
    : { fighter, rng, state }
}

/** Slot do equipamento, `'mount'` (habilidade da montaria) ou `null` (inimigo). */
type TUsageSlot = TEquipmentSlot | 'mount' | null

export function usageMatchesSlot(
  entry: Pick<CombatAbilityUsage, 'equipmentSlot' | 'mountAbility'>,
  slot: TUsageSlot
) {
  return slot === 'mount'
    ? entry.mountAbility === true
    : entry.equipmentSlot === slot && entry.mountAbility !== true
}

export function combatAbilityUsage(
  state: TCombatState,
  actorId: string,
  equipmentSlot: TUsageSlot,
  abilityId: string
) {
  return state.abilityUsage?.find(
    (entry) =>
      entry.actorId === actorId &&
      usageMatchesSlot(entry, equipmentSlot) &&
      entry.abilityId === abilityId
  )
}

/** REQ-255: o uso completa as cargas (ou a habilidade não é Canalizada); só nele o Amplificar existe. */
export function releasesCharges(
  ability: Pick<TExecutableAbility, 'channel'>,
  previousCharges: number | null | undefined
) {
  return (
    ability.channel === null ||
    (previousCharges ?? 0) + 1 >= ability.channel.chargesRequired
  )
}

export function registerCombatAbility(
  state: TCombatState,
  actorId: string,
  slot: TUsageSlot,
  ability: TExecutableAbility,
  health: number,
  sourceCardId = state.card.id
) {
  const previous = combatAbilityUsage(state, actorId, slot, ability.id)
  const channel = ability.channel
  const nextCharge = (previous?.charges ?? 0) + 1
  const charging = !releasesCharges(ability, previous?.charges)
  const usage = {
    actorId,
    equipmentSlot: slot === 'mount' ? null : slot,
    ...(slot === 'mount' && { mountAbility: true as const }),
    abilityId: ability.id,
    sourceCardId,
    element: ability.element,
    uses: (previous?.uses ?? 0) + 1,
    cooldown: ability.cooldown + (ability.cooldown > 0 ? 1 : 0),
    charges: channel ? (charging ? nextCharge : 0) : null,
    channelHealth: charging ? (previous?.channelHealth ?? health) : null,
    activeUntilCycle:
      ability.form === 'continuous'
        ? state.cycle +
          (ability.duration?.kind === 'forOwnCombatTurns'
            ? ability.duration.turns
            : ability.duration?.kind === 'forCombatCycles'
              ? ability.duration.cycles
              : 1)
        : null,
  }
  return {
    charging,
    state: {
      ...state,
      abilityUsage: [
        ...(state.abilityUsage ?? []).filter((entry) => entry !== previous),
        usage,
      ],
    },
  }
}

function interruptChannel(
  state: TCombatState,
  actorId: string,
  damage: number,
  config: TGameConfigValues
) {
  if (
    !state.abilityUsage?.some(
      (entry) => entry.actorId === actorId && entry.charges
    )
  )
    return state
  return {
    ...state,
    abilityUsage: state.abilityUsage.map((entry) =>
      entry.actorId === actorId &&
      entry.channelHealth !== null &&
      damage * 100 > entry.channelHealth * config.channelInterruptDamagePercent
        ? { ...entry, charges: 0, channelHealth: null }
        : entry
    ),
  }
}

function participantsOf(
  state: Pick<TCombatState, 'memberId' | 'enemies'>,
  player: CombatPlayer
): Participant[] {
  return [
    {
      id: state.memberId,
      side: 'player',
      health: player.health,
      celerity: player.modifiers.celerity,
      extraAttacks: player.extraAttacks,
    },
    ...state.enemies.map((enemy): Participant => ({
      id: enemy.id,
      side: 'enemy',
      health: enemy.health,
      celerity: enemy.effectiveModifiers.celerity,
    })),
  ]
}

export function createCombat(
  id: string,
  card: TCombatEventCard,
  memberId: string,
  player: CombatPlayer,
  config: TGameConfigValues
): TCombatState {
  const printedEnemies = card.enemies.map((enemy, blockIndex): CombatEnemy => ({
    id: `${id}:enemy:${blockIndex}`,
    blockIndex,
    health: enemy.health,
    maxHealth: enemy.health,
    vigor: enemy.vigor,
    element: enemy.element,
    effectiveModifiers: enemy.modifiers,
    revealedInfo: [],
    statuses: [],
    phase: 0,
    announcement: null,
  }))
  const enemies = printedEnemies.map((enemy) =>
    enemyWithModifiers(
      { card, enemies: printedEnemies, enemyAura: player.enemyAura },
      enemy,
      config
    )
  )
  const participants = participantsOf({ memberId, enemies }, player)
  const order = cycleOrder(participants)
  return {
    id,
    card,
    memberId,
    cycle: 1,
    maxCycles: config.maxCombatCycles,
    order,
    enemies,
    struck: [],
    ...(player.enemyAura?.length && { enemyAura: player.enemyAura }),
    turn: {
      id: `${id}:turn:1:0`,
      actorId: order[0] ?? memberId,
      phase: 'prepare',
      attacksRemaining: attacksPerTurn(participants, order[0] ?? memberId),
    },
  }
}

export function combatIsTerminal(
  state: TCombatState,
  playerHealth: number
): boolean {
  return (
    playerHealth === 0 ||
    state.enemies.every(({ health }) => health === 0) ||
    state.cycle > state.maxCycles
  )
}

export function combatAttackTargets(
  state: TCombatState,
  playerHealth: number
): string[] {
  if (
    state.turn.actorId !== state.memberId ||
    state.turn.attacksRemaining === 0 ||
    combatIsTerminal(state, playerHealth)
  )
    return []
  return state.enemies.filter(({ health }) => health > 0).map(({ id }) => id)
}

export function nextCombatTurn(
  state: TCombatState,
  participants: readonly Participant[]
): TCombatState {
  const living = new Set(
    participants.filter(({ health }) => health > 0).map(({ id }) => id)
  )
  const acted = [
    ...(state.actedThisCycle ??
      state.order.slice(0, state.order.indexOf(state.turn.actorId))),
    state.turn.actorId,
  ]
  const nextActor = state.order.find(
    (id) => living.has(id) && !acted.includes(id)
  )
  if (state.group && nextActor) {
    for (const id of state.order.slice(0, state.order.indexOf(nextActor))) {
      if (!living.has(id) && !acted.includes(id)) acted.push(id)
    }
  }
  const order = nextActor ? state.order : cycleOrder(participants)
  const next = {
    cycle: state.cycle + (nextActor ? 0 : 1),
    order,
    actorId: nextActor ?? order[0] ?? null,
  }
  if (next.actorId === null) return state
  return {
    ...state,
    cycle: next.cycle,
    order: next.order,
    actedThisCycle: nextActor ? acted : [],
    ...(!nextActor &&
      state.group?.attacksThisCycle && {
        group: { ...state.group, attacksThisCycle: {} },
      }),
    ...(state.abilityUsage
      ? {
          abilityUsage: state.abilityUsage.map((entry) =>
            entry.actorId === next.actorId
              ? { ...entry, uses: 0, cooldown: Math.max(0, entry.cooldown - 1) }
              : entry
          ),
        }
      : {}),
    turn: {
      id: `${state.id}:turn:${next.cycle}:${next.order.indexOf(next.actorId)}`,
      actorId: next.actorId,
      phase: 'prepare',
      attacksRemaining: attacksPerTurn(participants, next.actorId),
    },
  }
}

/** REQ-290: o bloco impresso com as fases já iniciadas e sem as habilidades bloqueadas. */
export function currentEnemyBlock(
  state: Pick<TCombatState, 'card'>,
  { blockIndex, phase }: Pick<CombatEnemy, 'blockIndex' | 'phase'>
): TEnemy {
  const block = state.card.enemies[blockIndex]
  if (!block.phases) return block
  const locked = new Set(
    block.phases.slice(phase).flatMap(({ abilityIds }) => abilityIds ?? [])
  )
  return block.phases.slice(0, phase).reduce<TEnemy>(
    (current, entered) => {
      const { abilityPriority, targetPriority } = entered
      const modifiers = { ...current.modifiers }
      for (const modifier of MODIFIERS)
        modifiers[modifier] += entered.modifiers?.[modifier] ?? 0
      return {
        ...current,
        modifiers,
        behavior: entered.behavior ?? current.behavior,
        combatRules: {
          ...current.combatRules,
          ...(abilityPriority && { abilityPriority }),
          ...(targetPriority && { targetPriority }),
        },
      }
    },
    {
      ...block,
      abilities: block.abilities.filter(
        ({ id }) => id === undefined || !locked.has(id)
      ),
    }
  )
}

/**
 * REQ-338 (D-247): lido da Passiva em vigor, sem status. Anular habilidades ou
 * remover buffs não o suspende.
 */
export function forbidsAttackBoost(
  state: Pick<TCombatState, 'card'>,
  enemy: Pick<CombatEnemy, 'blockIndex' | 'phase'>
): boolean {
  return currentEnemyBlock(state, enemy).abilities.some(
    (ability) =>
      ability.id !== undefined &&
      ability.form === 'passive' &&
      ability.effects.some(({ activation }) =>
        activation.some(({ kind }) => kind === 'forbidAttackBoost')
      )
  )
}

/** Os alvos do ataque que aceitam Reforço (CONTRATO FEAT-59; REQ-338). */
export function combatBoostTargets(
  state: TCombatState,
  playerHealth: number
): string[] {
  const forbidden = new Set(
    state.enemies
      .filter((enemy) => forbidsAttackBoost(state, enemy))
      .map(({ id }) => id)
  )
  return combatAttackTargets(state, playerHealth).filter(
    (id) => !forbidden.has(id)
  )
}

function abilitiesNullified({ statuses }: Pick<CombatEnemy, 'statuses'>) {
  return statuses.some(({ activation }) =>
    activation.some(
      ({ kind }) => kind === 'silenceEnemy' || kind === 'nullifyAbilities'
    )
  )
}

/**
 * REQ-290 e REQ-291: inicia as fases que a vida atual alcançou (os limites são
 * decrescentes) e cancela o anúncio de quem caiu, foi silenciado ou perde o turno.
 */
function settleEnemy(
  state: Pick<TCombatState, 'card'>,
  enemy: CombatEnemy
): CombatEnemy {
  const { health, maxHealth } = enemy
  const reached =
    health === 0
      ? 0
      : (state.card.enemies[enemy.blockIndex].phases ?? []).filter(
          ({ healthBelowPercent }) =>
            health * 100 < healthBelowPercent * maxHealth
        ).length
  return {
    ...enemy,
    phase: Math.max(enemy.phase, reached),
    announcement:
      health === 0 || enemy.skippedTurns || abilitiesNullified(enemy)
        ? null
        : enemy.announcement,
  }
}

/** A redução dos jogadores (REQ-368), só para a conta: não é status do inimigo. */
function enemyAuraStatuses({ enemyAura }: Pick<TCombatState, 'enemyAura'>) {
  if (!enemyAura?.length) return []
  const status = abilityEffectStatus(
    {
      text: '',
      activation: [{ kind: 'modifierFlat', changes: enemyAura }],
      duration: { kind: 'infinite' },
      mark: 'debuff',
    },
    'enemyAura',
    'enemyAura',
    0
  )
  return status ? [status] : []
}

/** Troca a redução dos jogadores e refaz os inimigos, se ela mudou (REQ-368). */
export function withEnemyAura(
  state: TCombatState,
  enemyAura: NonNullable<TCombatState['enemyAura']>,
  config: TGameConfigValues
): TCombatState {
  const current = state.enemyAura ?? []
  if (
    current.length === enemyAura.length &&
    current.every(({ modifier, amount }) =>
      enemyAura.some(
        (entry) => entry.modifier === modifier && entry.amount === amount
      )
    )
  )
    return state
  const changed = { ...state, enemyAura }
  return {
    ...changed,
    enemies: changed.enemies.map((enemy) =>
      enemyWithModifiers(changed, enemy, config)
    ),
  }
}

export function enemyWithModifiers(
  state: Pick<TCombatState, 'card' | 'enemies' | 'abilityUsage' | 'enemyAura'>,
  current: CombatEnemy,
  config: TGameConfigValues
): CombatEnemy {
  const enemy = settleEnemy(state, current)
  const block = currentEnemyBlock(state, enemy)
  const statuses = enemy.statuses.map((status) => ({
    ...status,
    activation: status.activation.map((effect) =>
      effect.kind === 'enemyModifierFlat'
        ? { ...effect, kind: 'modifierFlat' as const }
        : effect
    ),
  }))
  const passive = block.abilities.flatMap((ability) =>
    ability.id !== undefined &&
    ability.form === 'passive' &&
    ability.timing !== 'outsideCombat'
      ? ability.effects.flatMap((effect, index) => {
          if (effect.cost.length > 0) return []
          const trigger = effect.trigger
          if (trigger !== null) {
            if (enemy.health === 0) return []
            if (trigger.kind === 'whileEnemyCount') {
              const living = state.enemies.filter(
                ({ health }) => health > 0
              ).length
              const { count, op } = trigger
              const matches = {
                eq: living === count,
                lt: living < count,
                lte: living <= count,
                gt: living > count,
                gte: living >= count,
              }[op]
              if (!matches) return []
            } else if (trigger.kind === 'whileUsedAbilitiesSameElement') {
              const used =
                state.abilityUsage?.filter(
                  ({ actorId }) => actorId === enemy.id
                ) ?? []
              const element = used[0]?.element
              if (
                element == null ||
                !used.every((entry) => entry.element === element)
              )
                return []
            } else {
              return []
            }
          }
          const status = abilityEffectStatus(
            {
              ...effect,
              duration: { kind: 'infinite' },
              mark: effect.mark ?? 'buff',
            },
            ability.id,
            `${enemy.id}:${ability.id}:${index}`,
            index
          )
          return status ? [status] : []
        })
      : []
  )
  return {
    ...enemy,
    effectiveModifiers: effectiveModifiers({
      modifiers: block.modifiers,
      peak: 0,
      equipment: [],
      statuses: [...passive, ...statuses, ...enemyAuraStatuses(state)],
      combat: {
        exhaustionPenaltyPercent:
          enemy.vigor === 0 ? config.exhaustionPenaltyPercent : 0,
      },
    }),
  }
}

function refreshEnemyCountModifiers(
  before: TCombatState,
  after: TCombatState,
  config: TGameConfigValues
) {
  if (
    before.enemies.every(
      ({ health }, index) => health > 0 === after.enemies[index].health > 0
    )
  )
    return after
  return {
    ...after,
    enemies: after.enemies.map((enemy) =>
      enemyWithModifiers(after, enemy, config)
    ),
  }
}

function attackDamage(
  state: TCombatState,
  id: string,
  amount: number,
  config: TGameConfigValues,
  player: CombatPlayer
) {
  const damaged = damageEnemy(state, id, amount, config)
  if (amount <= 0) return damaged
  for (const { source, effects } of activeSpecializations(
    player.snapshot?.specializations
  )) {
    const index = effects.findIndex((e) =>
      e.activation.some((a) => a.kind === 'poisonOnAttack')
    )
    if (index < 0) continue
    const status = abilityEffectStatus(
      {
        ...effects[index],
        mark: 'debuff',
        duration: { kind: 'forOwnCombatTurns', turns: 3 },
      },
      source,
      state.id + ':poison:' + id,
      index
    )!
    return {
      ...damaged,
      enemies: damaged.enemies.map((enemy) =>
        enemy.id === id && enemy.health > 0
          ? {
              ...enemy,
              statuses: [
                ...enemy.statuses.filter((s) => s.statusId !== status.statusId),
                status,
              ],
            }
          : enemy
      ),
    }
  }
  return damaged
}
export function tickPoison(
  state: TCombatState,
  config: TGameConfigValues,
  report: HealthReport
) {
  const target = state.enemies.find((e) => e.id === state.turn.actorId)
  if (
    !target?.health ||
    !target.statuses.some((s) =>
      s.activation.some((a) => a.kind === 'poisonOnAttack')
    )
  )
    return state
  const next = damageEnemy(state, target.id, 3, config)
  const after = next.enemies.find((e) => e.id === target.id)?.health ?? 0
  report(null, target.id, target.health, after)
  return next
}

export function damageEnemy(
  state: TCombatState,
  id: string,
  damage: number,
  config: TGameConfigValues,
  element: TElement | null = null
) {
  const damaged = refreshEnemyCountModifiers(
    state,
    interruptChannel(
      {
        ...state,
        enemies: state.enemies.map((enemy) =>
          enemy.id === id
            ? enemyWithModifiers(
                state,
                {
                  ...enemy,
                  health: Math.max(0, enemy.health - damage),
                  statuses:
                    damage > 0
                      ? enemy.statuses.filter(
                          ({ duration }) => duration.kind !== 'untilDamageTaken'
                        )
                      : enemy.statuses,
                },
                config
              )
            : enemy
        ),
      },
      id,
      damage,
      config
    ),
    config
  )
  return reactToElementDamage(damaged, id, damage, element, config)
}

function reactToElementDamage(
  state: TCombatState,
  id: string,
  damage: number,
  element: TElement | null,
  config: TGameConfigValues,
  report?: HealthReport
) {
  if (damage <= 0 || element === null) return state
  return resolveEnemyAbilityTriggers(
    state,
    id,
    config,
    (trigger) =>
      trigger?.kind === 'onElementDamageTaken' &&
      (trigger.element === null || trigger.element === element),
    undefined,
    report
  )
}

export function elementalDefense(
  statuses: readonly TPlayerStatus[],
  element: TElement | null,
  passive: TEffect['activation'] = []
) {
  const activations = statuses
    .flatMap(({ activation }) => activation)
    .concat(passive)
  return {
    resistant: activations.some(
      (item) => item.kind === 'elementResistance' && item.element === element
    ),
    immune: activations.some(
      (item) => item.kind === 'elementImmunity' && item.element === element
    ),
    vulnerable: activations.some(
      (item) => item.kind === 'elementVulnerability' && item.element === element
    ),
  }
}

export function applyEnemyEffect(
  state: TCombatState,
  enemy: CombatEnemy,
  effect: TEffect,
  statusId: string,
  index: number,
  config: TGameConfigValues,
  sourceCardId: Parameters<typeof abilityEffectStatus>[1] = state.card.id
) {
  let changed = settleEnemy(state, enemy)
  for (const activation of effect.activation) {
    switch (activation.kind) {
      case 'heal':
        changed = {
          ...changed,
          health: Math.min(
            changed.maxHealth,
            changed.health + activation.amount
          ),
        }
        break
      case 'loseLife':
        changed = settleEnemy(state, {
          ...changed,
          health:
            activation.amount === 'halfHealth'
              ? Math.ceil(changed.health / 2)
              : Math.max(0, changed.health - activation.amount),
        })
        break
      case 'restoreVigor':
        if (changed.vigor !== null)
          changed = {
            ...changed,
            vigor: Math.min(
              state.card.enemies[enemy.blockIndex].vigor ?? 0,
              changed.vigor + activation.amount
            ),
          }
        break
      case 'removeEnemyElement':
        changed = { ...changed, element: null }
        break
      case 'defeatEnemy':
        changed = { ...changed, health: 0 }
        break
      case 'skipEnemyTurn':
        changed = {
          ...changed,
          skippedTurns: (changed.skippedTurns ?? 0) + activation.count,
        }
        break
      case 'removeBuffs':
      case 'removeDebuffs': {
        const mark = activation.kind === 'removeBuffs' ? 'buff' : 'debuff'
        changed = {
          ...changed,
          statuses: changed.statuses.filter((status) => status.mark !== mark),
        }
        break
      }
    }
  }
  const status = abilityEffectStatus(effect, sourceCardId, statusId, index)
  if (status) changed = { ...changed, statuses: [...changed.statuses, status] }
  return enemyWithModifiers(state, changed, config)
}

export function resolvePlayerAbility(
  state: TCombatState,
  player: CombatPlayer,
  ability: Pick<
    TExecutableAbility,
    'id' | 'form' | 'channel' | 'power' | 'element' | 'effects' | 'duration'
  >,
  targets: readonly CombatEnemy[],
  sourceCardId: string,
  config: TGameConfigValues,
  rng: SeededRng
) {
  let current = state
  let health = player.health
  let advantageHit = false
  let attacked = false
  let missed = false
  let damaged = false
  let reflected = 0
  const hitTargets: string[] = []
  const advantageTargets: string[] = []
  const roll = () => rng.nextUint32() / 2 ** 32
  const form = ability.channel?.releaseForm ?? ability.form
  const report = healthReporter(player.update, state.id)
  for (const { id } of targets) {
    const enemy = current.enemies.find((entry) => entry.id === id)
    if (!enemy?.health) continue
    let targetAdvantageHit = false
    const target = {
      id: enemy.id,
      health: enemy.health,
      element: enemy.element,
      defense: enemy.effectiveModifiers.defense,
      evasion: enemy.effectiveModifiers.evasion,
      reflection: enemy.effectiveModifiers.reflection,
      shield: false,
      ...elementalDefense(enemy.statuses, ability.element),
    }
    if (
      ability.power !== null &&
      (form === 'targeted' || form === 'projectile' || form === 'area')
    ) {
      const [result] = resolveCombatDamage({
        kind: 'attack',
        form,
        projectileAccuracyIncluded: player.projectileAccuracyIncluded,
        // `state`, e não `current`: a Área inteira é um ataque só (REQ-364).
        ...modifiersAgainst(player, attackTarget(state, enemy)),
        element: ability.element,
        config,
        roll,
        targets: [target],
        elemental: playerElementalRules(player, ability.element),
      })
      attacked = true
      missed ||= result.hit === false
      damaged ||= result.damage > 0
      reflected += result.reflectedDamage
      const beforeHit = current
      current = attackDamage(current, enemy.id, result.damage, config, player)
      health = Math.max(0, health - result.reflectedDamage)
      reportDamage(player, current, state.memberId, 'ability', result, health)
      current = reactToElementDamage(
        current,
        enemy.id,
        result.damage,
        ability.element,
        config,
        report
      )
      reportEnemyChanges(player, beforeHit, current)
      current = interruptChannel(
        current,
        state.memberId,
        result.reflectedDamage,
        config
      )
      targetAdvantageHit = Boolean(
        result.hit &&
        ability.element !== null &&
        (target.vulnerable ||
          elementalRelation(
            ability.element,
            target.element,
            elementalRules(player.statuses ?? []).inverted
          ) === 1)
      )
      advantageHit ||= targetAdvantageHit
      if (result.hit === false) continue
    }
    hitTargets.push(id)
    if (targetAdvantageHit) advantageTargets.push(id)
    for (const [index, raw] of ability.effects.entries()) {
      if (
        raw.trigger?.kind === 'onElementalAdvantageHit' &&
        !targetAdvantageHit
      )
        continue
      const effect = strongerDebuff(
        abilityEffectDuration(ability, raw),
        player.debuffBoost
      )
      for (const activation of effect.activation) {
        const victim = current.enemies.find(({ id }) => id === enemy.id)
        if (!victim?.health) break
        if (activation.kind === 'effectDamage') {
          const [result] = resolveCombatDamage({
            kind: 'effect',
            amount: activation.amount,
            element: ability.element,
            targets: [
              {
                ...target,
                health: victim.health,
                element: victim.element,
                ...elementalDefense(victim.statuses, ability.element),
              },
            ],
            config,
            roll,
            elemental: playerElementalRules(player, ability.element),
          })
          damaged ||= result.damage > 0
          const beforeHit = current
          current = damageEnemy(current, enemy.id, result.damage, config)
          reportDamage(
            player,
            current,
            state.memberId,
            'effect',
            result,
            health
          )
          current = reactToElementDamage(
            current,
            enemy.id,
            result.damage,
            ability.element,
            config,
            report
          )
          reportEnemyChanges(player, beforeHit, current)
        }
        if (activation.kind === 'swapCombatOrder') {
          const order = [...current.order]
          const actorIndex = order.indexOf(current.memberId)
          const enemyIndex = order.indexOf(enemy.id)
          if (actorIndex >= 0 && enemyIndex >= 0)
            [order[actorIndex], order[enemyIndex]] = [
              order[enemyIndex],
              order[actorIndex],
            ]
          current = { ...current, order }
        }
      }
      const beforeEffect = current
      current = {
        ...current,
        enemies: current.enemies.map((entry) =>
          entry.id === enemy.id && entry.health > 0
            ? applyEnemyEffect(
                current,
                entry,
                effect,
                `${state.turn.id}:${enemy.id}:${ability.id}:${index}`,
                index,
                config,
                sourceCardId
              )
            : entry
        ),
      }
      current = refreshEnemyCountModifiers(beforeEffect, current, config)
      const healthOf = ({ enemies }: TCombatState) =>
        enemies.find((entry) => entry.id === enemy.id)!.health
      report(
        state.memberId,
        enemy.id,
        healthOf(beforeEffect),
        healthOf(current)
      )
      reportEnemyChanges(player, beforeEffect, current)
    }
  }
  return {
    state: attacked ? withStruck(current, state.memberId) : current,
    health,
    advantageHit,
    attacked,
    missed,
    /** O ataque ou o dano de efeito tirou vida de algum alvo (REQ-359). */
    damaged,
    reflected,
    hitTargets,
    advantageTargets,
  }
}

export function reactToEnemyAbilityUse(
  state: TCombatState,
  actorId: string,
  used: TExecutableAbility,
  config: TGameConfigValues,
  report?: HealthReport
) {
  if (used.element === null) return state
  return resolveEnemyAbilityTriggers(
    state,
    actorId,
    config,
    (trigger) =>
      trigger?.kind === 'onElementAbilityUsed' &&
      trigger.element === used.element,
    used.id,
    report
  )
}

function resolveEnemyAbilityTriggers(
  state: TCombatState,
  actorId: string,
  config: TGameConfigValues,
  matches: (trigger: TTrigger | null) => boolean,
  usedAbilityId?: string,
  report?: HealthReport
) {
  const actor = state.enemies.find(({ id }) => id === actorId)
  if (!actor?.health) return state

  let changed = actor
  const block = currentEnemyBlock(state, actor)
  for (const ability of block.abilities) {
    if (
      ability.id === undefined ||
      ability.timing === 'outsideCombat' ||
      ability.target !== 'self' ||
      ability.id === usedAbilityId
    )
      continue
    const usage = combatAbilityUsage(state, actorId, null, ability.id)
    if (
      ability.form !== 'passive' &&
      !(
        ability.form === 'continuous' &&
        (usage?.activeUntilCycle ?? 0) > state.cycle
      )
    )
      continue
    for (const [index, effect] of ability.effects.entries()) {
      if (
        changed.health === 0 ||
        changed.statuses.some(({ activation }) =>
          activation.some(
            ({ kind }) => kind === 'silenceEnemy' || kind === 'nullifyAbilities'
          )
        ) ||
        !matches(effect.trigger)
      )
        continue
      const paid = payEnemyCosts(changed, effect.cost, ability.element)
      if (!paid?.health) continue
      report?.(actorId, actorId, changed.health, paid.health)
      changed = applyEnemyEffect(
        state,
        paid,
        effect,
        `${state.turn.id}:${actorId}:${ability.id}:trigger:${changed.statuses.length}:${index}`,
        index,
        config
      )
      report?.(actorId, actorId, paid.health, changed.health)
    }
  }
  if (changed === actor) return state
  return {
    ...state,
    enemies: state.enemies.map((enemy) =>
      enemy.id === actorId ? changed : enemy
    ),
  }
}

type EnemyAbilityOption = {
  ability: TExecutableAbility
  paid: CombatEnemy
  wounded: CombatEnemy | undefined
}

/** O jogador que recebe o golpe, no que importa para estimar o dano. */
type StrikeTarget = Pick<
  CombatPlayer,
  'health' | 'modifiers' | 'shield' | 'statuses' | 'passiveDefenses'
>

/** As habilidades que o inimigo pode usar e pagar agora. */
function enemyAbilityOptions(
  state: TCombatState,
  enemy: CombatEnemy,
  wounded: CombatEnemy | undefined
): EnemyAbilityOption[] {
  if (abilitiesNullified(enemy)) return []
  return currentEnemyBlock(state, enemy).abilities.flatMap((ability) => {
    if (
      ability.id === undefined ||
      ability.form === 'passive' ||
      ability.timing === 'outsideCombat'
    )
      return []
    const usage = combatAbilityUsage(state, enemy.id, null, ability.id)
    if (
      (usage?.cooldown ?? 0) > 0 ||
      (usage?.uses ?? 0) >= ability.usesPerTurn ||
      (ability.form === 'continuous' &&
        state.abilityUsage?.some(
          (entry) =>
            entry.actorId === enemy.id &&
            (entry.activeUntilCycle ?? 0) > state.cycle
        ))
    )
      return []
    const active = enemy.statuses.flatMap(({ activation }) => activation)
    const element =
      active.findLast((entry) => entry.kind === 'changeNextAbilityElement')
        ?.element ??
      ability.element ??
      active.findLast((entry) => entry.kind === 'grantElementToAbility')
        ?.element ??
      null
    const paid = payEnemyCosts(enemy, ability.cost, element)
    if (!paid) return []
    if (ability.target === 'ally' && !wounded) return []
    return [{ ability: { ...ability, element }, paid, wounded }]
  })
}

export function chooseEnemyAbility(
  state: TCombatState,
  enemy: CombatEnemy,
  config: TGameConfigValues,
  target: StrikeTarget,
  standingPlayers: number
): EnemyAbilityOption | null {
  const block = currentEnemyBlock(state, enemy)
  const wounded = state.enemies
    .filter(
      (ally) =>
        ally.id !== enemy.id && ally.health > 0 && ally.health < ally.maxHealth
    )
    .sort((a, b) => a.health - b.health)[0]
  const preferences = block.combatRules?.preferredAbilityIds ?? []
  const priority =
    block.combatRules?.abilityPriority ??
    config.enemyAbilityPriorities[block.behavior]
  // REQ-291: no máximo um anúncio pendente por inimigo.
  const options = enemyAbilityOptions(state, enemy, wounded).filter(
    ({ ability }) => !(ability.telegraphed && enemy.announcement)
  )
  for (const criterion of priority) {
    const ranked = options
      .filter((option) => {
        const { ability } = option
        const selfBuff =
          ability.target === 'self' &&
          ability.effects.some((effect) => effect.mark === 'buff')
        const continuous = ability.form === 'continuous'
        switch (criterion) {
          case 'supportWoundedAlly':
            return (
              ability.target === 'ally' &&
              Boolean(wounded) &&
              ability.effects.some(
                (effect) =>
                  effect.mark === 'buff' ||
                  effect.activation.some(({ kind }) => kind === 'heal')
              )
            )
          case 'selfBuff':
            return selfBuff
          case 'continuous':
            return continuous
          case 'selfBuffOrContinuous':
            return selfBuff || continuous
          case 'highestPower':
            return ability.power !== null
          case 'area':
            return (
              standingPlayers >= 2 &&
              (ability.channel?.releaseForm ?? ability.form) === 'area'
            )
          case 'finisher': {
            const { strike } = prepareEnemyAbility(
              state,
              enemy,
              option,
              0,
              config
            )
            return (
              strike !== null &&
              estimateEnemyStrike(strike, ability, enemy, target, config)
                .damage >= target.health
            )
          }
          default: {
            const _exhaustive: never = criterion
            return _exhaustive
          }
        }
      })
      .sort((a, b) => {
        const preference = (id: string) =>
          preferences.includes(id)
            ? preferences.indexOf(id)
            : preferences.length
        return (
          (criterion === 'highestPower'
            ? (b.ability.power ?? 0) - (a.ability.power ?? 0)
            : 0) || preference(a.ability.id) - preference(b.ability.id)
        )
      })
    if (ranked.length) return ranked[0]
  }
  return null
}

/**
 * O que o inimigo faz com um uso de habilidade (REQ-291): o anúncio de um turno
 * anterior ocupa o primeiro uso, mesmo cancelado; uma habilidade anunciada só
 * marca os alvos. `null` = nada a usar.
 */
export function planEnemyAbility(
  state: TCombatState,
  enemy: CombatEnemy,
  config: TGameConfigValues,
  target: StrikeTarget,
  standingIds: readonly string[],
  use: number
):
  | {
      type: 'use'
      option: EnemyAbilityOption
      /** Só na execução de um anúncio: os alvos anunciados ainda de pé. */
      targetIds?: readonly string[]
    }
  | { type: 'announce'; announcement: TEnemyAnnouncement }
  | { type: 'cancel'; abilityId: string; reason: 'noTarget' | 'unavailable' }
  | null {
  if (use === 0 && enemy.announcement) {
    const { abilityId, targetIds } = enemy.announcement
    const living = state.enemies.filter(({ health }) => health > 0)
    const remaining = targetIds.filter(
      (id) => standingIds.includes(id) || living.some((ally) => ally.id === id)
    )
    if (!remaining.length)
      return { type: 'cancel', abilityId, reason: 'noTarget' }
    const option = enemyAbilityOptions(
      state,
      { ...enemy, announcement: null },
      living.find(({ id }) => id === remaining[0])
    ).find(({ ability }) => ability.id === abilityId)
    return option
      ? { type: 'use', option, targetIds: remaining }
      : { type: 'cancel', abilityId, reason: 'unavailable' }
  }
  const option = chooseEnemyAbility(
    state,
    enemy,
    config,
    target,
    standingIds.length
  )
  if (!option) return null
  const { ability, wounded } = option
  if (!ability.telegraphed) return { type: 'use', option }
  const targetIds =
    ability.target === 'self'
      ? [enemy.id]
      : ability.target === 'ally'
        ? [wounded!.id]
        : ability.form === 'area'
          ? standingIds
          : [state.memberId]
  return {
    type: 'announce',
    announcement: { abilityId: ability.id, targetIds },
  }
}

export function withAnnouncement(
  state: TCombatState,
  enemyId: string,
  announcement: TEnemyAnnouncement | null
): TCombatState {
  return {
    ...state,
    enemies: state.enemies.map((enemy) =>
      enemy.id === enemyId ? { ...enemy, announcement } : enemy
    ),
  }
}

function enemyQuantity(quantity: TQuantity, actor: CombatEnemy): number | null {
  if (typeof quantity === 'number') return quantity
  const values = Object.values(actor.effectiveModifiers)
  const bases: Partial<Record<typeof quantity.base, number>> = {
    halfHealth: Math.ceil(actor.health / 2),
    halfVigor: Math.ceil((actor.vigor ?? 0) / 2),
    allVigor: actor.vigor ?? 0,
    highestModifier: Math.max(...values),
    lowestModifier: Math.min(...values),
    perEnemy: 1,
  }
  const amount = (bases[quantity.base] ?? 0) * quantity.multiplier
  return amount >= quantity.minimum ? amount : null
}

function payEnemyCosts(
  enemy: CombatEnemy,
  costs: TExecutableAbility['cost'],
  element: TElement | null
) {
  let current = enemy
  const percent = enemy.statuses
    .flatMap(({ activation }) => activation)
    .reduce(
      (sum, entry) =>
        entry.kind === 'elementVigorCostModifier' && entry.element === element
          ? sum + entry.percent
          : sum,
      0
    )
  for (const cost of costs) {
    if (cost.kind !== 'donateLife' && cost.kind !== 'spendVigor') return null
    const base = enemyQuantity(cost.amount, current)
    if (base === null) return null
    if (cost.kind === 'donateLife') {
      if (base > current.health) return null
      current = { ...current, health: current.health - base }
    } else {
      const amount = Math.floor((base * Math.max(0, 100 + percent)) / 100)
      if (amount > (current.vigor ?? 0)) return null
      if (current.vigor !== null)
        current = { ...current, vigor: current.vigor - amount }
    }
  }
  return current
}

type GroupAreaTargets = {
  fighters: () => readonly { memberId: string; fighter: CombatPlayer }[]
  commit: (memberId: string, fighter: CombatPlayer) => void
}

export function prepareEnemyAbility(
  state: TCombatState,
  actor: CombatEnemy,
  option: EnemyAbilityOption,
  use: number,
  config: TGameConfigValues,
  report?: HealthReport
) {
  let current = state
  const { ability, paid, wounded } = option
  report?.(actor.id, actor.id, actor.health, paid.health)
  const registered = registerCombatAbility(
    current,
    actor.id,
    null,
    ability,
    actor.health
  )
  current = {
    ...withStruck(registered.state, actor.id),
    enemies: registered.state.enemies.map((entry) =>
      entry.id === actor.id
        ? enemyWithModifiers(
            registered.state,
            {
              ...paid,
              statuses: statusesAfterAbility(entry.statuses, ability.element),
            },
            config
          )
        : entry
    ),
  }
  if (paid.health === 0) return { current, strike: null }
  if (registered.charging) {
    current = reactToEnemyAbilityUse(current, actor.id, ability, config, report)
    return { current, strike: null }
  }
  let payer = current.enemies.find(({ id }) => id === actor.id)!
  const effects = ability.effects.flatMap((effect) => {
    const trigger = effect.trigger
    const matches =
      trigger === null ||
      (trigger.kind === 'onElementAbilityUsed' &&
        trigger.element === ability.element)
    if (!matches) return []
    const cost = payEnemyCosts(payer, effect.cost, ability.element)
    if (!cost || cost.health === 0) return []
    report?.(actor.id, actor.id, payer.health, cost.health)
    payer = cost
    return [effect]
  })
  current = {
    ...current,
    enemies: current.enemies.map((entry) =>
      entry.id === payer.id ? enemyWithModifiers(current, payer, config) : entry
    ),
  }
  const beneficiary =
    ability.target === 'ally'
      ? wounded
      : ability.target === 'self'
        ? actor
        : null
  if (beneficiary) {
    current = {
      ...current,
      enemies: current.enemies.map((entry) =>
        entry.id === beneficiary.id
          ? effects.reduce((changed, effect, index) => {
              const next = applyEnemyEffect(
                current,
                changed,
                abilityEffectDuration(ability, effect),
                `${state.turn.id}:${actor.id}:${use}:${index}`,
                index,
                config
              )
              report?.(actor.id, entry.id, changed.health, next.health)
              return next
            }, entry)
          : entry
      ),
    }
    if (beneficiary.id === actor.id) {
      const extraAttacks = effects
        .flatMap(({ activation }) => activation)
        .reduce(
          (count, entry) =>
            entry.kind === 'extraAttack' ? count + entry.count : count,
          0
        )
      if (extraAttacks)
        current = {
          ...current,
          turn: {
            ...current.turn,
            attacksRemaining: current.turn.attacksRemaining + extraAttacks,
          },
        }
    }
    current = reactToEnemyAbilityUse(current, actor.id, ability, config, report)
    return { current, strike: null }
  }
  const form = ability.channel?.releaseForm ?? ability.form

  const modifiers = effectiveModifiers({
    ...actor,
    statuses: [...actor.statuses, ...enemyAuraStatuses(state)],
    modifiers: currentEnemyBlock(state, payer).modifiers,
    peak: 0,
    equipment: [],
    combat: {
      power: ability.power ?? 0,
      projectileAccuracyBonusPercent:
        form === 'projectile' ? config.projectileAccuracyBonusPercent : 0,
      exhaustionPenaltyPercent:
        payer.vigor === 0 ? config.exhaustionPenaltyPercent : 0,
    },
  })

  return { current, strike: { effects, form, modifiers } }
}

/** REQ-278: dano médio da habilidade (golpe e efeitos) num alvo, sem sorteio. */
export function estimateEnemyStrike(
  {
    effects,
    form,
    modifiers,
  }: NonNullable<ReturnType<typeof prepareEnemyAbility>['strike']>,
  ability: TExecutableAbility,
  source: Pick<CombatEnemy, 'statuses'>,
  target: StrikeTarget,
  config: TGameConfigValues
) {
  const { element } = ability
  const base = {
    targets: [
      {
        ...target.modifiers,
        id: 'target',
        health: target.health,
        element: null,
        shield: target.shield ?? false,
        ...elementalDefense(
          target.statuses ?? [],
          element,
          target.passiveDefenses
        ),
      },
    ],
    config,
    element,
    elemental: elementalRules(source.statuses),
  }
  const hit =
    ability.power !== null &&
    (form === 'targeted' || form === 'area' || form === 'projectile')
      ? estimateCombatDamage({
          ...base,
          kind: 'attack',
          form,
          ...modifiers,
          projectileAccuracyIncluded: true,
        })[0]
      : null
  const probability = hit?.probability ?? 1
  let damage = hit?.damage ?? 0
  for (const effect of effects.flatMap((entry) => entry.activation)) {
    if (effect.kind === 'effectDamage')
      damage +=
        probability *
        estimateCombatDamage({
          ...base,
          kind: 'effect',
          amount: effect.amount,
        })[0].damage
  }
  return { damage, reflectedDamage: hit?.reflectedDamage ?? 0 }
}
function resolveEnemyAbilities(
  state: TCombatState,
  enemy: CombatEnemy,
  player: CombatPlayer,
  config: TGameConfigValues,
  rng: SeededRng,
  groupArea?: GroupAreaTargets
) {
  let current = state
  let health = player.health
  let statuses = player.statuses ?? []
  let brokenEquipment = player.brokenEquipment ?? []
  const limit =
    state.card.enemies[enemy.blockIndex].combatRules?.abilityUsesPerTurn ?? 1
  const standingIds = groupArea?.fighters().map(({ memberId }) => memberId) ?? [
    state.memberId,
  ]
  const report = healthReporter(player.update, state.id)
  for (
    let use = state.turn.enemyAbilitiesResolved ?? 0;
    use < limit && health > 0;
    use++
  ) {
    const before = current
    const actor = current.enemies.find(({ id }) => id === enemy.id)!
    if (actor.health === 0) break
    const plan = planEnemyAbility(
      current,
      actor,
      config,
      player,
      standingIds,
      use
    )
    if (!plan) break
    if (plan.type === 'announce') {
      const { abilityId, targetIds } = plan.announcement
      current = withAnnouncement(current, actor.id, plan.announcement)
      player.update?.({
        type: 'combatAbilityAnnounced',
        combatId: state.id,
        actorId: actor.id,
        abilityId,
        targetIds: [...targetIds],
      })
      continue
    }
    if (use === 0) current = withAnnouncement(current, actor.id, null)
    if (plan.type === 'cancel') {
      player.update?.({
        type: 'combatAnnouncementCanceled',
        combatId: state.id,
        actorId: actor.id,
        abilityId: plan.abilityId,
        reason: plan.reason,
      })
      continue
    }
    const { option, targetIds } = plan
    const { ability, wounded } = option
    const charging = !releasesCharges(
      ability,
      combatAbilityUsage(current, actor.id, null, ability.id)?.charges
    )
    const area = Boolean(
      groupArea &&
      current.group &&
      ((ability.channel?.releaseForm ?? ability.form) === 'area' || targetIds)
    )
    const aimedAt = charging
      ? []
      : ability.target === 'self'
        ? [actor.id]
        : ability.target === 'ally'
          ? [wounded!.id]
          : area
            ? standingIds.filter((id) => !targetIds || targetIds.includes(id))
            : [state.memberId]
    player.update?.({
      type: 'combatAbilityUsed',
      combatId: state.id,
      actorId: actor.id,
      abilityId: ability.id,
      equipmentSlot: null,
      mountAbility: false,
      amplifiedUnits: 0,
      targetIds: aimedAt,
    })

    const beforeUse = current
    const prepared = prepareEnemyAbility(
      current,
      actor,
      option,
      use,
      config,
      report
    )
    current = prepared.current
    reportEnemyChanges(player, beforeUse, current)
    if (!prepared.strike) continue
    const { effects, form, modifiers } = prepared.strike
    const resolveTarget = (memberId: string, fighter: CombatPlayer) => {
      let player = fighter
      let health = fighter.health
      let statuses = fighter.statuses ?? []
      let brokenEquipment = fighter.brokenEquipment ?? []
      const beforeTarget = current
      current = { ...current, memberId }
      const roll = () => rng.nextUint32() / 2 ** 32
      const target = {
        id: memberId,
        health,
        element: null,
        ...elementalDefense(statuses, ability.element, player.passiveDefenses),
        defense: player.modifiers.defense,
        evasion: player.modifiers.evasion,
        reflection: player.modifiers.reflection,
        shield: player.shield ?? false,
      }
      const notices: CombatNotice[] = []
      let hit = true
      if (
        ability.power !== null &&
        (form === 'targeted' || form === 'projectile' || form === 'area')
      ) {
        const [result] = resolveCombatDamage({
          kind: 'attack',
          form,
          projectileAccuracyIncluded: true,
          ...modifiers,
          element: ability.element,
          config,
          roll,
          targets: [target],
          elemental: elementalRules(actor.statuses),
        })
        health = Math.max(0, health - result.damage)
        current = interruptChannel(current, memberId, result.damage, config)
        const beforeReflection = current
        current = damageEnemy(current, actor.id, result.reflectedDamage, config)
        reportDamage(player, current, actor.id, 'ability', result, health)
        reportEnemyChanges(player, beforeReflection, current)
        if (result.damage > 0)
          statuses = statuses.filter(
            ({ duration }) => duration.kind !== 'untilDamageTaken'
          )
        hit = result.hit !== false
        notices.push({
          type: 'enemyAttack',
          behavior: currentEnemyBlock(state, actor).behavior,
        })
        if (result.damage > 0 && ability.element !== null)
          notices.push({ type: 'elementDamage', element: ability.element })
      }
      for (const [effectIndex, raw] of (hit && health > 0
        ? effects
        : []
      ).entries()) {
        const effect = abilityEffectDuration(ability, raw)
        const { activation } = effect
        for (const effect of activation) {
          if (effect.kind === 'breakEquipment') {
            const eligible = (player.equippedSlots ?? []).filter(
              (slot) =>
                !brokenEquipment.includes(slot) &&
                (!effect.slots.length || effect.slots.includes(slot))
            )
            const chosen =
              eligible.length > 1
                ? eligible[Math.floor(roll() * eligible.length)]
                : eligible[0]
            if (chosen) brokenEquipment = [...brokenEquipment, chosen]
          }
          if (
            effect.kind === 'removeBuffs' ||
            effect.kind === 'removeDebuffs'
          ) {
            const mark = effect.kind === 'removeBuffs' ? 'buff' : 'debuff'
            statuses = statuses.filter((status) => status.mark !== mark)
          }
          if (effect.kind !== 'effectDamage' || health === 0) continue
          const [result] = resolveCombatDamage({
            kind: 'effect',
            amount: effect.amount,
            element: ability.element,
            config,
            roll,
            targets: [
              {
                ...target,
                health,
                // Uma ativação anterior pode ter quebrado a fonte passiva.
                // Os status ativos mantêm o recorte original do golpe.
                ...elementalDefense(
                  fighter.statuses ?? [],
                  ability.element,
                  (
                    player.refresh?.(health, statuses, brokenEquipment) ??
                    player
                  ).passiveDefenses
                ),
              },
            ],
            elemental: elementalRules(actor.statuses),
          })
          health = Math.max(0, health - result.damage)
          reportDamage(player, current, actor.id, 'effect', result, health)
          current = interruptChannel(current, memberId, result.damage, config)
          if (result.damage > 0)
            statuses = statuses.filter(
              ({ duration }) => duration.kind !== 'untilDamageTaken'
            )
          if (result.damage > 0 && ability.element !== null)
            notices.push({ type: 'elementDamage', element: ability.element })
        }
        const status = abilityEffectStatus(
          effect,
          state.card.id,
          `${state.turn.id}:${use}:${effectIndex}`,
          effectIndex
        )
        if (player.snapshot && player.withSnapshot) {
          const changed = applyAbilityEffect(
            { ...player.snapshot, health, statuses, brokenEquipment },
            effect,
            state.card.id,
            `${state.turn.id}:${use}:${effectIndex}`,
            capacitiesOf(config, player.snapshot.expansions).purse,
            effectIndex,
            player.limbo
          )
          if (changed.health < health) {
            current = interruptChannel(
              current,
              memberId,
              health - changed.health,
              config
            )
          }
          report(actor.id, memberId, health, changed.health)
          player = player.withSnapshot(changed)
          health = changed.health
          statuses = changed.statuses
          brokenEquipment = changed.brokenEquipment ?? []
        } else if (status) {
          statuses = [...statuses, status]
        }
      }
      return {
        fighter: player.refresh?.(health, statuses, brokenEquipment) ?? {
          ...player,
          health,
          statuses,
          brokenEquipment,
        },
        notices: [...notices, ...enemyDefeatNotices(beforeTarget, current)],
      }
    }

    // REQ-291: a execução de um anúncio atinge os alvos dele, como uma Área.
    if ((form === 'area' || targetIds) && groupArea && current.group) {
      const areaReactions = []
      for (const { memberId, fighter } of groupArea.fighters()) {
        if (targetIds && !targetIds.includes(memberId)) continue
        const resolved = resolveTarget(
          memberId,
          memberId === state.memberId ? player : fighter
        )
        areaReactions.push({ memberId, notices: resolved.notices })
        if (memberId === state.memberId) player = resolved.fighter
        else groupArea.commit(memberId, resolved.fighter)
      }
      health = player.health
      statuses = player.statuses ?? []
      brokenEquipment = player.brokenEquipment ?? []
      current = { ...current, memberId: state.memberId }
      const beforeTriggers = current
      current = reactToEnemyAbilityUse(
        current,
        actor.id,
        ability,
        config,
        report
      )
      reportEnemyChanges(player, beforeTriggers, current)
      current = {
        ...current,
        group: { ...current.group!, areaReactions },
        turn: { ...current.turn, enemyAbilitiesResolved: use + 1 },
      }
      break
    }

    const resolved = resolveTarget(state.memberId, player)
    player = resolved.fighter
    health = player.health
    statuses = player.statuses ?? []
    brokenEquipment = player.brokenEquipment ?? []
    const beforeTriggers = current
    current = reactToEnemyAbilityUse(current, actor.id, ability, config, report)
    reportEnemyChanges(player, beforeTriggers, current)
    const reaction = notifyCombat(
      player,
      health,
      statuses,
      brokenEquipment,
      current,
      [
        ...resolved.notices.filter((notice) => notice.type !== 'enemyDefeated'),
        ...enemyDefeatNotices(before, current),
      ],
      rng
    )
    player = reaction.fighter
    rng = reaction.rng
    current = reaction.state ?? current
    health = player.health
    statuses = player.statuses ?? []
    brokenEquipment = player.brokenEquipment ?? []
    if (player.reactionPending?.()) {
      current = {
        ...current,
        turn: { ...current.turn, enemyAbilitiesResolved: use + 1 },
      }
      break
    }
  }
  return { state: current, health, statuses, brokenEquipment, player, rng }
}

export function combatActiveStatuses(
  state: TCombatState,
  actorId: string,
  statuses: readonly TPlayerStatus[]
) {
  return statuses.filter(
    ({ duration }) =>
      duration.kind !== 'whileAbilityActive' ||
      state.abilityUsage?.some(
        (usage) =>
          usage.actorId === actorId &&
          usage.sourceCardId === duration.cardId &&
          (usage.activeUntilCycle ?? 0) > state.cycle
      )
  )
}

export function resolveCombatTurn(
  state: TCombatState,
  player: CombatPlayer,
  config: TGameConfigValues,
  rng: SeededRng,
  targetId?: string,
  resume = false,
  failedEscape = false,
  groupArea?: GroupAreaTargets
): {
  state: TCombatState
  health: number
  statuses: readonly TPlayerStatus[]
  brokenEquipment: readonly TEquipmentSlot[]
  snapshot: TPlayerState | undefined
  rngState: RngState
  playerDownBeforeLastEnemy: boolean
  turnCompleted: boolean
} {
  let current = state
  let health = player.health
  let statuses = player.statuses ?? []
  let brokenEquipment = player.brokenEquipment ?? []
  let playerDownBeforeLastEnemy = false
  let turnCompleted = false
  const roll = () => rng.nextUint32() / 2 ** 32
  const finish = () => ({
    state: current,
    health,
    statuses,
    brokenEquipment,
    snapshot: player.snapshot,
    rngState: rng.state(),
    playerDownBeforeLastEnemy,
    turnCompleted,
  })
  const notify = (notices: readonly CombatNotice[]) => {
    const reaction = notifyCombat(
      player,
      health,
      statuses,
      brokenEquipment,
      current,
      notices,
      rng
    )
    player = reaction.fighter
    rng = reaction.rng
    current = reaction.state ?? current
    health = player.health
    statuses = player.statuses ?? []
    brokenEquipment = player.brokenEquipment ?? []
  }
  const advance = () => {
    if (current.group) {
      turnCompleted = true
      return
    }
    const actorId = current.turn.actorId
    if (actorId === current.memberId) {
      statuses = combatStatusesAfterTurn(statuses, true, false)
      player = player.refresh?.(health, statuses, brokenEquipment) ?? {
        ...player,
        health,
        statuses,
      }
    }
    const participants = {
      ...current,
      enemies: current.enemies.map((enemy) =>
        enemy.id === actorId
          ? enemyWithModifiers(
              current,
              {
                ...enemy,
                statuses: combatStatusesAfterTurn(enemy.statuses, true, false),
              },
              config
            )
          : enemy
      ),
    }
    const advanced = nextCombatTurn(
      participants,
      participantsOf(participants, { ...player, health })
    )
    if (advanced.cycle !== current.cycle) {
      statuses = combatStatusesAfterTurn(statuses, false, true)
      player = player.refresh?.(health, statuses, brokenEquipment) ?? {
        ...player,
        health,
        statuses,
      }
      const enemies = participants.enemies.map((enemy) =>
        enemyWithModifiers(
          current,
          {
            ...enemy,
            statuses: combatStatusesAfterTurn(enemy.statuses, false, true),
          },
          config
        )
      )
      current = { ...participants, enemies }
      // Antes da ordem nova, para o efeito já contar no ciclo seguinte (REQ-351).
      if (advanced.cycle <= current.maxCycles) {
        notify([{ type: 'combatCycleEnded' }])
        if (combatIsTerminal(current, health)) return
      }
      current = nextCombatTurn(
        current,
        participantsOf(current, { ...player, health })
      )
    } else {
      current = advanced
    }
    if (
      current.turn.id !== participants.turn.id &&
      current.cycle <= current.maxCycles
    ) {
      player.update?.(combatTurnStarted(current))
      current = tickPoison(
        current,
        config,
        healthReporter(player.update, current.id)
      )
    }
    current = withEnemyAura(current, player.enemyAura ?? [], config)
    const remaining = combatActiveStatuses(current, current.memberId, statuses)
    if (remaining.length !== statuses.length) {
      statuses = remaining
      player = player.refresh?.(health, statuses, brokenEquipment) ?? {
        ...player,
        health,
        statuses,
      }
    }
    current = {
      ...current,
      enemies: current.enemies.map((enemy) => {
        const remaining = combatActiveStatuses(
          current,
          enemy.id,
          enemy.statuses
        )
        return remaining.length === enemy.statuses.length
          ? enemy
          : enemyWithModifiers(
              current,
              { ...enemy, statuses: remaining },
              config
            )
      }),
    }
  }

  const basicEnemyAttack = (enemy: CombatEnemy) => {
    current = withStruck(current, enemy.id)
    const [result] = resolveCombatDamage({
      kind: 'attack',
      form: 'basic',
      ...enemy.effectiveModifiers,
      element: null,
      config,
      roll,
      targets: [
        {
          id: current.memberId,
          health,
          element: null,
          defense: player.modifiers.defense,
          evasion: player.modifiers.evasion,
          reflection: player.modifiers.reflection,
          resistant: false,
          immune: false,
          shield: false,
        },
      ],
    })
    health = Math.max(0, health - result.damage)
    playerDownBeforeLastEnemy = health === 0
    if (result.damage > 0)
      statuses = statuses.filter(
        ({ duration }) => duration.kind !== 'untilDamageTaken'
      )
    const before = current
    current = interruptChannel(current, current.memberId, result.damage, config)
    current = interruptChannel(
      current,
      enemy.id,
      result.reflectedDamage,
      config
    )
    current = damageEnemy(current, enemy.id, result.reflectedDamage, config)
    reportDamage(player, current, enemy.id, 'attack', result, health)
    reportEnemyChanges(player, before, current)
    notify([
      {
        type: 'enemyAttack',
        behavior: currentEnemyBlock(current, enemy).behavior,
      },
      ...enemyDefeatNotices(before, current),
    ])
  }

  if (failedEscape && !combatIsTerminal(current, health)) {
    const position = current.order.indexOf(current.memberId)
    const circularOrder = [
      ...current.order.slice(position + 1),
      ...current.order.slice(0, position),
    ]
    const attacker = circularOrder
      .map((id) => current.enemies.find((enemy) => enemy.id === id))
      .find((enemy) => enemy && enemy.health > 0)
    current = {
      ...current,
      turn: { ...current.turn, phase: 'attack', attacksRemaining: 0 },
    }
    if (attacker) basicEnemyAttack(attacker)
    if (player.reactionPending?.()) return finish()
  }

  if (combatIsTerminal(current, health)) return finish()
  if (current.turn.actorId === current.memberId) {
    if (resume && current.turn.attacksRemaining > 0) return finish()
    const target = current.enemies.find(({ id }) => id === targetId)
    if (target) {
      const before = current
      const modifiers = target.effectiveModifiers
      const own = modifiersAgainst(player, attackTarget(current, target))
      const [result] = resolveCombatDamage({
        kind: 'attack',
        form: 'basic',
        ...own,
        attack: player.boostedAttack ?? own.attack,
        element: null,
        config,
        roll,
        targets: [
          {
            id: target.id,
            health: target.health,
            element: target.element,
            defense: modifiers.defense,
            evasion: modifiers.evasion,
            reflection: modifiers.reflection,
            resistant: false,
            immune: false,
            shield: false,
          },
        ],
      })
      current = {
        ...withStruck(
          attackDamage(current, target.id, result.damage, config, player),
          current.memberId
        ),
        turn: {
          ...current.turn,
          phase: 'attack',
          attacksRemaining: current.turn.attacksRemaining - 1,
        },
      }
      health = Math.max(0, health - result.reflectedDamage)
      reportDamage(player, current, state.memberId, 'attack', result, health)
      reportEnemyChanges(player, before, current)
      statuses = statuses.filter(
        ({ duration }) =>
          duration.kind !== 'untilAttackMade' &&
          (result.hit !== false || duration.kind !== 'untilAttackMissed') &&
          (result.reflectedDamage === 0 || duration.kind !== 'untilDamageTaken')
      )
      current = interruptChannel(
        current,
        state.memberId,
        result.reflectedDamage,
        config
      )
      notify([
        { type: 'basicAttack', firstOfTurn: before.turn.phase === 'prepare' },
        ...enemyDefeatNotices(before, current),
      ])
      if (
        player.reactionPending?.() ||
        current.turn.attacksRemaining > 0 ||
        combatIsTerminal(current, health)
      )
        return finish()
    }
    advance()
  }

  while (
    !turnCompleted &&
    !player.reactionPending?.() &&
    current.turn.actorId !== current.memberId &&
    !combatIsTerminal(current, health)
  ) {
    let enemy = current.enemies.find(({ id }) => id === current.turn.actorId)
    if (!enemy) break
    if (enemy.skippedTurns) {
      const { id, skippedTurns } = enemy
      current = {
        ...current,
        enemies: current.enemies.map((entry) =>
          entry.id === id ? { ...entry, skippedTurns: skippedTurns - 1 } : entry
        ),
      }
      advance()
      continue
    }
    if (current.turn.phase === 'prepare') {
      const used = resolveEnemyAbilities(
        current,
        enemy,
        { ...player, health },
        config,
        rng,
        groupArea
      )
      current = used.state
      health = used.health
      statuses = used.statuses
      brokenEquipment = used.brokenEquipment
      player = used.player
      rng = used.rng
      if (player.reactionPending?.() || current.group?.areaReactions)
        return finish()
      if (current.group)
        current = { ...current, turn: { ...current.turn, phase: 'attack' } }
    }
    if (combatIsTerminal(current, health)) break
    enemy = current.enemies.find(({ id }) => id === current.turn.actorId)!
    if (enemy.health === 0) {
      advance()
      continue
    }
    if (current.turn.attacksRemaining === 0) {
      advance()
      continue
    }
    current = {
      ...current,
      turn: {
        ...current.turn,
        phase: 'attack',
        attacksRemaining: current.turn.attacksRemaining - 1,
      },
    }
    basicEnemyAttack(enemy)
    if (player.reactionPending?.()) return finish()
    if (
      !combatIsTerminal(current, health) &&
      current.turn.attacksRemaining === 0
    )
      advance()
  }
  return finish()
}

export type EnemyTargetCandidate = Pick<
  CombatPlayer,
  'health' | 'modifiers' | 'modifiersAgainst'
> & {
  memberId: string
  /** Tem cura ou buff em aliado pronto para usar (REQ-287). */
  healer?: () => boolean
}

/** REQ-287: cada critério filtra os melhores; o empate segue a ordem recebida. */
export function enemyTarget<T extends EnemyTargetCandidate>(
  block: TEnemy,
  enemy: CombatEnemy,
  candidates: readonly T[],
  config: TGameConfigValues,
  lastAttacker?: string
): T | undefined {
  let best = candidates
  for (const criterion of block.combatRules?.targetPriority ??
    config.enemyTargetPriorities[block.behavior]) {
    if (best.length < 2) break
    const kept = bestTargets(
      criterion,
      block,
      enemy,
      best,
      config,
      lastAttacker
    )
    if (kept.length) best = kept
  }
  return best[0]
}

function bestTargets<T extends EnemyTargetCandidate>(
  criterion: TEnemyTargetPriority,
  block: TEnemy,
  enemy: CombatEnemy,
  candidates: readonly T[],
  config: TGameConfigValues,
  lastAttacker: string | undefined
): readonly T[] {
  const lowest = (value: (candidate: T) => number) => {
    const values = candidates.map(value)
    const minimum = Math.min(...values)
    return candidates.filter((_, index) => values[index] === minimum)
  }
  switch (criterion) {
    case 'lowestDefense':
      return lowest(({ modifiers }) => modifiers.defense)
    case 'lowestHealth':
      return lowest(({ health }) => health)
    case 'lastAttacker':
      return candidates.filter(({ memberId }) => memberId === lastAttacker)
    case 'highestThreat':
      return lowest(
        (candidate) =>
          -meanBasicDamage(
            modifiersAgainst(candidate, {
              enemyTypes: block.enemyTypes,
              health: enemy.health,
              maxHealth: enemy.maxHealth,
              // Ele escolhe o alvo ao agir: o primeiro ataque já não vale.
              firstStrike: false,
            }),
            { health: enemy.health, modifiers: enemy.effectiveModifiers },
            config
          )
      )
    case 'knockoutChance':
      return candidates.filter(
        (candidate) =>
          candidate.health <=
          meanBasicDamage(enemy.effectiveModifiers, candidate, config)
      )
    case 'healer':
      return candidates.filter(({ healer }) => healer?.())
    default: {
      const _exhaustive: never = criterion
      return _exhaustive
    }
  }
}

function meanBasicDamage(
  attacker: CombatPlayer['modifiers'],
  target: Pick<CombatPlayer, 'health' | 'modifiers'>,
  config: TGameConfigValues
) {
  const [result] = estimateCombatDamage({
    kind: 'attack',
    form: 'basic',
    ...attacker,
    element: null,
    config,
    targets: [
      {
        ...target.modifiers,
        id: 'target',
        health: target.health,
        element: null,
        resistant: false,
        immune: false,
        shield: false,
      },
    ],
  })
  return result.damage
}
