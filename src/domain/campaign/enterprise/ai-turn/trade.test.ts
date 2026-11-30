import { describe, expect, it } from 'vitest'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember, type TPlayerState } from '../entities/party-member'
import {
  makeDimensionCard,
  makeItemCard,
  makeZoneCard,
} from '../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'
import { aiAcceptsTrade, aiTradeProposal } from './trade'

const zone = makeZoneCard({ id: 'fixture.gray-harbor' })
const a = { cardId: 'fixture.a', count: 1 }
const b = { cardId: 'fixture.b', count: 1 }
const dimension = makeDimensionCard({
  completion: {
    zoneTitle: zone.title,
    requirement: [a, b],
    grandPrize: { cards: [], gold: 0 },
    finalBoss: null,
  },
})
const healing = makeItemCard({
  id: 'fixture.healing-supplies',
  itemCategory: 'consumable',
  effects: [
    {
      text: 'Recuperar vida',
      trigger: null,
      mark: null,
      cost: [{ kind: 'consumeSelf' }],
      activation: [{ kind: 'heal', amount: 5 }],
      duration: { kind: 'immediate' },
    },
  ],
})
const cards = new Map([[zone.id, zone]] as [
  string,
  typeof zone | typeof healing,
][])
cards.set(healing.id, healing)

function member(id: string, props: Partial<TPlayerState>) {
  return PartyMember.create(
    {
      kind: 'aiHelper',
      characterName: id,
      player: makePlayerState(props),
    },
    new UniqueEntityID(id)
  )
}

function setup(initiator: PartyMember, ...targets: PartyMember[]) {
  return makeParty({
    members: [initiator, ...targets],
    status: 'inSession',
    turnOrder: [initiator.id, ...targets.map(({ id }) => id)],
    turn: { memberId: initiator.id, round: 1, actionPoints: 0 },
  })
}

describe('REQ-194: política de negociação', () => {
  it('prioriza requisito completo, solicita só o necessário e usa ordem de membros sem consumir RNG', () => {
    const actor = member('actor', {
      completionItems: [{ cardId: a.cardId, quantity: 1 }],
    })
    const candidate = member('z-first', {
      completionItems: [{ cardId: b.cardId, quantity: 3 }],
    })
    const later = member('a-last', {
      completionItems: [{ cardId: b.cardId, quantity: 2 }],
    })
    const party = setup(actor, candidate, later)
    const rng = party.rngState
    const proposal = aiTradeProposal(party, actor, cards, dimension, [])
    expect(proposal?.invitee.id).toEqual(candidate.id)
    expect(proposal?.offer.requested.items).toEqual([
      { space: 'completionItems', cardId: b.cardId, copies: 1 },
    ])
    expect(
      aiTradeProposal(
        setup(actor, candidate, later),
        actor,
        cards,
        dimension,
        []
      )
    ).toEqual(proposal)
    expect(
      aiAcceptsTrade(
        party,
        actor,
        candidate,
        proposal!.offer,
        cards,
        dimension,
        []
      )
    ).toBe(true)
    expect(party.rngState).toEqual(rng)
    expect(candidate.player.completionItems[0].quantity).toBe(3)
  })

  it('recusa perda líquida de ouro sem progresso e veta perda de cura mesmo com conclusão', () => {
    const actor = member('actor', {
      completionItems: [{ cardId: a.cardId, quantity: 1 }],
    })
    const invitee = member('invitee', {
      health: 1,
      inventory: [{ cardId: healing.id, quantity: 1 }],
      completionItems: [{ cardId: b.cardId, quantity: 1 }],
    })
    const party = setup(actor, invitee)
    expect(
      aiAcceptsTrade(
        party,
        actor,
        invitee,
        {
          offered: { gold: 0, items: [] },
          requested: { gold: 1, items: [] },
        },
        cards,
        dimension,
        []
      )
    ).toBe(false)
    expect(
      aiAcceptsTrade(
        party,
        actor,
        invitee,
        {
          offered: { gold: 1, items: [] },
          requested: {
            gold: 0,
            items: [
              { space: 'completionItems', cardId: b.cardId, copies: 1 },
              {
                space: 'inventory',
                slotIndex: 0,
                cardId: healing.id,
                copies: 1,
              },
            ],
          },
        },
        cards,
        dimension,
        []
      )
    ).toBe(false)
  })
})
