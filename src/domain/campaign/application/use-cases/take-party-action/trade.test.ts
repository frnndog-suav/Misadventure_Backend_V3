import { expect, it } from 'vitest'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '../../../enterprise/entities/party-member'
import type { TAutomaticTurnEvent } from '../../../enterprise/ai-turn/public-events'
import {
  makeDimensionCard,
  makeUrbanZoneCard,
} from '../../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { sequentialIds } from '../../../../../../test/fakes/sequential-ids'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'
import { TakePartyActionUseCase } from '.'

it.each([true, false])(
  'REQ-195: retoma a vez da IA uma vez após recarregar a oferta (aceite %s)',
  async (accept) => {
    const zone = makeUrbanZoneCard({
      id: 'fixture.gray-harbor',
      zoneActions: [],
    })
    const dimension = makeDimensionCard({
      id: 'fixture.test-dimension',
      completion: {
        zoneTitle: zone.title,
        requirement: [
          { cardId: 'a', count: 1 },
          { cardId: 'b', count: 1 },
        ],
        grandPrize: { gold: 0, cards: [] },
        finalBoss: null,
      },
    })
    const human = PartyMember.create(
      {
        characterName: 'Lia',
        kind: 'human',
        player: makePlayerState({
          completionItems: [{ cardId: 'b', quantity: 1 }],
        }),
      },
      new UniqueEntityID('host')
    )
    const helper = PartyMember.create(
      {
        characterName: 'Guia',
        kind: 'aiHelper',
        player: makePlayerState({
          completionItems: [{ cardId: 'a', quantity: 1 }],
        }),
      },
      new UniqueEntityID('helper')
    )
    const party = makeParty({
      status: 'inSession',
      revision: 3,
      hostMemberId: human.id,
      members: [human, helper],
      turnOrder: [helper.id, human.id],
      turn: { memberId: helper.id, round: 2, actionPoints: 0 },
    })
    const catalog = new InMemoryCardCatalog()
    catalog.cards = [zone, dimension]
    const repository = new InMemoryPartiesRepository()
    const actions = new TakePartyActionUseCase(
      repository,
      fixedClock(),
      catalog,
      sequentialIds()
    )

    const opened: TAutomaticTurnEvent[] = []
    party.recordAutomaticTurn(opened)
    expect((await actions.executeAiTurn(party)).isRight()).toBe(true)
    party.setAutomaticTurnPaused(true)
    const trade = party.pendingTrade!
    expect(opened).toEqual([
      {
        type: 'tradeOpened',
        payload: {
          tradeId: trade.id,
          initiatorMemberId: 'helper',
          inviteeMemberId: 'host',
        },
      },
    ])
    expect(party.turn).toMatchObject({
      memberId: helper.id,
      round: 2,
      actionPoints: 0,
    })

    await repository.create(party)
    const loaded = (await repository.findById(party.id.toString()))!
    const resumed: TAutomaticTurnEvent[] = []
    loaded.recordAutomaticTurn(resumed)
    const action = {
      type: 'respondToTrade' as const,
      tradeId: trade.id,
      accept,
    }
    const response = await actions.executeHumanAction(loaded, action)
    expect(response.isRight()).toBe(true)
    if (response.isLeft()) throw response.value
    expect(response.value.tradeResult?.outcome).toBe(
      accept ? 'accepted' : 'declined'
    )
    expect((await actions.executeAiTurn(loaded)).isRight()).toBe(true)
    expect(resumed.filter(({ type }) => type.startsWith('trade'))).toEqual([
      { type: 'tradeResolved', payload: response.value.tradeResult },
    ])
    expect(loaded.turn).toMatchObject({ memberId: human.id, round: 2 })
    expect(loaded.pendingTrade).toBeNull()
    expect(loaded.automaticTradeAttempted).toBe(false)
    const duplicate = await actions.executeHumanAction(loaded, action)
    expect(duplicate.value).toMatchObject({ details: { reason: 'staleTrade' } })
    expect(loaded.members.map(({ player }) => player.gold)).toEqual(
      accept ? [11, 9] : [10, 10]
    )
  }
)
