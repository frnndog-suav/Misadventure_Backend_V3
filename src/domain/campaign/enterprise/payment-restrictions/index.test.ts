import { describe, expect, it } from 'vitest'

import { SeededRng } from '@/core/rng/seeded-rng'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import type { TPaymentCostKind } from '@/domain/catalog/enterprise/value-objects/effect'
import {
  makeAttributeCard,
  makeRandomEventCard,
  makeZoneCard,
  makeZoneEffect,
} from '../../../../../test/factories/make-card'
import { makePlayerState } from '../../../../../test/factories/make-party'
import { describeAbilityPayment, payAbility } from '../combat/payment'
import {
  eventPayment,
  requirementProgress,
  type TEventEncounter,
} from '../random-event'

const mixed = makeAttributeCard({
  id: 'mixed',
  attributes: ['strength', 'sanity'],
})
const pure = makeAttributeCard({ id: 'pure', attributes: ['strength'] })
const zone = (
  costKinds: TPaymentCostKind[] = [],
  attributes: ('sanity' | 'dexterity')[] = []
) =>
  makeZoneCard({
    effects: [
      makeZoneEffect({
        trigger: null,
        cost: [],
        activation: [{ kind: 'restrictPayment', costKinds, attributes }],
        duration: { kind: 'whileInThisZone' },
      }),
    ],
  })
const discard = {
  kind: 'discardFromHand',
  requirements: [{ attribute: 'strength', count: 2 }],
  excludeAttributes: [],
  constraint: 'none',
  random: true,
} as const
const encounter: TEventEncounter = {
  id: 'event',
  memberId: 'member',
  zoneType: 'urban',
  phase: 'encounter',
  payments: [],
  decisionDeadlineAt: null,
  card: {
    ...makeRandomEventCard(),
    requirements: [
      {
        id: 'strength',
        text: 'Força',
        kind: 'attributes',
        specific: { strength: 1 },
        any: 0,
      },
      { ...discard, id: 'discard', text: 'Descarte' },
    ],
    goodOutcome: { text: 'Sucesso', steps: [] },
    badOutcome: { text: 'Revés', steps: [] },
  },
}

describe('REQ-195 (FE) — restrições de pagamento', () => {
  it('reúne efeitos ativos e informa os bloqueios aplicáveis a cada débito', () => {
    const origin = zone(['payGold', 'spendVigor'])
    const double = makeAttributeCard({
      id: 'double-blocked',
      attributes: ['sanity', 'dexterity'],
    })
    const cards = new Map<string, TCard>(
      [origin, double].map((card) => [card.id, card])
    )
    const player = makePlayerState({
      zoneId: origin.id,
      hand: [double.id],
      statuses: [
        {
          statusId: 'attributes-lock',
          sourceCardId: 'fixture.source',
          effectIndex: 0,
          text: 'Sanidade e Destreza bloqueadas.',
          mark: 'debuff',
          duration: { kind: 'infinite' },
          activation: [
            {
              kind: 'restrictPayment',
              costKinds: [],
              attributes: ['sanity', 'dexterity'],
            },
          ],
          remaining: null,
        },
      ],
    })
    const rng = SeededRng.fromSeed(42).state()
    expect(
      payAbility(
        player,
        'source',
        [{ kind: 'spendVigor', amount: 1 }],
        cards,
        rng
      ).value
    ).toEqual({
      reason: 'paymentRestricted',
      costKinds: ['spendVigor'],
      attributes: [],
    })
    expect(
      payAbility(
        player,
        'source',
        [
          {
            ...discard,
            random: false,
            requirements: [{ attribute: 'any', count: 1 }],
          },
        ],
        cards,
        rng,
        { handCards: ['hand-1'] }
      ).value
    ).toEqual({
      reason: 'paymentRestricted',
      costKinds: [],
      attributes: ['sanity', 'dexterity'],
    })
    expect(
      payAbility(
        { ...player, vigor: 0 },
        'source',
        [{ kind: 'spendVigor', amount: 1 }],
        cards,
        rng
      ).value
    ).toEqual({
      reason: 'notEnoughVigor',
    })
  })

  it('exclui a cópia mista sem perder a elegibilidade de Força pura', () => {
    const origin = zone([], ['sanity'])
    const cards = new Map<string, TCard>(
      [origin, mixed, pure].map((card) => [card.id, card])
    )
    const player = makePlayerState({
      zoneId: origin.id,
      hand: [mixed.id, pure.id],
    })
    const rng = SeededRng.fromSeed(42)
    const before = rng.state()
    expect(requirementProgress(encounter, player, cards)[0]).toMatchObject({
      payable: true,
      eligibleHandCopyIds: ['hand-2'],
    })
    expect(
      eventPayment(
        encounter,
        'strength',
        { handCards: ['hand-1'] },
        player,
        cards,
        rng
      ).value
    ).toEqual({
      reason: 'paymentRestricted',
      attributes: ['sanity'],
      costKinds: [],
    })
    expect(rng.state()).toEqual(before)
    expect(
      eventPayment(
        encounter,
        'strength',
        { handCards: ['hand-2'] },
        player,
        cards,
        rng
      ).isRight()
    ).toBe(true)
    const random = eventPayment(
      encounter,
      'discard',
      undefined,
      player,
      cards,
      rng
    )
    expect(random.isRight()).toBe(true)
    if (random.isRight())
      expect(
        random.value.receipt.handCards?.map(({ cardId }) => cardId)
      ).toEqual([pure.id])
  })

  it.each(['attributes', 'discardFromHand'] as const)(
    'classifica %s separadamente em eventos e missões',
    (kind) => {
      const origin = zone([kind])
      const cards = new Map<string, TCard>(
        [origin, pure].map((card) => [card.id, card])
      )
      const player = makePlayerState({
        zoneId: origin.id,
        hand: [pure.id, pure.id],
      })
      const rng = SeededRng.fromSeed(42)
      const before = rng.state()
      const attrs = kind === 'attributes'
      expect(
        requirementProgress(encounter, player, cards).map(
          ({ payable }) => payable
        )
      ).toEqual([!attrs, attrs])
      const blocked = eventPayment(
        encounter,
        attrs ? 'strength' : 'discard',
        attrs ? { handCards: ['hand-1'] } : undefined,
        player,
        cards,
        rng
      )
      expect(blocked.value).toEqual({
        reason: 'paymentRestricted',
        attributes: [],
        costKinds: [kind],
      })
      expect(rng.state()).toEqual(before)
    }
  )

  it('respeita a quantidade integral no combate e preserva a recusa original quando falta uma cópia', () => {
    const origin = zone([], ['sanity'])
    const cards = new Map<string, TCard>(
      [origin, mixed, pure].map((card) => [card.id, card])
    )
    const player = makePlayerState({
      zoneId: origin.id,
      hand: [mixed.id, pure.id],
    })
    const rng = SeededRng.fromSeed(42).state()
    expect(
      describeAbilityPayment(player, 'source', [discard], cards, rng, 0, true)
        ?.canPay
    ).toBe(false)
    expect(payAbility(player, 'source', [discard], cards, rng).value).toEqual({
      reason: 'paymentRestricted',
      attributes: ['sanity'],
      costKinds: [],
    })
    expect(
      payAbility(
        { ...player, hand: [pure.id] },
        'source',
        [discard],
        cards,
        rng
      ).value
    ).toEqual({ reason: 'paymentInvalid' })
    expect(
      payAbility(
        player,
        'source',
        [{ kind: 'discardWholeHand', minimum: 1 }],
        cards,
        rng
      ).value
    ).toEqual({
      reason: 'paymentRestricted',
      attributes: ['sanity'],
      costKinds: [],
    })
    const accepted = payAbility(
      { ...player, hand: [...player.hand, pure.id] },
      'source',
      [discard],
      cards,
      rng
    )
    expect(accepted.isRight()).toBe(true)
    if (accepted.isRight())
      expect(accepted.value.player.hand).toEqual([mixed.id])
  })
})
