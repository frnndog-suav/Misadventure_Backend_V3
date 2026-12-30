import { describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'

import { PartyPresenter } from '.'

describe('REQ-335', () => {
  it('preserva ordem e repeticoes apenas para o jogador local', () => {
    const discard = ['strength', 'dexterity', 'strength']
    const member = (kind: 'human' | 'aiHelper') =>
      PartyMember.create(
        {
          characterName: kind,
          kind,
          player: makePlayerState({ discard }),
        },
        new UniqueEntityID(kind)
      )
    const host = member('human')
    const party = makeParty({
      members: [host, member('aiHelper')],
      hostMemberId: host.id,
    })
    const [local, helper] = PartyPresenter.toHTTP(party, new Map(), []).members
    const pile = local.player.attributeDiscardPile
    expect(pile?.map((entry) => entry.cardId)).toEqual(discard)
    expect(new Set(pile?.map((entry) => entry.copyId)).size).toBe(3)
    expect(helper.player.attributeDiscardPile).toBeNull()
    expect(helper.player.attributeDiscardPileCount).toBe(3)
    expect(local.player).not.toHaveProperty('deck')
  })
})
