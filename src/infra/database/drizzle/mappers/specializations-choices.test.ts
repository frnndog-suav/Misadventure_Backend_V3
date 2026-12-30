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
