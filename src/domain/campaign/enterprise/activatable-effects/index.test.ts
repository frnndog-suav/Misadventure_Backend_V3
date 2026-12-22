import { describe, expect, it } from 'vitest'

import type {
  TCost,
  TEffect,
  THandRequirement,
} from '@/domain/catalog/enterprise/value-objects/effect'
import {
  makeAttributeCard,
  makeEquipmentCard,
  makeItemCard,
  makeZoneCard,
} from '../../../../../test/factories/make-card'
import { makePlayerState } from '../../../../../test/factories/make-party'

import { activatableEffects, handPayment } from '.'

const cost = (
  requirements: THandRequirement['requirements'],
  override: Partial<THandRequirement> = {}
): TCost => ({
  kind: 'discardFromHand',
  requirements,
  excludeAttributes: [],
  constraint: 'none',
  random: false,
  ...override,
})

const effect = (cost: readonly TCost[]): TEffect => ({
  text: 'Efeito de teste.',
  trigger: null,
  cost,
  activation: [{ kind: 'gainGold', amount: 10 }],
  duration: { kind: 'immediate' },
  mark: null,
})

describe('Instruções para pagar com cartas na mão (D-102)', () => {
  it.each([
    [
      'atributo singular',
      [cost([{ attribute: 'strength', count: 1 }])],
      1,
      'Escolha 1 carta de Força.',
    ],
    [
      'atributo plural',
      [cost([{ attribute: 'dexterity', count: 2 }])],
      2,
      'Escolha 2 cartas de Destreza.',
    ],
    [
      'qualquer singular',
      [cost([{ attribute: 'any', count: 1 }])],
      1,
      'Escolha 1 carta qualquer.',
    ],
    [
      'qualquer plural',
      [cost([{ attribute: 'any', count: 2 }])],
      2,
      'Escolha 2 cartas quaisquer.',
    ],
    [
      'mesmo atributo',
      [cost([{ attribute: 'any', count: 2 }], { constraint: 'same' })],
      2,
      'Escolha 2 cartas quaisquer do mesmo atributo.',
    ],
    [
      'atributos diferentes',
      [cost([{ attribute: 'any', count: 2 }], { constraint: 'distinct' })],
      2,
      'Escolha 2 cartas quaisquer de atributos diferentes.',
    ],
    [
      'exclusões e restrição',
      [
        cost([{ attribute: 'any', count: 2 }], {
          excludeAttributes: ['strength', 'endurance', 'luck'],
          constraint: 'distinct',
        }),
      ],
      2,
      'Escolha 2 cartas quaisquer (exceto Força, Resistência e Sorte) de atributos diferentes.',
    ],
    [
      'vários custos e partes',
      [
        cost([
          { attribute: 'strength', count: 1 },
          { attribute: 'dexterity', count: 2 },
        ]),
        cost([{ attribute: 'any', count: 3 }]),
        cost([{ attribute: 'luck', count: 4 }], { random: true }),
      ],
      6,
      'Escolha 1 carta de Força, 2 cartas de Destreza e 3 cartas quaisquer.',
    ],
  ] as const)('REQ-101: %s', (_case, costs, count, text) => {
    expect(handPayment(effect(costs))).toEqual({ count, text })
  })

  it('REQ-101: custos aleatórios ou sem descarte não pedem escolha', () => {
    expect(
      handPayment(
        effect([
          { kind: 'spendVigor', amount: 2 },
          cost([{ attribute: 'any', count: 1 }], { random: true }),
        ])
      )
    ).toBeNull()
  })
})

describe('Efeitos disponíveis', () => {
  const strength = makeAttributeCard()
  const vigor = effect([{ kind: 'spendVigor', amount: 5 }])
  const discard = effect([cost([{ attribute: 'strength', count: 1 }])])
  const potion = makeItemCard({
    id: 'potion',
    effects: [effect([{ kind: 'consumeSelf' }])],
  })
  const helmet = makeEquipmentCard({
    id: 'helmet',
    slot: 'head',
    effects: [vigor],
  })
  const amulet = makeEquipmentCard({
    id: 'amulet',
    slot: 'accessory',
    effects: [vigor, discard, effect([])],
  })
  const cards = [strength, helmet, amulet, potion]

  it('REQ-101: inventário antes dos slots, sem repetir pilha e com instrução mesmo antes da escolha', () => {
    const player = makePlayerState({
      inventory: [{ cardId: potion.id, quantity: 2 }],
      equipment: {
        ...makePlayerState().equipment,
        head: helmet.id,
        accessory: amulet.id,
      },
      hand: [strength.id],
    })

    expect(activatableEffects(player, cards)).toEqual([
      {
        cardId: potion.id,
        effectIndex: 0,
        source: 'inventory',
        handPayment: null,
      },
      {
        cardId: helmet.id,
        effectIndex: 0,
        source: 'equipment',
        handPayment: null,
      },
      {
        cardId: amulet.id,
        effectIndex: 0,
        source: 'equipment',
        handPayment: null,
      },
      {
        cardId: amulet.id,
        effectIndex: 1,
        source: 'equipment',
        handPayment: {
          count: 1,
          text: 'Escolha 1 carta de Força.',
          choices: [
            {
              costIndex: 0,
              count: 1,
              text: 'Escolha 1 carta de Força.',
              eligibleCardIds: [strength.id],
            },
          ],
        },
      },
    ])
  })

  it('REQ-101: oculta efeito passivo, equipamento fora de uso e custos impagáveis', () => {
    const player = makePlayerState({
      inventory: [{ cardId: helmet.id, quantity: 1 }],
      equipment: { ...makePlayerState().equipment, accessory: amulet.id },
      hand: [],
      vigor: 4,
    })

    expect(activatableEffects(player, cards)).toEqual([])
  })

  it('REQ-195 (FE): projeta escolhas por índice e exige cópias distintas', () => {
    const mixed = makeAttributeCard({
      id: 'mixed',
      attributes: ['strength', 'dexterity'],
    })
    const source = makeItemCard({
      id: 'source',
      effects: [
        effect([
          cost([{ attribute: 'strength', count: 1 }]),
          { kind: 'payGold', amount: 1 },
          cost([{ attribute: 'dexterity', count: 1 }]),
        ]),
      ],
    })
    const player = makePlayerState({
      gold: 1,
      inventory: [{ cardId: source.id, quantity: 1 }],
      hand: [mixed.id, mixed.id],
    })
    expect(
      activatableEffects(player, [source, mixed])[0]?.handPayment
    ).toMatchObject({
      choices: [
        {
          costIndex: 0,
          count: 1,
          text: 'Escolha 1 carta de Força.',
          eligibleCardIds: [mixed.id],
        },
        {
          costIndex: 2,
          count: 1,
          text: 'Escolha 1 carta de Destreza.',
          eligibleCardIds: [mixed.id],
        },
      ],
    })
    expect(
      activatableEffects({ ...player, hand: [mixed.id] }, [source, mixed])
    ).toEqual([])
  })

  it('REQ-195 (FE): opções de Preparar excluem cartas mistas bloqueadas pela zona', () => {
    const mixed = makeAttributeCard({
      id: 'mixed',
      attributes: ['strength', 'sanity'],
    })
    const zone = makeZoneCard({
      effects: [
        {
          text: 'Sanidade não pode ser paga aqui.',
          trigger: null,
          cost: [],
          activation: [
            { kind: 'restrictPayment', costKinds: [], attributes: ['sanity'] },
          ],
          duration: { kind: 'whileInThisZone' },
          polarity: 'negative',
        },
      ],
    })
    const player = makePlayerState({
      zoneId: zone.id,
      equipment: { ...makePlayerState().equipment, accessory: amulet.id },
      hand: [mixed.id, strength.id],
    })
    expect(
      activatableEffects(player, [...cards, mixed, zone]).find(
        ({ effectIndex }) => effectIndex === 1
      )?.handPayment?.choices[0].eligibleCardIds
    ).toEqual([strength.id])
  })
})

describe('Efeitos ativáveis da mão (REQ-276)', () => {
  const strength = makeAttributeCard()
  const vigor = effect([{ kind: 'spendVigor', amount: 5 }])
  const hand = makeAttributeCard({
    id: 'hand-vigor',
    attributeKind: 'enhanced',
    effects: [vigor],
  })
  const costly = makeAttributeCard({
    id: 'hand-costly',
    attributeKind: 'enhanced',
    effects: [effect([cost([{ attribute: 'any', count: 1 }])])],
  })
  const triggered = makeAttributeCard({
    id: 'hand-triggered',
    attributeKind: 'enhanced',
    effects: [{ ...vigor, trigger: { kind: 'onEnterThisZone' } }],
  })
  const passive = makeAttributeCard({
    id: 'hand-passive',
    attributeKind: 'enhanced',
    effects: [effect([])],
  })
  const synergy = makeAttributeCard({
    id: 'hand-synergy',
    attributeKind: 'synergy',
    effects: [vigor],
  })
  const potion = makeItemCard({
    id: 'potion',
    effects: [effect([{ kind: 'consumeSelf' }])],
  })
  const cards = [strength, hand, costly, triggered, passive, synergy, potion]
  const withHand = (ids: string[], extra = {}) =>
    makePlayerState({ hand: ids, ...extra })

  it("REQ-276: lista a carta Aprimorada da mão com source 'hand' e uma entrada por par", () => {
    expect(
      activatableEffects(withHand([hand.id, strength.id, hand.id]), cards)
    ).toEqual([
      { cardId: hand.id, effectIndex: 0, source: 'hand', handPayment: null },
    ])
  })

  it('REQ-276: a mão vem depois do inventário e na ordem de `hand`', () => {
    const other = makeAttributeCard({
      id: 'hand-other',
      attributeKind: 'enhanced',
      effects: [vigor],
    })
    const player = withHand([other.id, hand.id], {
      inventory: [{ cardId: potion.id, quantity: 1 }],
    })

    expect(
      activatableEffects(player, [...cards, other]).map(
        ({ cardId, source }) => `${source}:${cardId}`
      )
    ).toEqual([`inventory:${potion.id}`, 'hand:hand-other', 'hand:hand-vigor'])
  })

  it('REQ-276: nunca lista Básica, Sinérgica, efeito com gatilho ou passivo', () => {
    expect(
      activatableEffects(
        withHand([strength.id, synergy.id, triggered.id, passive.id]),
        cards
      )
    ).toEqual([])
  })

  it('REQ-276: custo de mão não conta a própria cópia ativada (1 cópia some, 2 aparecem)', () => {
    expect(activatableEffects(withHand([costly.id]), cards)).toEqual([])

    const [entry] = activatableEffects(withHand([costly.id, costly.id]), cards)
    expect(entry).toMatchObject({
      cardId: costly.id,
      source: 'hand',
      handPayment: { count: 1 },
    })
    expect(entry.handPayment?.choices[0].eligibleCardIds).toEqual([costly.id])
  })

  it('REQ-276: sem Vigor suficiente a carta da mão não aparece', () => {
    expect(
      activatableEffects(withHand([hand.id], { vigor: 4 }), cards)
    ).toEqual([])
  })
})
