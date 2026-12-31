import { expect, it } from 'vitest'
import {
  setup,
  passive,
  spec,
} from '../../../../../test/factories/make-specialization-game'

it('REQ-398: Espião pode mandar o evento para o fundo após reabrir', async () => {
  const spy = spec('spy', 'Espião', [
    passive([{ kind: 'inspectEvent' }], { limit: { uses: 1, per: 'turn' } }),
  ])
  const game = setup({ specializations: [spy] })
  await game.accept({ type: 'startEvent' })
  const choice = game.party().effectChoice
  expect(choice?.options).toMatchObject([
    { type: 'eventCard', cardId: game.party().eventDecks[0].cards[0] },
  ])
  game.reopen()
  expect(game.party().effectChoice).toEqual(choice)
  await game.accept({
    type: 'resolveEffectChoice',
    choiceId: choice!.choiceId,
    decision: 'choose',
    optionIds: [choice!.options[0].optionId],
  })
  expect(game.party().effectChoice).toBeNull()
  expect(game.party().eventDecks[0].cards).toHaveLength(1)
  const locked = setup({ specializations: [spy], deckLockMet: false })
  await locked.accept({ type: 'startEvent' })
  expect(locked.party().effectChoice).toBeNull()
})

it('REQ-399: Oráculo ordena as três cópias e preserva a quarta', async () => {
  const oracle = spec('oracle', 'Oráculo', [
    passive([{ kind: 'orderDeck' }], { limit: { uses: 1, per: 'turn' } }),
  ])
  const game = setup({
    specializations: [oracle],
    player: { deck: ['a', 'b', 'a', 'c'] },
  })
  await game.accept({ type: 'inspectDeck' })
  const choice = game.party().effectChoice!
  expect(choice).toMatchObject({ ordered: true, min: 3, max: 3 })
  const ids = choice.options.map((o) => o.optionId)
  game.reopen()
  await game.accept({
    type: 'resolveEffectChoice',
    choiceId: choice.choiceId,
    decision: 'choose',
    optionIds: [ids[1], ids[2], ids[0]],
  })
  expect(game.player().deck).toEqual(['b', 'a', 'a', 'c'])
  expect(game.party().canInspectDeck()).toBe(false)
})

it('REQ-400: Trapaceiro conserva o dado escolhido ao reabrir e não repete', async () => {
  const trickster = spec('trickster', 'Trapaceiro', [
    passive([{ kind: 'chooseRoll' }], { limit: { uses: 1, per: 'turn' } }),
  ])
  const game = setup({ specializations: [trickster] })
  await game.accept({ type: 'rollTwice' })
  const choice = game.party().effectChoice!
  expect(choice.options).toHaveLength(2)
  const second = choice.options[1]
  if (second.type !== 'die') throw Error('D20')
  expect(second.roll).toBeGreaterThanOrEqual(1)
  expect(second.roll).toBeLessThanOrEqual(20)
  await game.accept({
    type: 'resolveEffectChoice',
    choiceId: choice.choiceId,
    decision: 'choose',
    optionIds: [second.optionId],
  })
  game.reopen()
  expect(game.party().turn.chosenRoll).toBe(second.roll)
  await expect(game.accept({ type: 'rollTwice' })).rejects.toThrow()
})

it('REQ-401: Inquisidor silencia o alvo por um ciclo e gasta o uso', async () => {
  const inquisitor = spec('inquisitor', 'Inquisidor', [
    passive(
      [{ kind: 'removeBuffs', target: 'enemy' }, { kind: 'silenceEnemy' }],
      {
        mark: 'debuff',
        duration: { kind: 'forCombatCycles', cycles: 1 },
        limit: { uses: 1, per: 'combat' },
      }
    ),
  ])
  const game = setup({ specializations: [inquisitor] })
  await game.start()
  const targetId = game.enemies()[0].id
  expect(game.combat().effects[0].targetIds).toContain(targetId)
  await game.accept({
    type: 'activateCombatEffect',
    ...game.turn(),
    effectId: game.effectId(),
    targetId,
  })
  game.reopen()
  expect(game.enemies()[0].statuses).toMatchObject([
    { mark: 'debuff', remaining: 1 },
  ])
  expect(game.combat().effects).toHaveLength(0)
})

it('REQ-402: ataque com dano renova o veneno, que tira 3 em cada um de três turnos', async () => {
  const poison = spec('toxicologist', 'Toxicologista', [
    passive([{ kind: 'poisonOnAttack' }]),
  ])
  const game = setup({ specializations: [poison] })
  const plain = setup({ specializations: [] })
  await game.start()
  await plain.start()
  for (const [i, expected] of [3, 6, 9, 12, 12].entries()) {
    for (const g of [game, plain]) {
      const updates = expected <= 6 ? await g.attack() : await g.endTurn()
      const target = g.enemies()[0]
      const changes = updates.filter(
        (u) => u.type === 'combatHealthChanged' && u.targetId === target.id
      )
      if (g === game && i < 4) {
        expect(changes).toEqual([
          expect.objectContaining({ amount: -3, targetHealth: target.health }),
        ])
        expect(updates[updates.indexOf(changes[0]) - 1].type).toBe(
          'combatTurnStarted'
        )
      } else expect(changes).toEqual([])
    }
    expect(plain.enemies()[0].health - game.enemies()[0].health).toBe(expected)
  }
})
