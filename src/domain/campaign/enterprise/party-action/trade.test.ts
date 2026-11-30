import { expect, it } from 'vitest'
import { parsePartyAction } from '.'

it('REQ-192: valida a oferta bilateral e rejeita origens duplicadas e estado de equipamento enviado pelo cliente', () => {
  const item = { space: 'inventory', slotIndex: 0, cardId: 'sword', copies: 1 }
  const action = {
    type: 'negotiate',
    inviteeMemberId: 'helper',
    expectedRevision: 4,
    offered: { gold: 0, items: [item] },
    requested: { gold: 2, items: [] },
  }
  expect(parsePartyAction(action).value).toEqual(action)
  for (const items of [[item, item], [{ ...item, equipmentState: {} }]]) {
    expect(
      parsePartyAction({
        ...action,
        offered: { gold: 0, items },
      }).isLeft()
    ).toBe(true)
  }
  expect(
    parsePartyAction({
      ...action,
      requested: { gold: Number.MAX_SAFE_INTEGER + 1, items: [] },
    }).isLeft()
  ).toBe(true)
})
