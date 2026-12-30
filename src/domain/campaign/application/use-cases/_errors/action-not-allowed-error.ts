import { DomainError } from '@/core/error/domain-error'
import type { TBlacksmithRefusalReason } from '../../../enterprise/blacksmith'
import type { TMarketRefusalReason } from '../../../enterprise/market-trade'
import type { TCombatRefusal } from '../../../enterprise/combat'
import type { TEffectChoiceRefusal } from '../../../enterprise/effect-choice'
import type { TTriggeredEffectRefusal } from '../../../enterprise/entities/party'
import type {
  TEventRefusal,
  TMinimumCheck,
} from '../../../enterprise/random-event'
import type { TRewardRefusal } from '../../../enterprise/rewards'
import type { TTradeRefusal } from '../../../enterprise/trade'
import type { TQuestRefusal } from '../../../enterprise/zone-quests'
import type { TPaymentRestricted } from '../../../enterprise/payment-restrictions'

/** CONTRATO §4 `ACTION_NOT_ALLOWED`; `details` = `ActionNotAllowedDetails` (FEATs seguintes acrescentam motivos). */
export type TActionNotAllowedReason =
  | 'paymentRestricted'
  | Extract<TCombatRefusal, string>
  | Exclude<
      Extract<TTradeRefusal, string>,
      'invalidTradeOffer' | 'sessionNotActive'
    >
  | 'tradeOfferUnavailable'
  | TQuestRefusal['reason']
  | TTriggeredEffectRefusal
  | TEffectChoiceRefusal
  | Extract<TEventRefusal, string>
  | TRewardRefusal
  | 'eventMinimumNotMet'
  | 'notConnected'
  | 'noActionPoints'
  | 'noCompletion'
  | 'notCompletionZone'
  | 'completionRequirementNotMet'
  | 'notOwned'
  | 'copyLimitExceeded'
  | 'buildBelowMinimum'
  | 'tcgFolderFull'
  | 'notInInventory'
  | 'notEquipment'
  | 'peakRequirementNotMet'
  | 'classRestricted'
  | 'shieldBlocked'
  | 'inventoryFull'
  | 'slotEmpty'
  | 'combatDecisionPending'
  | 'combatDecisionExpired'
  | 'combatDecisionNotOwned'
  | 'combatRecruitmentClosed'
  | 'combatCandidateIneligible'
  | 'combatOrderInvalid'
  | 'zoneActionUnavailable'
  | 'notInTcgFolder'
  | 'notStorable'
  | 'notInVault'
  | 'vaultFull'
  | 'notEnoughGold'
  | 'vaultGoldFull'
  | 'notEnoughVaultGold'
  | 'purseFull'
  | 'notAttribute'
  | 'deckSlotsFull'
  | 'deckNotFound'
  | 'notScavengeable'
  | 'equipmentNotInUse'
  | 'effectNotFound'
  | 'notActivatable'
  | 'notActivatableYet'
  | 'notEnoughVigor'
  | 'notEnoughLife'
  | 'notEnoughPeak'
  | 'paymentInvalid'
  | 'minimumNotMet'
  | 'attributeNotInDiscard'
  | 'targetUnavailable'
  | 'notAmplifiable'
  | 'amplifyUnitsExceeded'
  | 'notEnoughAmplifyCost'
  | 'notBooster'
  | 'boosterEmpty'
  | TMarketRefusalReason
  | TBlacksmithRefusalReason
  | 'artificerInactive'
  | 'techniqueUnavailable'
  | 'notInHand'

export class ActionNotAllowedError extends DomainError {
  readonly code = 'ACTION_NOT_ALLOWED'
  readonly message = 'Esta ação não é permitida agora.'
  override readonly details: {
    reason: TActionNotAllowedReason
    memberId?: string
    cause?: Extract<TTradeRefusal, object>['cause']
    cardId?: string
    operationIndex?: number
    checks?: TMinimumCheck[]
    questId?: string
    questCardId?: string
    classId?: string
    specializationId?: string
    costKinds?: TPaymentRestricted['costKinds']
    attributes?: TPaymentRestricted['attributes']
  }

  /**
   * `cardId` só em `notOwned` e `copyLimitExceeded` (CONTRATO FEAT-09);
   * `operationIndex` só no `useVault`, no `visitMarket`, no `visitBlacksmith` e no `artificerWorkshop` (CONTRATO FEAT-32, FEAT-16 e FEAT-17).
   */
  constructor(
    reason:
      | TActionNotAllowedReason
      | TQuestRefusal
      | Extract<TTradeRefusal, object>
      | TPaymentRestricted,
    cardId?: string,
    operationIndex?: number,
    checks?: TMinimumCheck[]
  ) {
    super()
    this.details =
      typeof reason === 'object'
        ? reason
        : {
            reason,
            ...(cardId === undefined ? {} : { cardId }),
            ...(operationIndex === undefined ? {} : { operationIndex }),
            ...(checks === undefined ? {} : { checks }),
          }
  }
}
