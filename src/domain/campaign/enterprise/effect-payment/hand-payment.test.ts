import { expect, it } from 'vitest'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import { matchingHands } from './hand-payment'

it('REQ-397: Sanidade cobre Força somente com a trava ativa e respeita exclusões', () => {
  const catalog = new Map([
    [
      's',
      {
        type: 'attribute',
        id: 's',
        collectionId: 'base',
        name: 'Sanidade',
        flavorText: null,
        rarity: 'common',
        attributeKind: 'basic',
        effects: [],
        priceMultiplier: 1,
        attributes: ['sanity'],
      } satisfies TCard,
    ],
  ])
  function matches(deckLockMet: boolean, excludeAttributes: 'sanity'[] = []) {
    return [
      ...matchingHands(
        {
          requirements: [{ attribute: 'strength', count: 1 }],
          constraint: 'none',
          random: false,
          excludeAttributes,
        },
        ['s'],
        catalog,
        undefined,
        [
          {
            playerClass: 'warlock',
            specializationId: 'abyssalist',
            deckLockMet,
            effects: [
              {
                text: 'Sanidade',
                trigger: null,
                cost: [],
                activation: [{ kind: 'sanityWildcard' }],
                duration: { kind: 'whileSourceActive' },
                mark: 'buff',
              },
            ],
          },
        ]
      ),
    ]
  }
  expect(matches(true)).toEqual([['s']])
  expect(matches(false)).toEqual([])
  expect(matches(true, ['sanity'])).toEqual([])
})
