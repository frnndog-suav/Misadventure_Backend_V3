import { describe, expect, it } from 'vitest'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  makeAttributeCard,
  makeClassDefinition,
  makeFixtureContent,
} from '../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../test/fakes/fixed-clock'
import type { Party, TPartyProps } from '../entities/party'
import { PartyMember, type TPlayerState } from '../entities/party-member'
import { handCopiesOf } from '../random-event'

const S = 'fixture.strength-basic'
const E = 'fixture.endurance-basic'
const EXCLUSIVE = 'fixture.strength-exclusive'
const SYNERGY = 'fixture.might-synergy'
const ENHANCED = 'fixture.strength-enhanced'

const { cards: fixtureCards, classes } = makeFixtureContent()
const CARDS = new Map<string, TCard>(
  [
    ...fixtureCards,
    makeAttributeCard({ id: EXCLUSIVE }),
    makeAttributeCard({
      id: SYNERGY,
      attributeKind: 'synergy',
      attributes: ['strength', 'endurance'],
    }),
    makeAttributeCard({ id: ENHANCED, attributeKind: 'enhanced' }),
  ].map((card) => [card.id, card])
)
const now = fixedClock().now()

const memberOf = (
  player: Partial<TPlayerState>,
  id = 'member-1',
  kind: 'human' | 'aiHelper' = 'human'
) =>
  PartyMember.create(
    { characterName: 'Lia', kind, player: makePlayerState(player) },
    new UniqueEntityID(id)
  )

function partyOf(
  player: Partial<TPlayerState> = {},
  props: Partial<TPartyProps> = {}
): Party {
  return makeParty({
    status: 'inSession',
    members: [memberOf(player)],
    ...props,
  })
}

const playerOf = (party: Party) => party.members[0].player
const techniqueOf = (party: Party, index = 0) =>
  party.classTechniques(party.members[index], CARDS, classes)[0]
const use = (
  party: Party,
  discardCopyIds = ['hand-1', 'hand-2'],
  playerClass: 'warrior' | 'rogue' = 'warrior'
) =>
  party.useClassTechnique({ playerClass, discardCopyIds }, CARDS, classes, now)

describe('Técnica de classe', () => {
  it('REQ-321: projeta nome, texto e custo com os valores da configuração do grupo', () => {
    expect(techniqueOf(partyOf())).toEqual({
      playerClass: 'warrior',
      attribute: 'strength',
      name: 'Técnica de Força',
      text: 'Descarte 2 cartas da mão e pague 10% do Pico em Vigor: busque 1 carta básica de Força no deck e embaralhe-o.',
      discardCount: 2,
      vigorCost: 1,
      available: true,
      unavailableReason: null,
    })
    const config = {
      ...GAME_CONFIG_DEFAULTS,
      techniqueDiscardCount: 1,
      techniqueVigorPercent: 25,
    }
    expect(
      techniqueOf(partyOf({ techniqueAttribute: 'endurance' }, { config }))
    ).toMatchObject({
      attribute: 'endurance',
      text: 'Descarte 1 carta da mão e pague 25% do Pico em Vigor: busque 1 carta básica de Resistência no deck e embaralhe-o.',
      discardCount: 1,
      vigorCost: 2,
    })
  })

  it('REQ-322: usa a Técnica com os números do contrato', () => {
    const party = partyOf()
    const before = playerOf(party)
    expect(use(party).isRight()).toBe(true)
    const after = playerOf(party)
    expect(after.hand).toEqual([...before.hand.slice(2), S])
    expect(after.discard).toEqual([S, E])
    expect(after.deck).toHaveLength(before.deck.length - 1)
    expect(after.deck.filter((id) => id === S)).toHaveLength(25)
    expect(after.vigor).toBe(9)
    expect(party.turn.actionPoints).toBe(3)
    expect(techniqueOf(party)).toMatchObject({
      available: false,
      unavailableReason: 'Já usada nesta vez.',
    })
    expect(party.pullDomainEvents()).toContainEqual(
      expect.objectContaining({
        type: 'ClassTechniqueUsed',
        playerClass: 'warrior',
        discardedCardIds: [S, E],
        foundCardId: S,
        vigorSpent: 1,
      })
    )
  })

  it('REQ-322: busca a primeira básica a partir do topo, nunca sinérgica ou aprimorada', () => {
    const party = partyOf({ deck: [E, SYNERGY, ENHANCED, EXCLUSIVE, S] })
    expect(use(party).isRight()).toBe(true)
    expect(playerOf(party).hand.at(-1)).toBe(EXCLUSIVE)
    expect([...playerOf(party).deck].sort()).toEqual(
      [E, SYNERGY, ENHANCED, S].sort()
    )
  })

  it('REQ-322: embaralha com o RNG do grupo, de forma repetível', () => {
    const [first, second] = [partyOf(), partyOf()]
    const { rngState } = first
    use(first)
    use(second)
    expect(playerOf(first).deck).toEqual(playerOf(second).deck)
    expect(first.rngState).not.toEqual(rngState)
    expect(first.rngState).toEqual(second.rngState)
  })

  it('REQ-322 (D-240 f): a carta buscada e as próximas compras não repetem copyId', () => {
    const party = partyOf()
    use(party)
    party.recover('drawToHand', now)
    const ids = handCopiesOf(playerOf(party)).map(({ copyId }) => copyId)
    expect(ids).toHaveLength(7)
    expect(new Set(ids).size).toBe(7)
  })

  it('REQ-331: um uso por classe, mesmo com o mesmo atributo, e volta na vez seguinte', () => {
    const party = partyOf({
      playerClasses: [
        { playerClass: 'warrior', deckLockMet: true },
        { playerClass: 'cleric', deckLockMet: true },
      ],
    })
    const both = [
      ...classes,
      makeClassDefinition({
        playerClass: 'cleric',
        essentialAttributes: ['strength', 'wisdom'],
      }),
    ]
    const all = () => party.classTechniques(party.members[0], CARDS, both)
    const useOf = (playerClass: 'warrior' | 'cleric') =>
      party.useClassTechnique(
        {
          playerClass,
          discardCopyIds: handCopiesOf(playerOf(party))
            .slice(0, 2)
            .map(({ copyId }) => copyId),
        },
        CARDS,
        both,
        now
      )
    expect(all().map(({ attribute }) => attribute)).toEqual([
      'strength',
      'strength',
    ])
    expect(useOf('warrior').isRight()).toBe(true)
    expect(all().map(({ unavailableReason }) => unavailableReason)).toEqual([
      'Já usada nesta vez.',
      null,
    ])
    expect(useOf('warrior').value).toBe('techniqueUnavailable')
    expect(useOf('cleric').isRight()).toBe(true)
    expect(all().map(({ available }) => available)).toEqual([false, false])
    party.endTurn(now)
    expect(all().map(({ available }) => available)).toEqual([true, true])
  })

  it('REQ-321: classe do mentor usa o primeiro essencial, não a escolha da classe inicial', () => {
    const party = partyOf({
      techniqueAttribute: 'endurance',
      playerClasses: [
        { playerClass: 'warrior', deckLockMet: true },
        { playerClass: 'mage', deckLockMet: true },
      ],
    })
    const mage = makeClassDefinition({
      playerClass: 'mage',
      essentialAttributes: ['intelligence', 'endurance'],
    })
    expect(
      party
        .classTechniques(party.members[0], CARDS, [...classes, mage])
        .map(({ attribute }) => attribute)
    ).toEqual(['endurance', 'intelligence'])
  })

  it.each<[string, Partial<TPlayerState>]>([
    [
      'A classe não está ativa.',
      { playerClasses: [{ playerClass: 'warrior', deckLockMet: false }] },
    ],
    ['Sem carta básica de Força no deck.', { deck: [E, SYNERGY, ENHANCED] }],
    ['Precisa de 2 cartas na mão.', { hand: [S] }],
    ['Falta 1 de Vigor.', { vigor: 0 }],
    ['Faltam 2 de Vigor.', { peak: 30, vigor: 1 }],
    ['Você está nocauteado.', { down: true }],
  ])('REQ-321/REQ-323: "%s" e recusa sem efeito', (reason, player) => {
    const party = partyOf(player)
    const before = structuredClone(playerOf(party))
    const { rngState } = party
    expect(techniqueOf(party)).toMatchObject({
      available: false,
      unavailableReason: reason,
    })
    expect(use(party).value).toBe('techniqueUnavailable')
    expect(playerOf(party)).toEqual(before)
    expect(party.rngState).toEqual(rngState)
  })

  it('REQ-321: ajudante de IA e quem está fora da vez não usam', () => {
    const members = [memberOf({}), memberOf({}, 'member-2', 'aiHelper')]
    const ids = members.map(({ id }) => id)
    const party = partyOf(
      {},
      {
        members,
        turnOrder: ids,
        turn: { round: 1, memberId: ids[1], actionPoints: 3 },
      }
    )
    expect(techniqueOf(party).unavailableReason).toBe('Só na sua vez.')
    expect(techniqueOf(party, 1).unavailableReason).toBe(
      'Ajudantes não usam a Técnica.'
    )
    expect(use(party).value).toBe('techniqueUnavailable')
  })

  it('REQ-323: quantidade, cópia fora da mão, classe que não tem e sessão', () => {
    const party = partyOf()
    expect(use(party, ['hand-1']).value).toBe('wrongCardCount')
    expect(use(party, ['hand-1', 'hand-2', 'hand-3']).value).toBe(
      'wrongCardCount'
    )
    expect(use(party, ['hand-1', 'nope']).value).toBe('notInHand')
    expect(use(party, undefined, 'rogue').value).toBe('techniqueUnavailable')
    expect(use(partyOf({}, { status: 'idle' })).value).toBe('sessionNotActive')
    expect(playerOf(party)).toEqual(playerOf(partyOf()))
  })

  it('REQ-332: sessão encerrada e dimensão concluída', () => {
    expect(techniqueOf(partyOf({}, { status: 'idle' }))).toMatchObject({
      available: false,
      unavailableReason: 'A sessão está encerrada.',
    })
    expect(
      techniqueOf(partyOf({}, { status: 'frozen' })).unavailableReason
    ).toBe('A dimensão já foi concluída.')
  })

  it('REQ-323: só a restrição de pagamento impede → paymentRestricted', () => {
    const restricted = (costKinds: string[], attributes: string[]) =>
      partyOf({
        statuses: [
          {
            statusId: 's',
            sourceCardId: 'x',
            effectIndex: 0,
            text: '',
            mark: 'debuff',
            duration: { kind: 'forOwnTurns', turns: 1 },
            remaining: 1,
            activation: [{ kind: 'restrictPayment', costKinds, attributes }],
          },
        ] as unknown as TPlayerState['statuses'],
      })
    const vigor = restricted(['spendVigor'], [])
    expect(techniqueOf(vigor).unavailableReason).toBe(
      'Pagamento proibido por um efeito.'
    )
    expect(use(vigor).value).toEqual({
      reason: 'paymentRestricted',
      costKinds: ['spendVigor'],
      attributes: [],
    })
    // Sobram 3 Resistências: a Técnica segue disponível, mas Força não paga.
    const strength = restricted([], ['strength'])
    expect(techniqueOf(strength).available).toBe(true)
    expect(use(strength).value).toEqual({
      reason: 'paymentRestricted',
      costKinds: [],
      attributes: ['strength'],
    })
    expect(use(strength, ['hand-2', 'hand-4']).isRight()).toBe(true)
  })
})
