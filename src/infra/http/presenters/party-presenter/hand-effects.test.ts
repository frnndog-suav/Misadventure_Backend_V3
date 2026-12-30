import { describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import { makeAttributeCard } from '../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'

import { PartyPresenter } from '.'

// T-217: efeitos ativáveis das cartas Aprimoradas da mão (REQ-276; CONTRATO v1.130).

const SPARK = makeAttributeCard({
  id: 'fixture.spark-enhanced',
  attributeKind: 'enhanced',
  effects: [
    {
      text: 'Ganhe 5 de ouro.',
      trigger: null,
      cost: [{ kind: 'spendVigor', amount: 1 }],
      activation: [{ kind: 'gainGold', amount: 5 }],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ],
})
const CARDS = new Map<string, TCard>([[SPARK.id, SPARK]])

describe('PartyPresenter — efeitos ativáveis da mão (REQ-276)', () => {
  it("REQ-276: o membro da vez recebe o item com source 'hand'; o outro membro recebe []", () => {
    const member = (id: string, name: string) =>
      PartyMember.create(
        {
          characterName: name,
          kind: 'human',
          player: makePlayerState({ hand: [SPARK.id] }),
        },
        new UniqueEntityID(id)
      )
    const host = member('member-1', 'Lia')
    const guest = member('member-2', 'Bruno')
    const party = makeParty({
      status: 'inSession',
      members: [host, guest],
      hostMemberId: host.id,
      turn: { round: 1, memberId: host.id, actionPoints: 3 },
    })

    const [first, second] = PartyPresenter.toHTTP(party, CARDS, []).members

    expect(first.player.activatableEffects).toEqual([
      {
        cardId: SPARK.id,
        effectIndex: 0,
        source: 'hand',
        handPayment: null,
        allyTargetIds: [],
      },
    ])
    expect(first.player.availableActions).toContain('prepare')
    expect(second.player.activatableEffects).toEqual([])
  })
})
