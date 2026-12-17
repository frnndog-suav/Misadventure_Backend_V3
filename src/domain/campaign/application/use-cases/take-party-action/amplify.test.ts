import { describe, expect, it, vi } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type {
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TCost } from '@/domain/catalog/enterprise/value-objects/effect'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import {
  PartyMember,
  type TPlayerState,
} from '../../../enterprise/entities/party-member'
import {
  makeAttributeCard,
  makeCombatEventCard,
  makeDimensionCard,
  makeEnemy,
  makeEquipmentCard,
  makeUrbanZoneCard,
} from '../../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { InMemoryCardCatalog } from '../../../../../../test/fakes/in-memory-card-catalog'
import { sequentialIds } from '../../../../../../test/fakes/sequential-ids'
import { InMemoryPartiesRepository } from '../../../../../../test/repositories/in-memory-parties-repository'
import { TakePartyActionUseCase } from '.'

// T-200: Amplificar no combate (REQ-251 a REQ-254; D-200, D-201). Cenários do CONTRATO FEAT-42.

const strength = makeAttributeCard()
const dexterity = makeAttributeCard({
  id: 'fixture.dexterity-basic',
  attributes: ['dexterity'],
})
const harbor = makeUrbanZoneCard({ zoneActions: ['startEvent'] })
const emptyOutcome = { text: 'Sem efeito.', steps: [] }

const discardStrength = (random = false): TCost => ({
  kind: 'discardFromHand',
  requirements: [{ attribute: 'strength', count: 1 }],
  excludeAttributes: [],
  constraint: 'none',
  random,
})

const AMPLIFY = {
  unitCost: [discardStrength()],
  maxUnits: 3,
  powerPerUnit: 4,
  effectsPerUnit: [],
  text: 'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
}

function makeAbility(
  override: Partial<TExecutableAbility> = {}
): TExecutableAbility {
  return {
    id: 'cleave',
    name: 'Golpe Rúnico',
    text: 'Golpeia um oponente com Poder 5.',
    form: 'targeted',
    element: null,
    cost: [{ kind: 'spendVigor', amount: 2 }],
    power: 5,
    effects: [],
    cooldown: 0,
    timing: 'combat',
    classRestriction: [],
    usesPerTurn: 1,
    target: 'opponent',
    duration: null,
    channel: null,
    amplify: AMPLIFY,
    ...override,
  }
}

const healEffect = (amount: number) => ({
  text: `Recupere ${amount} de vida.`,
  trigger: null,
  cost: [],
  activation: [{ kind: 'heal' as const, amount }],
  duration: { kind: 'immediate' as const },
  mark: null,
})

// hand-1 e hand-2 são Força (S); hand-3 é Destreza (D).
const hand = [strength.id, strength.id, dexterity.id]

function setup(
  options: {
    ability?: TExecutableAbility
    enemies?: number
    player?: Partial<TPlayerState>
  } = {}
) {
  const ability = options.ability ?? makeAbility()
  const axe = makeEquipmentCard({
    id: 'fixture.rune-axe',
    abilities: [ability],
  })
  const enemy = makeEnemy({ count: options.enemies ?? 1, health: 200 })
  const combatCard = makeCombatEventCard({
    goodOutcome: emptyOutcome,
    badOutcome: emptyOutcome,
    enemies: [
      {
        ...enemy,
        modifiers: {
          ...enemy.modifiers,
          attack: 0,
          defense: 0,
          evasion: 0,
          celerity: 0,
        },
      },
    ],
  })
  const dimension = makeDimensionCard({
    id: 'fixture.test-dimension',
    eventDecks: [
      { zoneType: 'urban', cards: [{ cardId: combatCard.id, copies: 1 }] },
    ],
  })
  const memberId = new UniqueEntityID('member-1')
  const base = makePlayerState()
  const member = PartyMember.create(
    {
      characterName: 'Lia',
      kind: 'human',
      player: makePlayerState({
        deck: [strength.id],
        peak: 0,
        health: 18,
        vigor: 10,
        hand,
        equipment: { ...base.equipment, weapon: axe.id },
        modifiers: { ...base.modifiers, accuracy: 500 },
        ...options.player,
      }),
    },
    memberId
  )
  let party = makeParty({
    status: 'inSession',
    members: [member],
    hostMemberId: memberId,
    turn: { round: 1, memberId, actionPoints: 1 },
    config: GAME_CONFIG_DEFAULTS,
    rewardDecks: [{ zoneType: 'urban', cards: [] }],
  })
  const repository = new InMemoryPartiesRepository()
  vi.spyOn(repository, 'findById').mockImplementation(async () => party)
  const save = vi
    .spyOn(repository, 'save')
    .mockImplementation(async (updated) => {
      party = updated
    })
  const catalog = new InMemoryCardCatalog()
  const cards: TCard[] = [
    combatCard,
    dimension,
    harbor,
    strength,
    dexterity,
    axe,
  ]
  catalog.cards = cards
  const sut = new TakePartyActionUseCase(
    repository,
    fixedClock('2026-12-17T12:00:00Z'),
    catalog,
    sequentialIds()
  )
  const act = (body: unknown) =>
    sut.execute({ partyId: party.id.toString(), body })

  async function accept(body: unknown) {
    const result = await act(body)
    if (result.isLeft())
      throw new Error(`Ação recusada: ${JSON.stringify(result.value)}`)
    return result.value.party
  }

  async function refuse(body: unknown, expected: object) {
    const rngBefore = [...party.rngState]
    const playerBefore = party.members[0].player
    const savesBefore = save.mock.calls.length
    const result = await act(body)
    expect(result.isLeft()).toBe(true)
    expect(result.value).toMatchObject(expected)
    expect(save).toHaveBeenCalledTimes(savesBefore)
    expect(party.rngState).toEqual(rngBefore)
    expect(party.members[0].player).toEqual(playerBefore)
    expect(
      party.combatUpdates.filter(({ type }) => type === 'combatAbilityUsed')
    ).toEqual([])
  }

  async function reveal() {
    const started = await accept({ type: 'startEvent' })
    const encounter = started.randomEventEncounter
    if (!encounter) throw new Error('O encontro deveria estar aberto')
    await accept({ type: 'revealEvent', encounterId: encounter.id })
  }

  const cardMap = () => new Map(cards.map((card) => [card.id, card]))

  async function use(extra: Record<string, unknown> = {}) {
    const state = party.combat!
    return accept({
      type: 'useAbility',
      combatId: state.id,
      turnId: state.turn.id,
      abilityId: ability.id,
      equipmentSlot: 'weapon',
      ...(ability.target === 'opponent'
        ? { targetId: state.enemies[0].id }
        : {}),
      ...extra,
    })
  }

  const request = (extra: Record<string, unknown> = {}) => {
    const state = party.combat!
    return {
      type: 'useAbility',
      combatId: state.id,
      turnId: state.turn.id,
      abilityId: ability.id,
      equipmentSlot: 'weapon',
      ...(ability.target === 'opponent'
        ? { targetId: state.enemies[0].id }
        : {}),
      ...extra,
    }
  }

  return {
    accept,
    refuse,
    reveal,
    use,
    request,
    party: () => party,
    player: () => party.members[0].player,
    option: () => party.describeCombat(cardMap())?.abilities[0],
    damages: () =>
      party.combatUpdates.flatMap((update) =>
        update.type === 'combatDamageResolved' && update.source === 'ability'
          ? [update.damage]
          : []
      ),
  }
}

async function started(options: Parameters<typeof setup>[0] = {}) {
  const game = setup(options)
  await game.reveal()
  return game
}

describe('Amplificar: opção em CombatState.abilities (REQ-251)', () => {
  it('REQ-251: mão com 2 S e 1 D, Vigor 10 → maxUnits 3, payableUnits 2 e as cópias elegíveis', async () => {
    const game = await started()

    expect(game.option()).toMatchObject({
      abilityId: 'cleave',
      amplify: {
        maxUnits: 3,
        payableUnits: 2,
        text: AMPLIFY.text,
        unitPaymentCosts: [
          {
            costIndex: 0,
            type: 'handCards',
            count: 1,
            eligibleCopyIds: ['hand-1', 'hand-2'],
          },
        ],
      },
    })
  })

  it('REQ-251: habilidade sem Amplificar → amplify: null', async () => {
    const game = await started({ ability: makeAbility({ amplify: null }) })

    expect(game.option()).toMatchObject({ abilityId: 'cleave', amplify: null })
  })

  it('REQ-251: habilidade sem o campo amplify (conteúdo antigo) → amplify: null', async () => {
    const legacy = makeAbility()
    delete (legacy as { amplify?: unknown }).amplify
    const game = await started({ ability: legacy })

    expect(game.option()).toMatchObject({ amplify: null })
  })

  it('REQ-251: payableUnits desconta as cartas que o custo normal já usa (sem repetir cópia)', async () => {
    const game = await started({
      ability: makeAbility({
        cost: [{ kind: 'spendVigor', amount: 2 }, discardStrength()],
      }),
    })

    expect(game.option()?.amplify).toMatchObject({ payableUnits: 1 })
  })

  it('REQ-251: sem carta de Força na mão → payableUnits 0 e a habilidade segue na lista', async () => {
    const game = await started({
      player: { hand: [dexterity.id, dexterity.id] },
    })

    expect(game.option()).toMatchObject({
      abilityId: 'cleave',
      amplify: { maxUnits: 3, payableUnits: 0 },
    })
  })

  it('REQ-251: payableUnits nunca passa de maxUnits', async () => {
    const game = await started({
      ability: makeAbility({ amplify: { ...AMPLIFY, maxUnits: 1 } }),
    })

    expect(game.option()?.amplify).toMatchObject({
      maxUnits: 1,
      payableUnits: 1,
    })
  })

  it('REQ-251: donateLife por unidade → payableUnits limitado pela vida (cada unidade dá 4)', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: {
          ...AMPLIFY,
          unitCost: [{ kind: 'donateLife', amount: 4 }],
        },
      }),
      player: { health: 9 },
    })

    expect(game.option()?.amplify).toMatchObject({ payableUnits: 2 })
  })

  it('REQ-251: sem Vigor para o custo normal a habilidade sai da lista (como na FEAT-13)', async () => {
    const game = await started({ player: { vigor: 1 } })

    expect(game.option()).toBeUndefined()
  })
})

describe('Amplificar: uso com unidades (REQ-253, REQ-254)', () => {
  it('REQ-253: units 2 com as 2 S → Vigor 10 → 8, as 2 S no descarte e amplifiedUnits 2', async () => {
    const game = await started()

    await game.use({
      amplify: { units: 2, payment: { handCards: ['hand-1', 'hand-2'] } },
    })

    expect(game.player().vigor).toBe(8)
    expect(game.player().hand).toEqual([dexterity.id])
    expect(game.player().discard).toEqual([strength.id, strength.id])
    expect(game.party().combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatAbilityUsed',
        abilityId: 'cleave',
        amplifiedUnits: 2,
      })
    )
  })

  it('REQ-254: units 2 → o dano usa Poder 13 (5 + 2×4), igual a uma habilidade de Poder 13 sem Amplificar', async () => {
    const amplified = await started()
    await amplified.use({
      amplify: { units: 2, payment: { handCards: ['hand-1', 'hand-2'] } },
    })
    const control = await started({
      ability: makeAbility({ power: 13, amplify: null }),
    })
    await control.use()

    expect(amplified.damages()).toHaveLength(1)
    expect(amplified.damages()[0]).toBeGreaterThan(0)
    expect(amplified.damages()).toEqual(control.damages())
  })

  it('REQ-254: sem amplify → 200, amplifiedUnits 0, mão intacta e dano com Poder 5', async () => {
    const game = await started()
    const control = await started({
      ability: makeAbility({ amplify: null }),
    })

    await game.use()
    await control.use()

    expect(game.player().hand).toEqual(hand)
    expect(game.player().vigor).toBe(8)
    expect(game.party().combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatAbilityUsed',
        amplifiedUnits: 0,
      })
    )
    expect(game.damages()).toEqual(control.damages())
  })

  it('REQ-252: units 0 (com amplify.payment vazio) → igual a sem amplify', async () => {
    const game = await started()

    await game.use({ amplify: { units: 0, payment: {} } })

    expect(game.player().hand).toEqual(hand)
    expect(game.player().discard).toEqual([])
    expect(game.party().combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatAbilityUsed',
        amplifiedUnits: 0,
      })
    )
  })

  it('REQ-254: Área divide o Poder amplificado entre os alvos como sempre', async () => {
    const area = {
      form: 'area' as const,
      target: 'allOpponents' as const,
      power: 6,
    }
    const amplified = await started({
      ability: makeAbility(area),
      enemies: 2,
    })
    await amplified.use({
      amplify: { units: 2, payment: { handCards: ['hand-1', 'hand-2'] } },
    })
    const control = await started({
      ability: makeAbility({ ...area, power: 14, amplify: null }),
      enemies: 2,
    })
    await control.use()

    expect(amplified.damages()).toHaveLength(2)
    expect(amplified.damages()).toEqual(control.damages())
  })

  it('REQ-254: efeitos por unidade são aplicados N vezes depois dos efeitos da habilidade', async () => {
    const game = await started({
      ability: makeAbility({
        target: 'self',
        power: null,
        effects: [healEffect(1)],
        amplify: {
          ...AMPLIFY,
          powerPerUnit: 0,
          effectsPerUnit: [healEffect(2)],
        },
      }),
      player: { health: 5 },
    })

    await game.use({
      amplify: { units: 2, payment: { handCards: ['hand-1', 'hand-2'] } },
    })

    expect(game.player().health).toBe(10)
    expect(game.party().combatUpdates).toContainEqual(
      expect.objectContaining({
        type: 'combatAbilityUsed',
        amplifiedUnits: 2,
      })
    )
  })

  it('REQ-254: units 0 não aplica os efeitos por unidade', async () => {
    const game = await started({
      ability: makeAbility({
        target: 'self',
        power: null,
        effects: [healEffect(1)],
        amplify: {
          ...AMPLIFY,
          powerPerUnit: 0,
          effectsPerUnit: [healEffect(2)],
        },
      }),
      player: { health: 5 },
    })

    await game.use()

    expect(game.player().health).toBe(6)
  })

  it('REQ-253: donateLife por unidade → a vida cai amount × units', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: {
          ...AMPLIFY,
          unitCost: [{ kind: 'donateLife', amount: 3 }],
        },
      }),
    })

    await game.use({ amplify: { units: 2 } })

    expect(game.player().health).toBe(12)
    expect(game.player().hand).toEqual(hand)
    expect(game.damages()).toHaveLength(1)
  })

  it('REQ-253: payGold por unidade → o ouro cai amount × units', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: { ...AMPLIFY, unitCost: [{ kind: 'payGold', amount: 2 }] },
      }),
      player: { gold: 10 },
    })

    await game.use({ amplify: { units: 3 } })

    expect(game.player().gold).toBe(4)
  })

  it('REQ-253 (README 13): donateLife por unidade pode nocautear como o custo normal', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: {
          ...AMPLIFY,
          unitCost: [{ kind: 'donateLife', amount: 3 }],
        },
      }),
      player: { health: 6 },
    })

    await game.use({ amplify: { units: 2 } })

    expect(game.party().lastCombatResult).toMatchObject({
      resolution: 'defeat',
      cause: 'playerDown',
    })
  })

  it('REQ-253 (D-200 a): discardFromHand aleatório por unidade descarta N cartas e usa o RNG em sequência', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: { ...AMPLIFY, unitCost: [discardStrength(true)] },
      }),
    })
    const rngBefore = [...game.party().rngState]

    await game.use({ amplify: { units: 2 } })

    expect(game.player().hand).toEqual([dexterity.id])
    expect(game.player().discard).toEqual([strength.id, strength.id])
    expect(game.party().rngState).not.toEqual(rngBefore)
  })
})

describe('Amplificar: recusas, sem cobrar nada (REQ-253)', () => {
  it('REQ-253: units 4 → 409 amplifyUnitsExceeded', async () => {
    const game = await started()

    await game.refuse(game.request({ amplify: { units: 4 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'amplifyUnitsExceeded' },
    })
  })

  it('REQ-253: units 3 com 2 S na mão → 409 notEnoughAmplifyCost', async () => {
    const game = await started()

    await game.refuse(game.request({ amplify: { units: 3 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notEnoughAmplifyCost' },
    })
  })

  it('REQ-253: units 1 com a cópia de D → 409 paymentInvalid', async () => {
    const game = await started()

    await game.refuse(
      game.request({
        amplify: { units: 1, payment: { handCards: ['hand-3'] } },
      }),
      {
        code: 'ACTION_NOT_ALLOWED',
        details: { reason: 'paymentInvalid' },
      }
    )
  })

  it('REQ-253: units 1 com 2 cópias (sobra) → 409 paymentInvalid', async () => {
    const game = await started()

    await game.refuse(
      game.request({
        amplify: { units: 1, payment: { handCards: ['hand-1', 'hand-2'] } },
      }),
      { code: 'ACTION_NOT_ALLOWED', details: { reason: 'paymentInvalid' } }
    )
  })

  it('REQ-253: units 1 sem escolher a carta (falta) → 409 paymentInvalid', async () => {
    const game = await started()

    await game.refuse(game.request({ amplify: { units: 1 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'paymentInvalid' },
    })
  })

  it('REQ-253: units enorme é recusado sem amplificar nada (amplifyUnitsExceeded)', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: { ...AMPLIFY, effectsPerUnit: [healEffect(1)] },
      }),
    })

    await game.refuse(game.request({ amplify: { units: 1_000_000_000 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'amplifyUnitsExceeded' },
    })
  })

  it('REQ-253: units 1 numa habilidade sem amplify → 409 notAmplifiable', async () => {
    const game = await started({ ability: makeAbility({ amplify: null }) })

    await game.refuse(game.request({ amplify: { units: 1 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notAmplifiable' },
    })
  })

  it('REQ-253: units 0 numa habilidade sem amplify → aceito (nada a amplificar)', async () => {
    const game = await started({ ability: makeAbility({ amplify: null }) })

    await game.use({ amplify: { units: 0 } })

    expect(game.player().vigor).toBe(8)
  })

  it('REQ-253: repetir no amplify.payment uma cópia do custo normal → 409 paymentInvalid', async () => {
    const game = await started({
      ability: makeAbility({
        cost: [{ kind: 'spendVigor', amount: 2 }, discardStrength()],
      }),
    })

    await game.refuse(
      game.request({
        payment: { handCards: ['hand-1'] },
        amplify: { units: 1, payment: { handCards: ['hand-1'] } },
      }),
      { code: 'ACTION_NOT_ALLOWED', details: { reason: 'paymentInvalid' } }
    )
  })

  it('REQ-253: custo normal e unidade usam cópias diferentes → aceito', async () => {
    const game = await started({
      ability: makeAbility({
        cost: [{ kind: 'spendVigor', amount: 2 }, discardStrength()],
      }),
    })

    await game.use({
      payment: { handCards: ['hand-1'] },
      amplify: { units: 1, payment: { handCards: ['hand-2'] } },
    })

    expect(game.player().hand).toEqual([dexterity.id])
    expect(game.player().vigor).toBe(8)
  })

  it('REQ-253: a recusa do custo normal vem antes das do Amplificar (sem Vigor → notEnoughVigor)', async () => {
    const game = await started({
      ability: makeAbility({ cost: [{ kind: 'spendVigor', amount: 3 }] }),
      player: { vigor: 2 },
    })

    await game.refuse(game.request({ amplify: { units: 4 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notEnoughVigor' },
    })
  })

  it('REQ-253: notAmplifiable vem antes de amplifyUnitsExceeded', async () => {
    const game = await started({ ability: makeAbility({ amplify: null }) })

    await game.refuse(game.request({ amplify: { units: 9 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notAmplifiable' },
    })
  })

  it('REQ-253: amplifyUnitsExceeded vem antes de notEnoughAmplifyCost', async () => {
    const game = await started({
      player: { hand: [dexterity.id] },
    })

    await game.refuse(game.request({ amplify: { units: 4 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'amplifyUnitsExceeded' },
    })
  })

  it('REQ-253: notEnoughAmplifyCost vem antes de paymentInvalid', async () => {
    const game = await started()

    await game.refuse(
      game.request({
        amplify: { units: 3, payment: { handCards: ['hand-3'] } },
      }),
      {
        code: 'ACTION_NOT_ALLOWED',
        details: { reason: 'notEnoughAmplifyCost' },
      }
    )
  })

  it('REQ-253: donateLife por unidade sem vida suficiente → notEnoughAmplifyCost, nada cobrado', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: {
          ...AMPLIFY,
          unitCost: [{ kind: 'donateLife', amount: 5 }],
        },
      }),
      player: { health: 8 },
    })

    await game.refuse(game.request({ amplify: { units: 2 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notEnoughAmplifyCost' },
    })
  })
})

describe('Amplificar: proibições de pagamento (D-200 c)', () => {
  const lock = (costKinds: string[], attributes: string[] = []) => ({
    statusId: 'payment-lock',
    sourceCardId: 'fixture.source',
    effectIndex: 0,
    text: 'Pagamento bloqueado.',
    mark: 'debuff' as const,
    duration: { kind: 'infinite' as const },
    activation: [{ kind: 'restrictPayment' as const, costKinds, attributes }],
    remaining: null,
  })

  it('D-200 c: tipo de custo proibido (donateLife) → o Amplificar não é pagável', async () => {
    const game = await started({
      ability: makeAbility({
        amplify: {
          ...AMPLIFY,
          unitCost: [{ kind: 'donateLife', amount: 1 }],
        },
      }),
      player: { statuses: [lock(['donateLife'])] as never },
    })

    expect(game.option()?.amplify).toMatchObject({ payableUnits: 0 })
    await game.refuse(game.request({ amplify: { units: 1 } }), {
      code: 'ACTION_NOT_ALLOWED',
    })
  })

  it('D-200 c: atributo proibido (Força) → cartas de Força não são elegíveis nem pagam o Amplificar', async () => {
    const game = await started({
      player: { statuses: [lock([], ['strength'])] as never },
    })

    expect(game.option()?.amplify).toMatchObject({
      payableUnits: 0,
      unitPaymentCosts: [{ eligibleCopyIds: [] }],
    })
    await game.refuse(
      game.request({
        amplify: { units: 1, payment: { handCards: ['hand-1'] } },
      }),
      { code: 'ACTION_NOT_ALLOWED' }
    )
  })
})
