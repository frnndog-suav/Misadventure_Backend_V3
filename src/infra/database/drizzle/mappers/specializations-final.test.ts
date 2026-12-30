import { it, expect } from 'vitest'
import {
  spec,
  setup,
  passive,
  flat,
  caster,
} from '../../../../../test/factories/make-specialization-game'
import { artistBonus } from '@/domain/campaign/enterprise/specializations'
it('REQ-404: Artista respeita as faixas e preserva o resultado', async () => {
  for (const [lo, hi, bonus] of [
    [1, 5, flat('defense', 4)],
    [6, 10, flat('evasion', 16)],
    [11, 15, flat('celerity', 8)],
    [16, 19, flat('attack', 5)],
  ] as const)
    for (const n of [lo, hi]) expect(artistBonus(n)).toEqual([bonus])
  expect(artistBonus(20)).toEqual([flat('attack', 5), flat('defense', 4)])
  const game = setup({
    specializations: [
      spec('artist', 'Artista', [passive([{ kind: 'rollCombatBonus' }])]),
    ],
  })
  await game.start()
  const status = game.player().statuses[0]
  expect(status.text).toContain('D20')
  game.reopen()
  expect(game.player().statuses[0]).toMatchObject({
    text: status.text,
    activation: status.activation,
  })
})
it('REQ-405: Pacto dá seis até o fim e não nocauteia', async () => {
  for (const health of [26, 3]) {
    const game = setup({
      player: { ...caster(), health },
      enemy: { health: 1 },
      specializations: [
        spec('pact-bearer', 'Pactário', [
          passive([{ kind: 'combatPact' }], {
            duration: { kind: 'untilNextCombatEnd' },
            limit: { uses: 1, per: 'combat' },
          }),
        ]),
      ],
    })
    await game.start()
    await game.accept({
      type: 'activateCombatEffect',
      ...game.turn(),
      effectId: game.effectId(),
    })
    expect(game.breakdown().attack).toContainEqual(
      expect.objectContaining({ operation: 'add', amount: 6 })
    )
    await game.attack()
    expect(game.player().health).toBe(Math.max(1, health - 5))
  }
})
import {
  makeAttributeCard,
  makeRandomEventCard,
} from '../../../../../test/factories/make-card'
import { noOutcome } from '../../../../../test/factories/make-specialization-game'
import { handCopiesOf } from '@/domain/campaign/enterprise/random-event'
it('REQ-406: duas cartas de Carisma por evento mesmo entre requisitos', async () => {
  const card = makeAttributeCard({
    id: 'fixture.charisma',
    attributes: ['charisma'],
  })
  const game = setup({
    specializations: [
      spec('diplomat', 'Diplomata', [passive([{ kind: 'charismaWildcard' }])]),
    ],
    cards: [card],
    player: { hand: Array(3).fill(card.id) },
    event: makeRandomEventCard({
      requirements: ['a', 'b', 'c'].map((id) => ({
        id,
        text: id,
        kind: 'attributes' as const,
        specific: { strength: 1 },
        any: 0,
      })),
      goodOutcome: noOutcome,
      badOutcome: noOutcome,
      escapeThreshold: null,
    }),
  })
  await game.start()
  const pay = (requirementId: string) =>
    game.accept({
      type: 'payEventRequirement',
      encounterId: game.party().randomEventEncounter!.id,
      requirementId,
      payment: { handCards: [handCopiesOf(game.player())[0].copyId] },
    })
  await pay('b')
  await pay('a')
  await expect(pay('c')).rejects.toThrow()
})
import { makeItemCard } from '../../../../../test/factories/make-card'
it('REQ-407: troca duas cópias por um material da mesma raridade uma vez', async () => {
  const cards = ['a', 'b', 'c'].map((s, i) =>
    makeItemCard({
      id: 'fixture.' + s,
      itemCategory: 'material',
      rarity: i === 2 ? 'rare' : 'common',
    })
  )
  const game = setup({
    cards,
    specializations: [
      spec('transmuter', 'Transmutador', [
        passive([{ kind: 'transmuteMaterials' }], {
          limit: { per: 'turn', uses: 1 },
        }),
      ]),
    ],
    player: { inventory: [{ cardId: cards[0].id, quantity: 4 }] },
  })
  const action = { type: 'transmute', cardIds: [cards[0].id, cards[0].id] }
  await game.accept(action)
  game.reopen()
  const choice = game.party().effectChoice!
  expect(choice.options.map((o) => o.optionId)).not.toContain(cards[2].id)
  await game.accept({
    type: 'resolveEffectChoice',
    choiceId: choice.choiceId,
    decision: 'choose',
    optionIds: [cards[1].id],
  })
  expect(game.player().inventory).toEqual([
    { cardId: cards[0].id, quantity: 2 },
    { cardId: cards[1].id, quantity: 1 },
  ])
  await expect(game.accept(action)).rejects.toThrow()
})
