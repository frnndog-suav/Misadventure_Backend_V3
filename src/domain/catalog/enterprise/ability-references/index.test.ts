import { describe, expect, it } from 'vitest'

import {
  makeCombatEventCard,
  makeDimensionCard,
  makeEnemy,
  makeEquipmentCard,
  makeMountCard,
  makeUrbanZoneCard,
} from '../../../../../test/factories/make-card'
import { makeStoredAbility } from '../../../../../test/factories/make-library-ability'

import {
  abilityPublicationIssues,
  abilityReferenceIssues,
  resolveCardAbilities,
  stripResolvedAbilities,
  toAbilityLibrary,
  withoutResolvedAbilities,
} from '.'

const library = toAbilityLibrary([
  makeStoredAbility({ id: 'player-a', name: 'A' }, 'published'),
  makeStoredAbility({ id: 'player-b', name: 'B' }, 'draft'),
  makeStoredAbility({ id: 'enemy-a', name: 'E', holder: 'enemy' }, 'published'),
  makeStoredAbility(
    { id: 'both-a', name: 'Ambos', holder: 'both' },
    'published'
  ),
  makeStoredAbility({ id: 'only-player', holder: 'player' }, 'published'),
  makeStoredAbility(
    {
      id: 'sword-only',
      holder: 'both',
      equipmentRestriction: {
        slots: ['weapon'],
        tags: ['Espada'],
        classes: [],
        specializations: [],
        rarities: [],
      },
    },
    'published'
  ),
])

describe('resolveCardAbilities (REQ-261, D-208)', () => {
  it('REQ-261: equipamento traz as habilidades resolvidas na ordem dos ids, sem holder nem restrição', () => {
    const card = makeEquipmentCard({ abilityIds: ['player-b', 'player-a'] })

    const resolved = resolveCardAbilities(card, library)

    expect(resolved.abilities.map(({ id }) => id)).toEqual([
      'player-b',
      'player-a',
    ])
    expect(resolved.abilities[0]).not.toHaveProperty('holder')
    expect(resolved.abilities[0]).not.toHaveProperty('equipmentRestriction')
    expect(resolved.abilityIds).toEqual(['player-b', 'player-a'])
  })

  it('REQ-261: montaria, evento de combate, missão e chefe final também resolvem', () => {
    const mount = resolveCardAbilities(
      makeMountCard({ abilityIds: ['player-a'] }),
      library
    )
    const combat = resolveCardAbilities(
      makeCombatEventCard({
        enemies: [makeEnemy({ abilityIds: ['enemy-a'] })],
      }),
      library
    )
    const dimension = resolveCardAbilities(
      makeDimensionCard({
        completion: {
          zoneTitle: 'Porto',
          requirement: [],
          grandPrize: { cards: [], gold: 0 },
          finalBoss: {
            title: 'Rei',
            flavorText: null,
            enemies: [makeEnemy({ abilityIds: ['both-a'] })],
            noEscape: true,
          },
        },
      }),
      library
    )

    expect(mount.abilities.map(({ id }) => id)).toEqual(['player-a'])
    expect(combat.enemies[0].abilities.map(({ id }) => id)).toEqual(['enemy-a'])
    expect(
      dimension.completion?.finalBoss?.enemies[0].abilities.map(({ id }) => id)
    ).toEqual(['both-a'])
  })

  it('REQ-261: encantamento ability do ferreiro traz a habilidade resolvida', () => {
    const zone = makeUrbanZoneCard({
      blacksmith: {
        enchantments: [
          {
            id: 'flare',
            name: 'Clarão',
            kind: 'ability',
            abilityId: 'player-a',
            materials: [],
          },
        ],
      },
    })

    const resolved = resolveCardAbilities(zone, library)

    expect(resolved.blacksmith?.enchantments[0]).toMatchObject({
      kind: 'ability',
      abilityId: 'player-a',
      ability: { id: 'player-a', name: 'A' },
    })
  })

  it('REQ-261: id que a lista não tem não entra; repetido entra uma vez; sem abilityIds a carta fica como está', () => {
    const card = makeEquipmentCard({
      abilityIds: ['player-a', 'nao-existe', 'player-a'],
    })

    expect(
      resolveCardAbilities(card, library).abilities.map(({ id }) => id)
    ).toEqual(['player-a'])
    const legacy = makeEquipmentCard({ abilities: [] })
    const { abilityIds: _ids, ...withoutIds } = legacy
    void _ids
    expect(resolveCardAbilities(withoutIds as typeof legacy, library)).toBe(
      withoutIds
    )
  })

  it('REQ-262: a leitura vê o valor da lista de agora (idempotente, sem estado)', () => {
    const card = makeEquipmentCard({ abilityIds: ['player-a'] })
    const changed = toAbilityLibrary([
      makeStoredAbility({ id: 'player-a', power: 99 }, 'published'),
    ])

    expect(resolveCardAbilities(card, library).abilities[0]).toMatchObject({
      power: 6,
    })
    expect(resolveCardAbilities(card, changed).abilities[0]).toMatchObject({
      power: 99,
    })
  })
})

describe('abilityReferenceIssues (REQ-261)', () => {
  it('REQ-261: id inexistente → abilityNotFound em abilityIds.N', () => {
    const card = makeEquipmentCard({ abilityIds: ['player-a', 'nope'] })

    expect(abilityReferenceIssues(card, library)).toEqual([
      { path: 'abilityIds.1', reason: 'abilityNotFound' },
    ])
  })

  it('REQ-261: id repetido → duplicateValue na repetição', () => {
    const card = makeEquipmentCard({ abilityIds: ['player-a', 'player-a'] })

    expect(abilityReferenceIssues(card, library)).toEqual([
      { path: 'abilityIds.1', reason: 'duplicateValue' },
    ])
  })

  it('REQ-261: holder enemy em equipamento, montaria e encantamento é recusado', () => {
    expect(
      abilityReferenceIssues(
        makeEquipmentCard({ abilityIds: ['enemy-a'] }),
        library
      )
    ).toEqual([{ path: 'abilityIds.0', reason: 'abilityHolderMismatch' }])
    expect(
      abilityReferenceIssues(
        makeMountCard({ abilityIds: ['enemy-a'] }),
        library
      )
    ).toEqual([{ path: 'abilityIds.0', reason: 'abilityHolderMismatch' }])
    const zone = makeUrbanZoneCard({
      blacksmith: {
        enchantments: [
          {
            id: 'x',
            name: 'X',
            kind: 'ability',
            abilityId: 'enemy-a',
            materials: [],
          },
        ],
      },
    })
    expect(abilityReferenceIssues(zone, library)).toEqual([
      {
        path: 'blacksmith.enchantments.0.abilityId',
        reason: 'abilityHolderMismatch',
      },
    ])
  })

  it('REQ-261: holder player em inimigo é recusado, com o caminho do bloco', () => {
    const card = makeCombatEventCard({
      enemies: [
        makeEnemy({ abilityIds: ['enemy-a'] }),
        makeEnemy({ abilityIds: ['both-a', 'only-player'] }),
      ],
    })

    expect(abilityReferenceIssues(card, library)).toEqual([
      { path: 'enemies.1.abilityIds.1', reason: 'abilityHolderMismatch' },
    ])
  })

  it('REQ-261: equipamento fora da equipmentRestriction é recusado; montaria e inimigo não conferem', () => {
    const sword = makeEquipmentCard({
      slot: 'weapon',
      tags: ['Espada'],
      abilityIds: ['sword-only'],
    })
    const shield = makeEquipmentCard({
      slot: 'torso',
      tags: [],
      abilityIds: ['sword-only'],
    })

    expect(abilityReferenceIssues(sword, library)).toEqual([])
    expect(abilityReferenceIssues(shield, library)).toEqual([
      { path: 'abilityIds.0', reason: 'abilityRestricted' },
    ])
    expect(
      abilityReferenceIssues(
        makeMountCard({ abilityIds: ['sword-only'] }),
        library
      )
    ).toEqual([])
    expect(
      abilityReferenceIssues(
        makeCombatEventCard({
          enemies: [makeEnemy({ abilityIds: ['sword-only'] })],
        }),
        library
      )
    ).toEqual([])
  })

  it('REQ-261: caminho de missão e de chefe final', () => {
    const quest = {
      type: 'zoneQuest',
      id: 'fixture.q',
      collectionId: 'fixture',
      title: 'Q',
      summary: 'S',
      rewards: [],
      stages: [
        {
          type: 'interaction',
          location: { type: 'zoneType', zoneType: 'urban' },
          text: 'x',
        },
        {
          type: 'combatEvent',
          location: { type: 'zoneType', zoneType: 'urban' },
          text: 'y',
          combat: {
            enemies: [makeEnemy({ abilityIds: ['only-player'] })],
            goodOutcome: { text: '', steps: [] },
            badOutcome: { text: '', steps: [] },
            noEscape: false,
          },
        },
      ],
    } as never
    const dimension = makeDimensionCard({
      completion: {
        zoneTitle: 'Porto',
        requirement: [],
        grandPrize: { cards: [], gold: 0 },
        finalBoss: {
          title: 'Rei',
          flavorText: null,
          enemies: [makeEnemy({ abilityIds: ['nope'] })],
          noEscape: true,
        },
      },
    })

    expect(abilityReferenceIssues(quest, library)).toEqual([
      {
        path: 'stages.1.combat.enemies.0.abilityIds.0',
        reason: 'abilityHolderMismatch',
      },
    ])
    expect(abilityReferenceIssues(dimension, library)).toEqual([
      {
        path: 'completion.finalBoss.enemies.0.abilityIds.0',
        reason: 'abilityNotFound',
      },
    ])
  })

  it('REQ-261: carta sem abilityIds (conteúdo em memória antigo) não é conferida', () => {
    const { abilityIds: _ids, ...card } = makeEquipmentCard()
    void _ids

    expect(abilityReferenceIssues(card as never, library)).toEqual([])
  })
})

describe('abilityPublicationIssues (REQ-261)', () => {
  it('REQ-261: carta publicada com habilidade em rascunho → abilityNotPublished em abilityIds.N', () => {
    const card = makeEquipmentCard({ abilityIds: ['player-a', 'player-b'] })

    expect(abilityPublicationIssues(card, library)).toEqual([
      { path: 'abilityIds.1', reason: 'abilityNotPublished' },
    ])
  })

  it('REQ-261: o encantamento ability em rascunho também barra a publicação da zona', () => {
    const zone = makeUrbanZoneCard({
      blacksmith: {
        enchantments: [
          {
            id: 'x',
            name: 'X',
            kind: 'ability',
            abilityId: 'player-b',
            materials: [],
          },
        ],
      },
    })

    expect(abilityPublicationIssues(zone, library)).toEqual([
      {
        path: 'blacksmith.enchantments.0.abilityId',
        reason: 'abilityNotPublished',
      },
    ])
  })
})

describe('stripResolvedAbilities e withoutResolvedAbilities', () => {
  it('REQ-261: o arquivo guarda só os ids (sem abilities nem ability)', () => {
    const resolved = resolveCardAbilities(
      makeEquipmentCard({ abilityIds: ['player-a'] }),
      library
    )

    const stripped = stripResolvedAbilities(resolved)

    expect(stripped).not.toHaveProperty('abilities')
    expect(stripped.abilityIds).toEqual(['player-a'])
  })

  it('REQ-261: a importação ignora as habilidades resolvidas que o export traz ao lado dos ids', () => {
    const raw = {
      abilities: [{ id: 'a' }],
      abilityIds: ['a'],
      enemies: [{ abilities: [{ id: 'e' }], abilityIds: ['e'] }],
      blacksmith: {
        enchantments: [
          { kind: 'ability', abilityId: 'a', ability: { id: 'a' } },
        ],
      },
    }

    expect(withoutResolvedAbilities(raw)).toEqual({
      abilityIds: ['a'],
      enemies: [{ abilityIds: ['e'] }],
      blacksmith: { enchantments: [{ kind: 'ability', abilityId: 'a' }] },
    })
  })
})
