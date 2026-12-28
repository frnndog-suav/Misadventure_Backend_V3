import { expect, it } from 'vitest'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'
import { makeDimensionCard } from '../../../../../test/factories/make-card'
import { PartyPresenter } from '.'

const cardId = 'fixture.shard'
function project(
  counts: number[],
  enabled = true,
  frozen = false,
  hint?: string
) {
  const members = counts.map((quantity, i) =>
    PartyMember.create(
      {
        characterName: 'Lia' + i,
        kind: i ? 'aiHelper' : 'human',
        player: makePlayerState({
          completionItems: quantity ? [{ cardId, quantity }] : [],
        }),
      },
      new UniqueEntityID('member-' + (i + 1))
    )
  )
  const party = makeParty({
    ...(frozen && {
      status: 'frozen' as const,
      lastDimensionCompletion: {
        completedDimensionCardId: 'fixture.test-dimension',
        completedDimensionName: 'Nome antigo',
        completedByMemberId: 'member-1',
        finalBossDefeated: false,
        members: [],
        next: { type: 'frozen' as const },
        completedAt: '2026-12-22T01:00:00.000Z',
      },
    }),
    members,
    turnOrder: members.map((m) => m.id),
  })
  const dimension = makeDimensionCard({
    id: party.dimension.dimensionCardId,
    completion: enabled
      ? {
          zoneTitle: 'Mina',
          requirement: [{ cardId, count: 3, ...(hint && { hint }) }],
          grandPrize: { cards: [], gold: 0 },
          finalBoss: {
            title: 'Guardião',
            noEscape: true,
            enemies: [],
            flavorText: null,
          },
        }
      : null,
  })
  return PartyPresenter.toHTTP(
    party.projectFrozenAsIdle(),
    new Map([[dimension.id, dimension]])
  ).objectives
}
it('REQ-293 mantém o requisito individual e esconde passos futuros', () => {
  expect(project([2, 1])).toEqual({
    completedDimensions: [],
    current: {
      dimensionCardId: 'fixture.test-dimension',
      name: 'Reino Enevoado',
      steps: [
        {
          type: 'gatherItems',
          status: 'current',
          items: [{ cardId, required: 3, hint: null }],
          members: [
            {
              memberId: 'member-1',
              items: [{ cardId, quantity: 2, missing: 1 }],
            },
            {
              memberId: 'member-2',
              items: [{ cardId, quantity: 1, missing: 2 }],
            },
          ],
        },
      ],
    },
  })
})
it('REQ-312 envia a dica do item no passo de juntar', () => {
  expect(
    project([0], true, false, 'Nas raízes.').current?.steps[0]
  ).toMatchObject({
    items: [{ cardId, required: 3, hint: 'Nas raízes.' }],
    members: [{ items: [{ cardId, quantity: 0, missing: 3 }] }],
  })
})
it('REQ-293 revela o chefe mesmo fora da zona, sem falta negativa', () => {
  expect(project([0, 4]).current?.steps).toMatchObject([
    {
      status: 'completed',
      members: [
        { items: [{ missing: 3 }] },
        { items: [{ quantity: 4, missing: 0 }] },
      ],
    },
    {
      type: 'completeDimension',
      status: 'current',
      zoneTitle: 'Mina',
      finalBoss: { title: 'Guardião', noEscape: true },
    },
  ])
  expect(project([0], false).current?.steps).toEqual([])
})
it('REQ-294 mantém current nulo até preparar a sucessora, inclusive na projeção idle', () => {
  expect(project([0], true, true)).toEqual({
    completedDimensions: [
      {
        dimensionCardId: 'fixture.test-dimension',
        name: 'Nome antigo',
        completedAt: '2026-12-22T01:00:00.000Z',
      },
    ],
    current: null,
  })
})
