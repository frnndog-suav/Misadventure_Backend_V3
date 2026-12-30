import type { TAttackBoostPreview } from '@/domain/campaign/enterprise/combat/boost'
import { parseBoostPreview } from '@/domain/campaign/enterprise/party-action'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { type Either, left, right } from '@/core/error/either'
import type { Clock } from '@/core/ports/clock'
import type { IdGenerator } from '@/core/ports/id-generator'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import type { Party } from '@/domain/campaign/enterprise/entities/party'
import type { TCombatUpdate } from '@/domain/campaign/enterprise/combat'
import {
  aiAcceptsTrade,
  aiTradeProposal,
} from '@/domain/campaign/enterprise/ai-turn/trade'
import {
  tradeCardIds,
  zoneAllowsTrade,
  type TTradeContext,
  type TTradeOffer,
  type TTradeRefusal,
  type TTradeResolution,
} from '@/domain/campaign/enterprise/trade'
import { aiTurnIntents } from '@/domain/campaign/enterprise/ai-turn'
import { marketCandidatesOf } from '@/domain/campaign/enterprise/markets'
import {
  findMarketBoosters,
  listMarketCards,
} from '@/domain/campaign/application/market-catalog'
import {
  parsePartyAction,
  type TClassTechniqueIntent,
  type TCombatTechniqueAction,
  type TPartyAction,
  type TPrepareOperation,
  type TTradeAction,
  type TVaultOperation,
} from '@/domain/campaign/enterprise/party-action'
import { rewardSpaces } from '@/domain/campaign/enterprise/rewards'
import { questBoard } from '@/domain/campaign/enterprise/zone-quests'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import type {
  TAttributeCard,
  TCard,
  TClassDefinition,
  TDimensionCard,
  TZoneAction,
  TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'

import { ActionInvalidError } from '../_errors/action-invalid-error'
import { ActionNotAllowedError } from '../_errors/action-not-allowed-error'
import { DimensionInvalidError } from '../_errors/dimension-invalid-error'
import { PartyNotFoundError } from '../_errors/party-not-found-error'
import { PartySessionNotActiveError } from '../_errors/party-session-not-active-error'
import { findDimensionSuccessor } from '../find-dimension-successor'

export interface TTakePartyActionUseCaseRequest {
  partyId: string
  /** Corpo do POST, ainda não validado (D-62). */
  body: unknown
}

type TPartyActionError =
  | PartyNotFoundError
  | ActionInvalidError
  | PartySessionNotActiveError
  | ActionNotAllowedError
  | DimensionInvalidError

export type TTakePartyActionUseCaseResponse = Either<
  TPartyActionError,
  { party: Party; tradeResult?: TTradeResolution }
>

/**
 * Uma intenção de jogo (D-62; REQ-51 a REQ-53, REQ-56, REQ-57, REQ-63 a REQ-66). Ordem: grupo →
 * corpo → sessão → regra. Grava só no sucesso (REQ-25). Quem age é o membro da
 * vez (D-63).
 */
export class TakePartyActionUseCase {
  constructor(
    private readonly partiesRepository: PartiesRepository,
    private readonly clock: Clock,
    private readonly cardCatalog: CardCatalog,
    private readonly ids?: IdGenerator,
    private readonly eventActionsEnabled = true,
    private readonly combatEnabled = true,
    /** `false` na simulação (D-160): a conclusão não prepara a sucessora e congela em memória. */
    private readonly successorEnabled = true,
    /** `true` na simulação (D-165): o chamador já entregou as candidatas ao agregado, uma vez por execução. */
    private readonly marketCandidatesProvided = false,
    /** Coleção imutável durante um pedido de simulação (D-165). */
    private readonly simulationCards?: ReadonlyMap<string, TCard>
  ) {}

  execute({
    partyId,
    body,
  }: TTakePartyActionUseCaseRequest): Promise<TTakePartyActionUseCaseResponse> {
    return this.partiesRepository.withLockedParty(partyId, (party, save) =>
      this.takeAction(party, body, save)
    )
  }

  async previewAttackBoost(
    partyId: string,
    body: unknown
  ): Promise<Either<TPartyActionError, TAttackBoostPreview>> {
    const party = await this.partiesRepository.findById(partyId)
    if (!party) return left(new PartyNotFoundError())
    const parsed = parseBoostPreview(body)
    if (parsed.isLeft()) return left(new ActionInvalidError(parsed.value))
    if (party.status !== 'inSession')
      return left(new PartySessionNotActiveError())
    // Em grupo, o turno do humano também é uma decisão pendente (REQ-327).
    const decision = party.pendingCombatDecision
    if (decision && decision.type !== 'turn')
      return left(new ActionNotAllowedError('combatDecisionPending'))
    if (
      decision &&
      (decision.combatId !== parsed.value.combatId ||
        decision.turnId !== parsed.value.turnId)
    )
      return left(new ActionNotAllowedError('combatDecisionExpired'))
    const { cards } = await this.findEventCatalog(party)
    const classes = await this.cardCatalog.listClasses()
    party.loadSpecializations(classes)
    const result = party.previewAttackBoost(parsed.value, cards, classes)
    return result.isLeft()
      ? left(new ActionNotAllowedError(result.value))
      : right(result.value.preview)
  }

  private async takeAction(
    party: Party | null,
    body: unknown,
    save: (party: Party) => Promise<void>
  ): Promise<TTakePartyActionUseCaseResponse> {
    if (!party) {
      return left(new PartyNotFoundError())
    }

    const parsed = this.parseAction(body)
    if (parsed.isLeft()) return left(parsed.value)

    const result = await this.executeHumanAction(party, parsed.value)
    if (result.isRight()) await save(party)
    return result
  }

  parseAction(body: unknown): Either<ActionInvalidError, TPartyAction> {
    const parsed = parsePartyAction(
      body,
      this.ids !== undefined,
      this.eventActionsEnabled,
      this.combatEnabled
    )
    return parsed.isLeft()
      ? left(new ActionInvalidError(parsed.value))
      : right(parsed.value)
  }

  async executeHumanAction(
    party: Party,
    action: TPartyAction
  ): Promise<TTakePartyActionUseCaseResponse> {
    if (party.status !== 'inSession')
      return left(new PartySessionNotActiveError())
    party.loadSpecializations(await this.cardCatalog.listClasses())
    // REQ-323: a Técnica tem as próprias recusas, antes das de combate e de vez.
    if (action.type === 'prepare' && action.operation === 'useClassTechnique')
      return this.applyClassTechnique(party, action)
    if (
      action.type === 'negotiate' ||
      action.type === 'respondToTrade' ||
      action.type === 'cancelTrade'
    )
      return this.executeHumanTrade(party, action)
    if (party.pendingTrade)
      return left(new ActionNotAllowedError('choicePending'))
    if (action.type === 'resolveEffectChoice')
      return this.applyHumanAction(party, action)
    if (party.effectChoice)
      return left(new ActionNotAllowedError('choicePending'))
    const decision = party.pendingCombatDecision
    const host = party.hostMemberId.toString()
    if ('decisionId' in action) return this.applyHumanAction(party, action)
    if (decision?.type === 'turn' && 'turnId' in action) {
      if (
        decision.combatId !== action.combatId ||
        decision.turnId !== action.turnId
      )
        return left(new ActionNotAllowedError('combatDecisionExpired'))
      if (decision.memberId !== host)
        return left(new ActionNotAllowedError('combatDecisionNotOwned'))
    } else if (decision?.type === 'reward' && action.type === 'resolveReward') {
      if (decision.rewardId !== action.rewardId)
        return left(new ActionNotAllowedError('combatDecisionExpired'))
      if (decision.memberId !== host)
        return left(new ActionNotAllowedError('combatDecisionNotOwned'))
    } else if (
      party.triggeredEffectChoice?.memberId === host &&
      action.type === 'resolveTriggeredEffect'
    ) {
      return this.applyHumanAction(party, action)
    } else if (decision) {
      if ('turnId' in action || action.type === 'resolveReward')
        return left(new ActionNotAllowedError('combatDecisionExpired'))
      return left(new ActionNotAllowedError('combatDecisionPending'))
    } else if (
      action.type === 'resolveReward' &&
      party.lastCombatResult?.participants?.some(({ rewardIds }) =>
        rewardIds.includes(action.rewardId)
      )
    ) {
      return left(new ActionNotAllowedError('combatDecisionExpired'))
    } else if (
      party.members.some(
        ({ id, kind }) => id.equals(party.turn.memberId) && kind === 'aiHelper'
      )
    ) {
      const stale = 'turnId' in action || action.type === 'resolveReward'
      return left(
        new ActionNotAllowedError(
          stale ? 'combatDecisionExpired' : 'zoneActionUnavailable'
        )
      )
    }

    return this.applyHumanAction(party, action)
  }

  private async applyClassTechnique(
    party: Party,
    action: TClassTechniqueIntent | TCombatTechniqueAction
  ): Promise<TTakePartyActionUseCaseResponse> {
    const player = party.members.find((member) => party.isHost(member))?.player
    const cards = new Map<string, TCard>()
    for (const card of await Promise.all(
      [
        ...new Set(player && [player.zoneId, ...player.hand, ...player.deck]),
      ].map((id) => this.cardCatalog.findCard(id))
    )) {
      if (card) cards.set(card.id, card)
    }
    const used = party.useClassTechnique(
      action,
      cards,
      await this.cardCatalog.listClasses(),
      this.clock.now()
    )
    if (used.isRight()) {
      party.clearCombatUpdates()
      return right({ party })
    }
    switch (used.value) {
      case 'sessionNotActive':
        return left(new PartySessionNotActiveError())
      case 'wrongCardCount':
        return left(
          new ActionInvalidError([
            { field: 'discardCopyIds', reason: 'wrongCardCount' },
          ])
        )
      default:
        return left(new ActionNotAllowedError(used.value))
    }
  }

  private tradeError(refusal: TTradeRefusal) {
    if (refusal === 'sessionNotActive') return new PartySessionNotActiveError()
    if (refusal === 'invalidTradeOffer')
      return new ActionInvalidError([{ field: null, reason: 'invalidBody' }])
    return new ActionNotAllowedError(refusal)
  }

  private async tradeCatalog(party: Party, cards = new Map<string, TCard>()) {
    const ids = new Set(
      party.members.flatMap(({ player }) => [
        player.zoneId,
        ...tradeCardIds(player),
        ...player.build.map(({ cardId }) => cardId),
        ...player.hand,
        ...Object.values(player.equipment).filter(
          (id): id is string => id !== null
        ),
        ...(player.mount ? [player.mount.cardId] : []),
      ])
    )
    for (const card of await Promise.all(
      [...ids]
        .filter((id) => !cards.has(id))
        .map((id) => this.cardCatalog.findCard(id))
    )) {
      if (card) cards.set(card.id, card)
    }
    return {
      cards,
      zoneAllowsTrade: (zoneId: string) => zoneAllowsTrade(cards.get(zoneId)),
    }
  }

  private async executeHumanTrade(
    party: Party,
    action: TTradeAction
  ): Promise<TTakePartyActionUseCaseResponse> {
    const context = await this.tradeCatalog(party)
    if (action.type === 'negotiate') {
      if (!this.ids)
        return left(
          new ActionInvalidError([{ field: 'type', reason: 'unknownAction' }])
        )
      const found = await this.cardCatalog.findCard(
        party.dimension.dimensionCardId
      )
      const classes = await this.cardCatalog.listClasses()
      return this.openTrade(
        party,
        party.hostMemberId,
        new UniqueEntityID(action.inviteeMemberId),
        action.expectedRevision,
        action,
        context,
        found?.type === 'dimension' ? found : null,
        classes
      )
    }
    const resolved = party.resolveTrade(
      party.hostMemberId,
      action.tradeId,
      action.type === 'cancelTrade'
        ? 'cancelled'
        : action.accept
          ? 'accepted'
          : 'declined',
      context,
      this.clock.now()
    )
    return resolved.isLeft()
      ? left(this.tradeError(resolved.value))
      : right({ party, tradeResult: resolved.value })
  }

  private openTrade(
    party: Party,
    initiatorId: UniqueEntityID,
    inviteeId: UniqueEntityID,
    revision: number,
    offer: TTradeOffer,
    context: TTradeContext,
    dimension: TDimensionCard | null,
    classes: readonly TClassDefinition[]
  ): TTakePartyActionUseCaseResponse {
    const at = this.clock.now()
    const opened = party.openTrade(
      initiatorId,
      inviteeId,
      this.ids!.next().toString(),
      revision,
      offer,
      context,
      at
    )
    if (opened.isLeft()) return left(this.tradeError(opened.value))
    const invitee = party.members.find(({ id }) => id.equals(inviteeId))!
    if (invitee.kind === 'human') return right({ party })
    const initiator = party.members.find(({ id }) => id.equals(initiatorId))!
    const accept = aiAcceptsTrade(
      party,
      initiator,
      invitee,
      opened.value,
      context.cards,
      dimension,
      classes
    )
    const resolved = party.resolveTrade(
      inviteeId,
      opened.value.id,
      accept ? 'accepted' : 'declined',
      context,
      at
    )
    return resolved.isLeft()
      ? left(this.tradeError(resolved.value))
      : right({ party, tradeResult: resolved.value })
  }

  private async applyHumanAction(
    party: Party,
    action: Exclude<TPartyAction, TTradeAction>
  ): Promise<TTakePartyActionUseCaseResponse> {
    const result = await this.applyAction(party, action)
    if (result.isLeft() || !party.turn.memberId.equals(party.hostMemberId))
      return result

    const updates = [...party.combatUpdates]
    while (
      party.combatActor?.kind === 'aiHelper' &&
      !party.pendingCombatDecision
    ) {
      const { cards, dimension } = await this.findEventCatalog(party)
      const classes = await this.cardCatalog.listClasses()
      let accepted = false
      for (const intent of aiTurnIntents(
        party,
        cards,
        dimension,
        classes,
        false
      )) {
        const applied = await this.applyAction(party, intent, classes)
        if (applied.isLeft()) {
          if (applied.value instanceof DimensionInvalidError) return applied
          continue
        }
        updates.push(...party.combatUpdates)
        accepted = true
        break
      }
      if (!accepted)
        return left(new ActionNotAllowedError('zoneActionUnavailable'))
    }
    party.restoreCombatUpdates(updates)
    return result
  }

  /** Executa uma vez no agregado recebido. A persistência pertence ao chamador. */
  async executeAiTurn(
    party: Party
  ): Promise<
    Either<
      TPartyActionError,
      { party: Party; combatUpdates: readonly TCombatUpdate[] }
    >
  > {
    const { memberId, round } = party.turn
    const dimensionId = party.dimension.dimensionCardId
    if (party.status !== 'inSession')
      return left(new PartySessionNotActiveError())
    if (
      !party.members.some(
        ({ id, kind }) => id.equals(memberId) && kind === 'aiHelper'
      )
    )
      return left(new ActionNotAllowedError('zoneActionUnavailable'))

    const maxChoices = 96
    const combatUpdates: TCombatUpdate[] = []
    const classes = await this.cardCatalog.listClasses()
    party.loadSpecializations(classes)
    for (let choice = 0; choice < maxChoices || party.combatActor; choice++) {
      if (
        party.pendingTrade ||
        party.pendingCombatDecision ||
        party.effectChoice?.memberId === party.hostMemberId.toString() ||
        party.triggeredEffectChoice?.memberId === party.hostMemberId.toString()
      )
        return right({ party, combatUpdates })
      const { cards, zone, dimension } = await this.findEventCatalog(party)
      const board = questBoard(
        party.dimension.map.zones.find(({ zoneId }) => zoneId === zone?.id),
        party.config.questBoardSize
      )
      const player = party.members.find(({ id }) => id.equals(memberId))?.player
      const optionCardIds = new Set([
        ...board.filter((id): id is string => id !== null),
        ...(player?.openZoneQuests?.length || dimension?.completion
          ? party.dimension.map.zones.map(({ zoneId }) => zoneId)
          : []),
        ...[
          ...(player?.build ?? []),
          ...(player?.tcgFolder ?? []),
          ...(player?.mount?.tcgFolder ?? []),
        ].map(({ cardId }) => cardId),
      ])
      for (const card of await Promise.all(
        [...optionCardIds]
          .filter((id) => !cards.has(id))
          .map((id) => this.cardCatalog.findCard(id))
      )) {
        if (card) cards.set(card.id, card)
      }
      if (
        this.ids &&
        !party.automaticTradeAttempted &&
        player &&
        zoneAllowsTrade(cards.get(player.zoneId)) &&
        party.tradeTargets(memberId, () => true).length
      ) {
        const context = await this.tradeCatalog(party, cards)
        const actor = party.members.find(({ id }) => id.equals(memberId))!
        const proposal = aiTradeProposal(
          party,
          actor,
          cards,
          dimension,
          classes
        )
        if (proposal) {
          const opened = this.openTrade(
            party,
            memberId,
            proposal.invitee.id,
            party.revision,
            proposal.offer,
            context,
            dimension,
            classes
          )
          if (opened.isLeft()) return left(opened.value)
          party.markAutomaticTradeAttempted()
          if (party.pendingTrade) return right({ party, combatUpdates })
        }
      }
      let applied = false
      const canStartEvent =
        this.eventActionsEnabled &&
        party.canStartEvent(zone, dimension, cards, this.combatEnabled)
      for (const action of aiTurnIntents(
        party,
        cards,
        dimension,
        classes,
        canStartEvent
      )) {
        const result = await this.applyAction(party, action, classes)
        if (result.isRight()) {
          combatUpdates.push(...party.combatUpdates)
          applied = true
          break
        }
        if (result.value instanceof DimensionInvalidError)
          return left(result.value)
      }
      if (!applied)
        return left(new ActionNotAllowedError('zoneActionUnavailable'))
      if (
        party.status !== 'inSession' ||
        party.dimension.dimensionCardId !== dimensionId ||
        party.turn.round !== round ||
        !party.turn.memberId.equals(memberId)
      )
        return right({ party, combatUpdates })
    }
    const result = await this.applyAction(party, { type: 'endTurn' })
    if (result.isLeft()) return left(result.value)
    return right({
      party,
      combatUpdates: [...combatUpdates, ...party.combatUpdates],
    })
  }

  private async applyAction(
    party: Party,
    action: Exclude<TPartyAction, TTradeAction>,
    aiClasses?: readonly TClassDefinition[]
  ): Promise<TTakePartyActionUseCaseResponse> {
    // REQ-333: as recusas são as da Técnica, não as de `eventActionBlock`.
    if (action.type === 'useClassTechnique')
      return this.applyClassTechnique(party, action)
    await this.provideMarketCandidates(party)
    const blocked =
      action.type === 'saveRespawnPoint' || 'decisionId' in action
        ? null
        : party.eventActionBlock(action)
    if (typeof blocked === 'string')
      return left(new ActionNotAllowedError(blocked))
    party.clearCombatUpdates()
    const turnBeforeAction = party.turn
    const combatEntry = party.members.some(({ kind }) => kind === 'aiHelper')
      ? 'recruit'
      : 'solo'
    switch (action.type) {
      case 'takeQuest':
      case 'continueQuest':
      case 'finishQuest':
      case 'abandonQuest':
      case 'takeTrialQuest':
      case 'trainWithMentor': {
        if (!this.ids)
          return left(
            new ActionInvalidError([{ field: 'type', reason: 'unknownAction' }])
          )
        const player = party.members.find(({ id }) =>
          party.turn.memberId.equals(id)
        )!.player
        const questCardId =
          action.type === 'takeQuest'
            ? action.questCardId
            : 'questId' in action
              ? player.openZoneQuests?.find(
                  ({ questId }) => questId === action.questId
                )?.questCardId
              : undefined
        const quest = questCardId
          ? await this.cardCatalog.findCard(questCardId)
          : null
        const { cards, dimension } = await this.findEventCatalog(
          party,
          false,
          quest
        )
        const result = party.takeZoneQuestAction(
          action,
          cards,
          this.clock.now(),
          this.ids,
          dimension,
          this.combatEnabled,
          aiClasses ?? (await this.cardCatalog.listClasses()),
          aiClasses !== undefined,
          combatEntry
        )
        if (result.isLeft())
          return left(new ActionNotAllowedError(result.value))
        party.completeKnockout(this.ids)
        break
      }
      case 'resolveTriggeredEffect': {
        const { cards } = await this.findEventCatalog(party)
        const result = party.resolveTriggeredEffect(
          action,
          cards,
          this.clock.now(),
          combatEntry
        )
        if (result.isLeft())
          return left(new ActionNotAllowedError(result.value))
        party.completeKnockout(this.ids)
        break
      }
      case 'rollTwice':
        if (!party.rollTwice(this.clock.now()))
          return left(new ActionNotAllowedError('zoneActionUnavailable'))
        break
      case 'inspectDeck':
        if (!party.inspectDeck(this.clock.now()))
          return left(new ActionNotAllowedError('zoneActionUnavailable'))
        break
      case 'transmute': {
        const inputs = await Promise.all(
          action.cardIds.map((id) => this.cardCatalog.findCard(id))
        )
        const collections = new Set(
          inputs.flatMap((card) => (card ? [card.collectionId] : []))
        )
        const materials = (
          await Promise.all(
            [...collections].map((id) => this.cardCatalog.listCards(id))
          )
        ).flat()
        if (!party.transmute(action.cardIds, materials, this.clock.now()))
          return left(new ActionNotAllowedError('zoneActionUnavailable'))
        break
      }
      case 'resolveEffectChoice': {
        const { cards } = await this.findEventCatalog(party)
        if (
          party.effectChoice?.options[0]?.type === 'material' &&
          action.decision === 'choose'
        ) {
          const item = party.effectChoice.options.find(
            (o) => o.optionId === action.optionIds[0]
          )
          if (item?.type === 'material') {
            const card = await this.cardCatalog.findCard(item.cardId)
            if (card) cards.set(item.cardId, card)
          }
        }
        const result = party.resolveEffectChoice(
          action,
          cards,
          this.clock.now()
        )
        if (result.isLeft())
          return left(new ActionNotAllowedError(result.value))
        break
      }
      case 'confirmCombatRoster':
      case 'respondCombatInvite':
      case 'confirmCombatOrder': {
        const { cards } = await this.findEventCatalog(party, true)
        const host = party.hostMemberId.toString()
        const now = this.clock.now()
        const { combatId, decisionId } = action
        const result =
          action.type === 'confirmCombatRoster'
            ? party.confirmCombatRoster(
                host,
                combatId,
                decisionId,
                action.inviteeMemberIds,
                cards,
                now
              )
            : action.type === 'respondCombatInvite'
              ? party.respondCombatInvite(
                  host,
                  combatId,
                  decisionId,
                  action.accept,
                  cards,
                  now
                )
              : party.confirmCombatOrder(
                  host,
                  combatId,
                  decisionId,
                  action.memberIds,
                  cards,
                  now
                )
        if (result.isLeft())
          return left(new ActionNotAllowedError(result.value))
        party.completeKnockout(this.ids)
        break
      }
      case 'escapeCombat':
      case 'combatAttack':
      case 'useAbility':
      case 'activateCombatEffect':
      case 'endCombatTurn': {
        const { cards } = await this.findEventCatalog(party)
        const result = party.takeCombatAction(
          action,
          cards,
          this.clock.now(),
          action.type === 'combatAttack' && action.boostCopyIds?.length
            ? await this.cardCatalog.listClasses()
            : []
        )
        if (result.isLeft())
          return left(new ActionNotAllowedError(result.value))
        party.completeKnockout(this.ids)
        break
      }
      case 'resolveReward': {
        const pending = party.pendingRewards.find(
          ({ id }) => id === action.rewardId
        )
        if (!pending) return left(new ActionNotAllowedError('staleReward'))
        // REQ-159: `space` fora dos espaços do destino → 400 `unknownOption`.
        if (action.choice === 'keep') {
          const spaces = rewardSpaces(pending.destination)
          const invalid = action.discard.findIndex(
            ({ space }) => space !== undefined && !spaces.includes(space)
          )
          if (invalid >= 0)
            return left(
              new ActionInvalidError([
                { field: `discard.${invalid}.space`, reason: 'unknownOption' },
              ])
            )
        }
        const { cards } = await this.findEventCatalog(party)
        const result = party.resolveReward(
          action,
          cards,
          this.clock.now(),
          this.ids
        )
        if (result.isLeft())
          return left(new ActionNotAllowedError(result.value))
        party.completeKnockout(
          this.ids,
          pending.source.type === 'combatEvent'
            ? pending.source.combatId
            : undefined
        )
        break
      }
      case 'startEvent':
      case 'revealEvent':
      case 'payEventRequirement':
      case 'resolveEvent':
      case 'giveUpEvent':
      case 'escapeEvent': {
        const { zone, dimension, cards } = await this.findEventCatalog(
          party,
          action.type === 'revealEvent' && this.combatEnabled
        )
        const result = party.takeEventAction(
          action,
          zone,
          dimension,
          cards,
          this.clock.now(),
          this.ids,
          this.combatEnabled,
          combatEntry
        )
        if (result.isLeft()) {
          const refusal = result.value
          return left(
            typeof refusal === 'string'
              ? new ActionNotAllowedError(refusal)
              : refusal.reason === 'paymentRestricted'
                ? new ActionNotAllowedError(refusal)
                : new ActionNotAllowedError(
                    refusal.reason,
                    undefined,
                    undefined,
                    refusal.checks
                  )
          )
        }
        party.completeKnockout(this.ids)
        break
      }
      case 'move': {
        const origin = await this.findActorZone(party)
        const moved = party.move(
          action.zoneId,
          this.clock.now(),
          action.viaZoneId,
          origin ?? undefined
        )
        if (moved.isLeft()) {
          const reason = moved.value
          if (typeof reason === 'object')
            return left(new ActionNotAllowedError(reason))
          switch (reason) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'zoneNotInMap':
              return left(
                new ActionInvalidError([
                  { field: 'zoneId', reason: 'zoneNotInMap' },
                ])
              )
            case 'viaZoneNotInMap':
              return left(
                new ActionInvalidError([
                  { field: 'viaZoneId', reason: 'zoneNotInMap' },
                ])
              )
            case 'noActionPoints':
              return left(new ActionNotAllowedError('noActionPoints'))
            case 'noMount':
              return left(new ActionNotAllowedError('noMount'))
            case 'notConnected':
              return left(new ActionNotAllowedError('notConnected'))
            default: {
              const _exhaustive: never = reason
              return _exhaustive
            }
          }
        }
        party.resolveZoneMoment(
          'move',
          (await this.findEventCatalog(party)).cards,
          this.clock.now()
        )
        party.completeKnockout(this.ids)
        break
      }
      case 'recover': {
        const recovered = party.recover(
          action.option,
          this.clock.now(),
          await this.findActorZone(party)
        )
        if (recovered.isLeft()) {
          const reason = recovered.value
          if (typeof reason === 'object')
            return left(new ActionNotAllowedError(reason))
          switch (reason) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'noActionPoints':
              return left(new ActionNotAllowedError('noActionPoints'))
            default: {
              const _exhaustive: never = reason
              return _exhaustive
            }
          }
        }
        party.resolveZoneMoment(
          'recover',
          (await this.findEventCatalog(party)).cards,
          this.clock.now()
        )
        break
      }
      case 'adjustDeck': {
        const adjusted = party.adjustDeck(
          action.build,
          await this.findDeckCatalog(party, action.build),
          this.clock.now(),
          await this.findActorZone(party)
        )
        if (adjusted.isLeft()) {
          const refusal = adjusted.value
          if (typeof refusal === 'object') {
            if (refusal.reason === 'paymentRestricted')
              return left(new ActionNotAllowedError(refusal))
            return left(
              new ActionNotAllowedError(refusal.reason, refusal.cardId)
            )
          }
          switch (refusal) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'noActionPoints':
            case 'buildBelowMinimum':
            case 'tcgFolderFull':
              return left(new ActionNotAllowedError(refusal))
            default: {
              const _exhaustive: never = refusal
              return _exhaustive
            }
          }
        }
        break
      }
      case 'prepare': {
        if (action.operation === 'useClassTechnique')
          return this.applyClassTechnique(party, action)
        if (action.operation === 'useAbility') {
          const { zone, dimension, cards } = await this.findEventCatalog(party)
          const result = party.useAdventureAbility(
            action,
            zone,
            dimension,
            cards,
            this.clock.now()
          )
          if (result.isLeft())
            return left(
              result.value === 'sessionNotActive'
                ? new PartySessionNotActiveError()
                : new ActionNotAllowedError(result.value)
            )
          party.completeKnockout(this.ids)
          break
        }
        const catalog = {
          cards:
            action.operation === 'activate' && party.eventEncounter
              ? [...(await this.findEventCatalog(party)).cards.values()]
              : await this.findPrepareCatalog(party, action),
        }
        const at = this.clock.now()
        let prepared: ReturnType<Party['prepare']>
        if (action.operation === 'activate') {
          if (!this.ids) {
            return left(
              new ActionInvalidError([
                { field: 'operation', reason: 'unknownOperation' },
              ])
            )
          }
          prepared = party.prepare(action, catalog, at, this.ids)
        } else if (action.operation === 'openBooster') {
          prepared = party.prepare(action, catalog, at, this.ids)
        } else {
          prepared = party.prepare(action, catalog, at)
        }
        if (prepared.isLeft()) {
          const refusal = prepared.value
          if (typeof refusal === 'object') {
            if (refusal.reason === 'paymentRestricted')
              return left(new ActionNotAllowedError(refusal))
            return left(
              new ActionNotAllowedError(refusal.reason, refusal.cardId)
            )
          }
          switch (refusal) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            default: {
              const _exhaustive: never = refusal
              return _exhaustive
            }
          }
        }
        break
      }
      case 'useVault': {
        const used = party.useVault(
          action.operations,
          await this.findVaultCatalog(party, action.operations),
          this.clock.now()
        )
        if (used.isLeft()) {
          const refusal = used.value
          if (typeof refusal === 'object') {
            if (refusal.reason === 'paymentRestricted')
              return left(new ActionNotAllowedError(refusal))
            return left(
              new ActionNotAllowedError(
                refusal.reason,
                refusal.cardId,
                refusal.operationIndex
              )
            )
          }
          switch (refusal) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'noActionPoints':
            case 'zoneActionUnavailable':
              return left(new ActionNotAllowedError(refusal))
            default: {
              const _exhaustive: never = refusal
              return _exhaustive
            }
          }
        }
        break
      }
      case 'visitMarket': {
        const visited = party.visitMarket(
          action.operations,
          await this.findMarketCatalog(party),
          this.clock.now()
        )
        if (visited.isLeft()) {
          const refusal = visited.value
          if (typeof refusal === 'object') {
            if (refusal.reason === 'paymentRestricted')
              return left(new ActionNotAllowedError(refusal))
            return left(
              new ActionNotAllowedError(
                refusal.reason,
                refusal.cardId,
                refusal.operationIndex
              )
            )
          }
          switch (refusal) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'noActionPoints':
            case 'zoneActionUnavailable':
              return left(new ActionNotAllowedError(refusal))
            default: {
              const _exhaustive: never = refusal
              return _exhaustive
            }
          }
        }
        break
      }
      case 'visitBlacksmith': {
        const visited = party.visitBlacksmith(
          action.operations,
          await this.findBlacksmithCatalog(party),
          this.clock.now()
        )
        if (visited.isLeft()) {
          const refusal = visited.value
          if (typeof refusal === 'object') {
            if (refusal.reason === 'paymentRestricted')
              return left(new ActionNotAllowedError(refusal))
            return left(
              new ActionNotAllowedError(
                refusal.reason,
                refusal.cardId,
                refusal.operationIndex
              )
            )
          }
          switch (refusal) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'noActionPoints':
            case 'zoneActionUnavailable':
              return left(new ActionNotAllowedError(refusal))
            default: {
              const _exhaustive: never = refusal
              return _exhaustive
            }
          }
        }
        break
      }
      case 'artificerWorkshop': {
        const { cards, zone } = await this.findBlacksmithCatalog(party)
        const worked = party.artificerWorkshop(
          action.operations,
          { cards, zone },
          this.clock.now()
        )
        if (worked.isLeft()) {
          const refusal = worked.value
          if (typeof refusal === 'object') {
            if (refusal.reason === 'paymentRestricted')
              return left(new ActionNotAllowedError(refusal))
            return left(
              new ActionNotAllowedError(
                refusal.reason,
                refusal.cardId,
                refusal.operationIndex
              )
            )
          }
          switch (refusal) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'noActionPoints':
            case 'artificerInactive':
              return left(new ActionNotAllowedError(refusal))
            default: {
              const _exhaustive: never = refusal
              return _exhaustive
            }
          }
        }
        break
      }
      case 'scavenge': {
        const scavenged = party.scavenge(
          action.cardId,
          await this.findScavengeCatalog(party),
          this.clock.now(),
          this.ids,
          this.eventActionsEnabled
        )
        if (scavenged.isLeft()) {
          const refusal = scavenged.value
          if (typeof refusal === 'object')
            return left(new ActionNotAllowedError(refusal))
          switch (refusal) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            case 'noActionPoints':
            case 'zoneActionUnavailable':
            case 'notScavengeable':
            case 'inventoryFull':
              return left(new ActionNotAllowedError(refusal))
            default: {
              const _exhaustive: never = refusal
              return _exhaustive
            }
          }
        }
        break
      }
      case 'saveRespawnPoint': {
        const actor = party.members.find(({ id }) =>
          id.equals(party.turn.memberId)
        )
        const zone = actor
          ? await this.cardCatalog.findCard(actor.player.zoneId)
          : null
        const result = party.saveRespawnPoint(
          zone?.type === 'zone' ? zone : null,
          this.clock.now()
        )
        if (result.isLeft())
          return left(
            result.value === 'sessionNotActive'
              ? new PartySessionNotActiveError()
              : new ActionNotAllowedError(result.value)
          )
        break
      }
      case 'completeDimension': {
        if (!this.ids)
          return left(
            new ActionInvalidError([{ field: 'type', reason: 'unknownAction' }])
          )
        const { zone, dimension, cards } = await this.findEventCatalog(party)
        const completed = party.completeDimension(
          zone,
          dimension,
          cards,
          this.clock.now(),
          this.ids,
          combatEntry
        )
        if (completed.isLeft())
          return left(new ActionNotAllowedError(completed.value))
        party.completeKnockout(this.ids)
        break
      }
      case 'endTurn': {
        const ended = party.endTurn(this.clock.now())
        if (ended.isLeft()) {
          const reason = ended.value
          switch (reason) {
            case 'sessionNotActive':
              return left(new PartySessionNotActiveError())
            default: {
              const _exhaustive: never = reason
              return _exhaustive
            }
          }
        }
        break
      }
      default: {
        const _exhaustive: never = action
        return _exhaustive
      }
    }

    const bossVictory = party.combatUpdates.find(
      (update) =>
        update.type === 'combatEnded' &&
        update.result.finalBoss &&
        update.result.resolution === 'victory'
    )
    if (action.type === 'completeDimension' || bossVictory) {
      const { dimension, cards } = await this.findEventCatalog(party)
      if (
        dimension?.completion &&
        (bossVictory || !dimension.completion.finalBoss)
      ) {
        const result = party.applyDimensionCompletion(
          dimension,
          cards,
          this.successorEnabled
            ? await findDimensionSuccessor(this.cardCatalog, dimension)
            : null,
          this.clock.now(),
          this.ids,
          bossVictory?.type === 'combatEnded'
            ? bossVictory.result.participants
              ? 0
              : bossVictory.result.peakDelta
            : null,
          turnBeforeAction
        )
        if (result.isLeft()) {
          const { dimensionCardId, problems } = result.value
          return left(new DimensionInvalidError(dimensionCardId, problems))
        }
      }
    }
    return right({ party })
  }

  /** REQ-139: o fim da rodada pode precisar de um novo pool; o agregado recebe as elegíveis da coleção vigente (D-116, D-125). */
  private async provideMarketCandidates(party: Party): Promise<void> {
    if (this.marketCandidatesProvided || !party.hasSinglesMarkets) return
    const dimension = await this.cardCatalog.findCard(
      party.dimension.dimensionCardId
    )
    const collectionIds =
      party.dimension.commercialCollectionIds ??
      (dimension?.type === 'dimension' ? [dimension.collectionId] : [])
    party.provideMarketCandidates(
      marketCandidatesOf(await listMarketCards(this.cardCatalog, collectionIds))
    )
  }

  private async findActorZone(party: Party): Promise<TCard | undefined> {
    const actor = party.members.find(({ id }) => id.equals(party.turn.memberId))
    return actor
      ? ((await this.cardCatalog.findCard(actor.player.zoneId)) ?? undefined)
      : undefined
  }

  private async findEventCatalog(
    party: Party,
    revealingCombat = false,
    quest: TCard | null = null
  ) {
    const player = party.members.find(({ id }) =>
      id.equals(party.turn.memberId)
    )?.player
    const known = this.simulationCards
    const dimensionId = party.dimension.dimensionCardId
    const cachedZone = player && known?.get(player.zoneId)
    const cachedDimension = known?.get(dimensionId)
    const [foundZone, foundDimension] =
      cachedZone && cachedDimension
        ? [cachedZone, cachedDimension]
        : await Promise.all([
            player ? this.cardCatalog.findCard(player.zoneId) : null,
            this.cardCatalog.findCard(dimensionId),
          ])
    const zone = foundZone?.type === 'zone' ? foundZone : null
    const dimension =
      foundDimension?.type === 'dimension' ? foundDimension : null
    const zoneType =
      party.eventEncounter?.zoneType ??
      party.combatOutcomeZone ??
      party.questRewardDelivery?.zoneType ??
      zone?.zoneType
    const deck = dimension?.eventDecks?.find(
      (entry) => entry.zoneType === zoneType
    )
    const savedDeck = party.eventDecks.find(
      (entry) => entry.zoneType === zoneType
    )
    const reservedCardId = party.questAttempt?.reservedCardId
    const questStage =
      quest?.type === 'zoneQuest'
        ? quest.stages[
            player?.openZoneQuests?.find(
              ({ questCardId }) => questCardId === quest.id
            )?.stageIndex ?? 0
          ]
        : undefined
    const ids = new Set<string>()
    const addRewardSteps = (
      steps: readonly { type: string; cardId?: string }[] | undefined
    ): void => {
      for (const step of steps ?? [])
        if (
          (step.type === 'grantReward' || step.type === 'searchReward') &&
          step.cardId !== undefined
        )
          ids.add(step.cardId)
    }
    for (const { cardId } of dimension?.completion?.grandPrize.cards ?? [])
      ids.add(cardId)
    for (const { player: member } of party.members)
      for (const { questCardId } of member.openZoneQuests ?? [])
        ids.add(questCardId)
    if (reservedCardId) ids.add(reservedCardId)
    if (questStage?.type === 'randomEvent') ids.add(questStage.eventCardId)
    for (const { cardId } of deck?.cards ?? []) ids.add(cardId)
    for (const id of savedDeck?.cards ?? []) ids.add(id)
    for (const id of savedDeck?.discard ?? []) ids.add(id)
    for (const id of party.rewardDecks.find(
      (entry) => entry.zoneType === zoneType
    )?.cards ?? [])
      ids.add(id)
    for (const entry of party.config.reserveDeck)
      if (entry.type === 'card') ids.add(entry.cardId)
    for (const { cardId } of party.pendingRewards) ids.add(cardId)
    for (const id of party.boosterQueue?.remaining ?? []) ids.add(id)
    addRewardSteps(
      party.questRewardDelivery?.steps ??
        (quest?.type === 'zoneQuest' ? quest.rewards : [])
    )
    for (const outcome of [
      party.eventEncounter?.card?.goodOutcome,
      party.eventEncounter?.card?.badOutcome,
      party.combatOutcomeCard?.goodOutcome,
      party.combatOutcomeCard?.badOutcome,
      questStage?.type === 'combatEvent'
        ? questStage.combat.goodOutcome
        : undefined,
      questStage?.type === 'combatEvent'
        ? questStage.combat.badOutcome
        : undefined,
    ])
      addRewardSteps(outcome?.steps)
    // Direto no conjunto, sem listas intermediárias: é o trecho mais quente da simulação (D-165).
    for (const member of revealingCombat ||
    party.combatActor ||
    party.combatOutcomeCard ||
    quest
      ? party.members.map(({ player }) => player)
      : player
        ? [player]
        : []) {
      for (const id of member.hand) ids.add(id)
      for (const id of member.deck) ids.add(id)
      for (const id of member.discard) ids.add(id)
      for (const { cardId } of member.inventory) ids.add(cardId)
      for (const id of Object.values(member.equipment))
        if (id !== null) ids.add(id)
      if (member.mount) ids.add(member.mount.cardId)
    }
    for (const receipt of party.eventEncounter?.payments ?? [])
      for (const { cardId } of receipt.handCards ?? []) ids.add(cardId)
    const cards = new Map<string, TCard>()
    if (known) {
      // Mantém a ordem do conjunto mesmo com referências de outras coleções.
      for (const id of ids) {
        const card = known.get(id) ?? (await this.cardCatalog.findCard(id))
        if (card) cards.set(card.id, card)
      }
    } else {
      for (const card of await Promise.all(
        [...ids].map((id) => this.cardCatalog.findCard(id))
      )) {
        if (card) cards.set(card.id, card)
      }
    }
    if (revealingCombat) {
      const grants = new Set<string>()
      for (const card of cards.values()) {
        if (card.type !== 'combatEvent') continue
        for (const step of [
          ...(card.goodOutcome.steps ?? []),
          ...(card.badOutcome.steps ?? []),
        ]) {
          if (
            (step.type === 'grantReward' || step.type === 'searchReward') &&
            !ids.has(step.cardId)
          )
            grants.add(step.cardId)
        }
      }
      for (const card of await Promise.all(
        [...grants].map((id) => this.cardCatalog.findCard(id))
      )) {
        if (card) cards.set(card.id, card)
      }
    }
    if (zone) cards.set(zone.id, zone)
    if (dimension) cards.set(dimension.id, dimension)
    if (quest) cards.set(quest.id, quest)
    return { zone, dimension, cards }
  }

  /**
   * O que o Preparar precisa do catálogo (D-79): a carta a equipar e os
   * equipamentos em uso pelo membro da vez. A que o catálogo não tem fica de
   * fora (o agregado a trata como não equipamento).
   */
  private async findPrepareCatalog(
    party: Party,
    operation: Exclude<
      TPrepareOperation,
      { operation: 'useAbility' | 'useClassTechnique' }
    >
  ): Promise<TCard[]> {
    const actor = party.members.find((member) =>
      member.id.equals(party.turn.memberId)
    )
    const cardIds = new Set(
      Object.values(actor?.player.equipment ?? {}).filter(
        (cardId): cardId is string => cardId !== null
      )
    )
    if (operation.operation !== 'unequip') cardIds.add(operation.cardId)
    if (actor && operation.operation === 'activate') {
      cardIds.add(actor.player.zoneId)
      if (actor.player.mount) cardIds.add(actor.player.mount.cardId)
      actor.player.inventory.forEach(({ cardId }) => cardIds.add(cardId))
      actor.player.hand.forEach((cardId) => cardIds.add(cardId))
      actor.player.discard.forEach((cardId) => cardIds.add(cardId))
    }
    const cards: TCard[] = []
    for (const cardId of cardIds) {
      const card = await this.cardCatalog.findCard(cardId)
      if (card) cards.push(card)
    }
    if (operation.operation === 'openBooster') {
      await this.addBoosterCollections(cards)
    }
    return cards
  }

  /**
   * REQ-144: o sorteio do booster usa as cartas publicadas da coleção dele; o
   * catálogo do agregado recebe essas cartas junto do booster.
   */
  private async addBoosterCollections(
    cards: TCard[],
    boosters: readonly TCard[] = cards
  ): Promise<void> {
    const collectionIds = new Set(
      boosters.flatMap((card) =>
        card.type === 'item' &&
        card.itemCategory === 'booster' &&
        card.boosterCollectionId !== null
          ? [card.boosterCollectionId]
          : []
      )
    )
    const known = new Set(cards.map(({ id }) => id))
    for (const collectionId of collectionIds) {
      for (const card of await this.cardCatalog.listCards(collectionId)) {
        if (known.has(card.id)) continue
        known.add(card.id)
        cards.push(card)
      }
    }
  }

  /**
   * O que o Vasculhar precisa do catálogo (REQ-90, D-87): a zona atual do
   * membro da vez, a Carta de Dimensão do grupo, as cartas do inventário e as
   * citadas pela entrada de `rewardDecks` do tipo da zona. O que o catálogo
   * não tem fica `null` ou de fora (sem alvos).
   */
  private async findScavengeCatalog(party: Party): Promise<{
    zone: TZoneCard | null
    dimension: TDimensionCard | null
    cards: TCard[]
  }> {
    const actor = party.members.find((member) =>
      member.id.equals(party.turn.memberId)
    )
    const found = actor
      ? await this.cardCatalog.findCard(actor.player.zoneId)
      : null
    const zone = found?.type === 'zone' ? found : null
    const foundDimension = await this.cardCatalog.findCard(
      party.dimension.dimensionCardId
    )
    const dimension =
      foundDimension?.type === 'dimension' ? foundDimension : null

    const cardIds = new Set(
      (actor?.player.inventory ?? []).map(({ cardId }) => cardId)
    )
    const entry = dimension?.rewardDecks.find(
      (deck) => deck.zoneType === zone?.zoneType
    )
    entry?.cards.forEach(({ cardId }) => cardIds.add(cardId))
    // A carta extra sai do deck da partida, que pode ter cartas a mais (REQ-393).
    party.rewardDecks
      .find((deck) => deck.zoneType === zone?.zoneType)
      ?.cards.forEach((cardId) => cardIds.add(cardId))
    const cards: TCard[] = []
    for (const cardId of cardIds) {
      const card = await this.cardCatalog.findCard(cardId)
      if (card) cards.push(card)
    }
    return { zone, dimension, cards }
  }

  /**
   * O que o Ir ao Mercado precisa do catálogo (REQ-140): a zona atual, a
   * coleção vigente inteira (a vitrine pode repor com qualquer elegível, ou
   * sortear novo pool), o estoque da zona (de qualquer coleção, D-124),
   * os boosters da coleção vigente e as cartas do inventário e da pasta.
   */
  private async findMarketCatalog(party: Party): Promise<{
    zone: TZoneCard | null
    cards: TCard[]
    collectionId: string | null
    commercialCollectionIds: readonly string[]
  }> {
    const player = party.members.find(({ id }) =>
      id.equals(party.turn.memberId)
    )?.player
    const [zone, dimension] = await Promise.all([
      player ? this.cardCatalog.findCard(player.zoneId) : null,
      this.cardCatalog.findCard(party.dimension.dimensionCardId),
    ])
    const collectionId =
      dimension?.type === 'dimension' ? dimension.collectionId : null
    const commercialCollectionIds =
      party.dimension.commercialCollectionIds ??
      (collectionId === null ? [] : [collectionId])
    const cards = new Map<string, TCard>()
    if (commercialCollectionIds.length > 0) {
      for (const card of await listMarketCards(
        this.cardCatalog,
        commercialCollectionIds
      ))
        cards.set(card.id, card)
      for (const card of await findMarketBoosters(
        this.cardCatalog,
        commercialCollectionIds
      ))
        cards.set(card.id, card)
    }
    const cardIds = [
      ...party.marketPool.map(({ cardId }) => cardId),
      ...party.markets.flatMap(({ showcase }) =>
        showcase.filter((id): id is string => id !== null)
      ),
      ...(zone?.type === 'zone' ? (zone.market?.stock ?? []) : []),
      ...(zone?.type === 'zone' ? (zone.market?.mounts ?? []) : []),
      ...(player?.mount ? [player.mount.cardId] : []),
      ...(player?.inventory ?? []).map(({ cardId }) => cardId),
      ...(player?.tcgFolder ?? []).map(({ cardId }) => cardId),
    ]
    for (const cardId of cardIds) {
      if (cards.has(cardId)) continue
      const card = await this.cardCatalog.findCard(cardId)
      if (card) cards.set(cardId, card)
    }
    return {
      zone: zone?.type === 'zone' ? zone : null,
      cards: [...cards.values()],
      collectionId,
      commercialCollectionIds,
    }
  }

  /**
   * O que o Ir ao Ferreiro precisa do catálogo (REQ-149): a carta da zona atual
   * do membro da vez, o equipamento em uso, o inventário e os equipamentos que
   * as receitas do inventário criam.
   */
  private async findBlacksmithCatalog(
    party: Party
  ): Promise<{ zone: TZoneCard | null; cards: TCard[] }> {
    const player = party.members.find(({ id }) =>
      id.equals(party.turn.memberId)
    )?.player
    if (!player) return { zone: null, cards: [] }
    const zone = await this.cardCatalog.findCard(player.zoneId)
    const cards = new Map<string, TCard>()
    const load = async (cardId: string) => {
      if (cards.has(cardId)) return
      const card = await this.cardCatalog.findCard(cardId)
      if (card) cards.set(cardId, card)
    }
    for (const cardId of Object.values(player.equipment))
      if (cardId !== null) await load(cardId)
    for (const { cardId } of player.inventory) await load(cardId)
    for (const card of [...cards.values()])
      if (card.type === 'item' && card.recipe)
        await load(card.recipe.equipmentId)
    return {
      zone: zone?.type === 'zone' ? zone : null,
      cards: [...cards.values()],
    }
  }

  /**
   * O que o Usar cofre precisa do catálogo (D-82): as ações da zona atual do
   * membro da vez, as cartas que as operações, a build, a pasta e o cofre
   * citam, e as classes do jogador. O que o catálogo não tem fica de fora (o
   * agregado trata a carta como inexistente e a classe como sem trava).
   */
  private async findVaultCatalog(
    party: Party,
    operations: readonly TVaultOperation[]
  ): Promise<{
    cards: TCard[]
    classes: TClassDefinition[]
    zoneActions: TZoneAction[]
    zone: TCard | null
  }> {
    const actor = party.members.find((member) =>
      member.id.equals(party.turn.memberId)
    )
    const player = actor?.player
    const zone = player ? await this.cardCatalog.findCard(player.zoneId) : null

    const cardIds = new Set<string>()
    for (const operation of operations) {
      switch (operation.operation) {
        case 'store':
        case 'take':
        case 'discard':
        case 'openBooster':
          cardIds.add(operation.cardId)
          break
        case 'saveDeck':
          operation.cards.forEach(({ cardId }) => cardIds.add(cardId))
          break
        case 'editBuild':
          operation.build.forEach(({ cardId }) => cardIds.add(cardId))
          break
        case 'storeGold':
        case 'takeGold':
        case 'unpackDeck':
        case 'swapBuild':
          break
        default: {
          const _exhaustive: never = operation
          return _exhaustive
        }
      }
    }
    for (const { cardId } of [
      ...(player?.build ?? []),
      ...(player?.tcgFolder ?? []),
      ...(player?.vault.slots ?? []),
      ...(player?.vault.decks.flat() ?? []),
    ]) {
      cardIds.add(cardId)
    }
    const cards: TCard[] = []
    for (const cardId of cardIds) {
      const card = await this.cardCatalog.findCard(cardId)
      if (card) cards.push(card)
    }
    const opened = new Set(
      operations.flatMap((operation) =>
        operation.operation === 'openBooster' ? [operation.cardId] : []
      )
    )
    await this.addBoosterCollections(
      cards,
      cards.filter(({ id }) => opened.has(id))
    )
    const classes: TClassDefinition[] = []
    for (const { playerClass } of player?.playerClasses ?? []) {
      const definition = await this.cardCatalog.findClass(playerClass)
      if (definition) classes.push(definition)
    }
    return {
      cards,
      classes,
      zone,
      zoneActions: zone?.type === 'zone' ? [...zone.zoneActions] : [],
    }
  }

  /**
   * O que o Ajustar deck precisa do catálogo (D-71): as cartas de atributo
   * que o jogador tem (build e pasta) e as classes dele. Carta ou classe que
   * o catálogo não tem fica de fora (o agregado trata como sem limite e
   * mantém a trava).
   */
  private async findDeckCatalog(
    party: Party,
    build: readonly { cardId: string }[]
  ): Promise<{ cards: TAttributeCard[]; classes: TClassDefinition[] }> {
    const actor = party.members.find((member) =>
      member.id.equals(party.turn.memberId)
    )
    const cardIds = new Set(
      [
        ...(actor?.player.build ?? []),
        ...(actor?.player.tcgFolder ?? []),
        ...(actor?.player.mount?.tcgFolder ?? []),
        ...build,
      ].map((entry) => entry.cardId)
    )
    const cards: TAttributeCard[] = []
    for (const cardId of cardIds) {
      const card = await this.cardCatalog.findCard(cardId)
      if (card?.type === 'attribute') cards.push(card)
    }
    const classes: TClassDefinition[] = []
    for (const { playerClass } of actor?.player.playerClasses ?? []) {
      const definition = await this.cardCatalog.findClass(playerClass)
      if (definition) classes.push(definition)
    }
    return { cards, classes }
  }
}
