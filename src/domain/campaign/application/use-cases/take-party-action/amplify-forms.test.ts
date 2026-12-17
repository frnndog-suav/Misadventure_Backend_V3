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
  makeEffect,
  makeEnemy,
  makeEquipmentCard,
  makeMountCard,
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

// T-201: formas, Preparar, montaria e IA do Amplificar (REQ-251, REQ-255, REQ-256; D-202).

const strength = makeAttributeCard()
const dexterity = makeAttributeCard({
  id: 'fixture.dexterity-basic',
  attributes: ['dexterity'],
})
const harbor = makeUrbanZoneCard({ zoneActions: ['startEvent'] })
const emptyOutcome = { text: 'Sem efeito.', steps: [] }

const discardStrength: TCost = {
  kind: 'discardFromHand',
  requirements: [{ attribute: 'strength', count: 1 }],
  excludeAttributes: [],
  constraint: 'none',
  random: false,
}

const healEffect = (amount: number) =>
  makeEffect({
    cost: [],
    text: `Recupere ${amount} de vida.`,
    activation: [{ kind: 'heal', amount }],
    duration: { kind: 'immediate' },
  })

const attackBuff = makeEffect({
  cost: [],
  text: 'Ataque +2.',
  activation: [
    { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
  ],
  duration: { kind: 'infinite' },
  mark: 'buff',
})

const amplifyOf = (
  override: Partial<NonNullable<TExecutableAbility['amplify']>> = {}
) => ({
  unitCost: [discardStrength],
  maxUnits: 3,
  powerPerUnit: 4,
  effectsPerUnit: [],
  text: 'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
  ...override,
})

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
    amplify: amplifyOf(),
    ...override,
  }
}

// hand-1 e hand-2 são Força (S); hand-3 é Destreza (D).
const hand = [strength.id, strength.id, dexterity.id]
const MOUNT = { cardId: 'fixture.test-steed', inventory: [], tcgFolder: [] }

function setup(
  options: {
    ability?: TExecutableAbility
    slot?: 'weapon' | 'mount'
    player?: Partial<TPlayerState> & { mount?: unknown }
  } = {}
) {
  const ability = options.ability ?? makeAbility()
  const slot = options.slot ?? 'weapon'
  const axe = makeEquipmentCard({
    id: 'fixture.rune-axe',
    abilities: slot === 'weapon' ? [ability] : [],
  })
  const steed = makeMountCard({
    id: MOUNT.cardId,
    abilities: slot === 'mount' ? [ability] : [],
  })
  const enemy = makeEnemy({ count: 1, health: 200 })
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
        health: 10,
        vigor: 10,
        hand,
        equipment: { ...base.equipment, weapon: axe.id },
        modifiers: { ...base.modifiers, accuracy: 500 },
        ...(slot === 'mount' ? { mount: MOUNT } : {}),
        ...(options.player as Partial<TPlayerState>),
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
    steed,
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
  const where =
    slot === 'mount' ? { mountAbility: true } : { equipmentSlot: 'weapon' }

  const request = (extra: Record<string, unknown> = {}) => {
    const state = party.combat!
    return {
      type: 'useAbility',
      combatId: state.id,
      turnId: state.turn.id,
      abilityId: ability.id,
      ...where,
      ...(ability.target === 'opponent'
        ? { targetId: state.enemies[0].id }
        : {}),
      ...extra,
    }
  }

  const prepare = (extra: Record<string, unknown> = {}) => ({
    type: 'prepare',
    operation: 'useAbility',
    abilityId: ability.id,
    ...where,
    ...extra,
  })

  return {
    accept,
    refuse,
    reveal,
    request,
    prepare,
    use: (extra: Record<string, unknown> = {}) => accept(request(extra)),
    party: () => party,
    player: () => party.members[0].player,
    option: () => party.describeCombat(cardMap())?.abilities[0],
    usable: () => party.adventureAbilityOptions(cardMap()),
    modifiers: () => party.combatPlayerModifiers(cardMap()),
    statuses: () =>
      party.members[0].player.statuses.filter(
        ({ sourceCardId }) => sourceCardId === axe.id
      ),
    damages: () =>
      party.combatUpdates.flatMap((update) =>
        update.type === 'combatDamageResolved' && update.source === 'ability'
          ? [update.damage]
          : []
      ),
    used: () =>
      party.combatUpdates.filter(({ type }) => type === 'combatAbilityUsed'),
  }
}

async function started(options: Parameters<typeof setup>[0] = {}) {
  const game = setup(options)
  await game.reveal()
  return game
}

const both = { hand: ['hand-1', 'hand-2'] }
const payBoth = { handCards: both.hand }

describe('Amplificar Canalizada: só no uso que completa as cargas (REQ-255, D-202)', () => {
  const channeled = (override: Partial<TExecutableAbility> = {}) =>
    makeAbility({
      form: 'channeled',
      channel: { chargesRequired: 2, releaseForm: 'targeted' },
      usesPerTurn: 2,
      ...override,
    })

  it('REQ-255: no 1º uso (carga intermediária) amplify é null na opção', async () => {
    const game = await started({ ability: channeled() })

    expect(game.option()).toMatchObject({ abilityId: 'cleave', amplify: null })
  })

  it('REQ-255: no 1º uso, units 1 → 409 notAmplifiable e nada cobrado', async () => {
    const game = await started({ ability: channeled() })

    await game.refuse(
      game.request({
        amplify: { units: 1, payment: { handCards: ['hand-1'] } },
      }),
      {
        code: 'ACTION_NOT_ALLOWED',
        details: { reason: 'notAmplifiable' },
      }
    )
  })

  it('REQ-255: no 1º uso, units 0 → aceito como carga normal (amplifiedUnits 0)', async () => {
    const game = await started({ ability: channeled() })

    await game.use({ amplify: { units: 0 } })

    expect(game.player().vigor).toBe(8)
    expect(game.player().hand).toEqual(hand)
    expect(game.used()).toEqual([
      expect.objectContaining({ amplifiedUnits: 0 }),
    ])
  })

  it('REQ-255: no 2º uso (completa as cargas) a opção traz amplify com payableUnits', async () => {
    const game = await started({ ability: channeled() })
    await game.use()

    expect(game.option()).toMatchObject({
      abilityId: 'cleave',
      amplify: { maxUnits: 3, payableUnits: 2 },
    })
  })

  it('REQ-255: no 2º uso, units 2 → pago e o ganho entra na liberação (Poder 13)', async () => {
    const amplified = await started({ ability: channeled() })
    await amplified.use()
    await amplified.use({ amplify: { units: 2, payment: payBoth } })
    const control = await started({
      ability: channeled({ power: 13, amplify: null }),
    })
    await control.use()
    await control.use()

    expect(amplified.player().vigor).toBe(6)
    expect(amplified.player().discard).toEqual([strength.id, strength.id])
    expect(amplified.used().at(-1)).toMatchObject({ amplifiedUnits: 2 })
    expect(amplified.damages()).toHaveLength(1)
    expect(amplified.damages()).toEqual(control.damages())
  })

  it('REQ-255: no 2º uso, as recusas seguem a ordem do contrato (units 4 → amplifyUnitsExceeded)', async () => {
    const game = await started({ ability: channeled() })
    await game.use()

    await game.refuse(game.request({ amplify: { units: 4 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'amplifyUnitsExceeded' },
    })
  })
})

describe('Amplificar Contínua: pago na ativação, efeitos por unidade com a duração da habilidade (REQ-255, D-202)', () => {
  const duration = { kind: 'forCombatCycles', cycles: 2 } as const
  const continuous = () =>
    makeAbility({
      form: 'continuous',
      target: 'self',
      power: null,
      duration,
      amplify: amplifyOf({
        powerPerUnit: 0,
        effectsPerUnit: [attackBuff],
      }),
    })

  it('REQ-255: units 2 → paga na ativação e cada unidade cria um status com a duração da habilidade', async () => {
    const game = await started({ ability: continuous() })
    const base = game.modifiers()!.attack

    await game.use({ amplify: { units: 2, payment: payBoth } })

    expect(game.player().vigor).toBe(8)
    expect(game.player().discard).toEqual([strength.id, strength.id])
    expect(game.statuses()).toEqual([
      expect.objectContaining({ mark: 'buff', duration, remaining: 2 }),
      expect.objectContaining({ mark: 'buff', duration, remaining: 2 }),
    ])
    expect(game.modifiers()!.attack).toBe(base + 4)
    expect(game.used()).toEqual([
      expect.objectContaining({ amplifiedUnits: 2 }),
    ])
  })

  it('REQ-255: units 0 → ativa sem efeitos por unidade e sem cobrar cartas', async () => {
    const game = await started({ ability: continuous() })
    const base = game.modifiers()!.attack

    await game.use()

    expect(game.statuses()).toEqual([])
    expect(game.modifiers()!.attack).toBe(base)
    expect(game.player().hand).toEqual(hand)
  })

  it('REQ-255: units acima do que cabe → notEnoughAmplifyCost, nada ativado', async () => {
    const game = await started({ ability: continuous() })

    await game.refuse(game.request({ amplify: { units: 3 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notEnoughAmplifyCost' },
    })
    expect(game.statuses()).toEqual([])
  })
})

describe('Amplificar fora do combate: prepare useAbility (REQ-251, REQ-252, REQ-255)', () => {
  const outside = (override: Partial<TExecutableAbility> = {}) =>
    makeAbility({
      timing: 'outsideCombat',
      target: 'self',
      power: null,
      effects: [healEffect(1)],
      amplify: amplifyOf({
        powerPerUnit: 0,
        effectsPerUnit: [healEffect(2)],
      }),
      ...override,
    })

  it('REQ-251: PlayerState.usableAbilities traz amplify com payableUnits e as cópias elegíveis', async () => {
    const game = setup({ ability: outside() })

    expect(game.usable()).toMatchObject([
      {
        abilityId: 'cleave',
        amplify: {
          maxUnits: 3,
          payableUnits: 2,
          unitPaymentCosts: [
            {
              type: 'handCards',
              count: 1,
              eligibleCopyIds: ['hand-1', 'hand-2'],
            },
          ],
        },
      },
    ])
  })

  it('REQ-251: habilidade sem Amplificar → amplify: null em usableAbilities', async () => {
    const game = setup({ ability: outside({ amplify: null }) })

    expect(game.usable()).toMatchObject([{ amplify: null }])
  })

  it('REQ-255: units 2 → paga as 2 S, Vigor 10 → 8 e os efeitos por unidade curam depois dos da habilidade (1 + 2×2)', async () => {
    const game = setup({ ability: outside() })

    await game.accept(game.prepare({ amplify: { units: 2, payment: payBoth } }))

    expect(game.player().vigor).toBe(8)
    expect(game.player().hand).toEqual([dexterity.id])
    expect(game.player().discard).toEqual([strength.id, strength.id])
    expect(game.player().health).toBe(15)
  })

  it('REQ-252: sem amplify ou units 0 → só o custo normal (cura 1, mão intacta)', async () => {
    const plain = setup({ ability: outside() })
    const zero = setup({ ability: outside() })

    await plain.accept(plain.prepare())
    await zero.accept(zero.prepare({ amplify: { units: 0, payment: {} } }))

    for (const game of [plain, zero]) {
      expect(game.player().health).toBe(11)
      expect(game.player().vigor).toBe(8)
      expect(game.player().hand).toEqual(hand)
    }
  })

  it('REQ-253: recusas na ordem do contrato, nada cobrado', async () => {
    const game = setup({ ability: outside() })
    const reason = (value: string) => ({
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: value },
    })

    await game.refuse(
      game.prepare({ amplify: { units: 4 } }),
      reason('amplifyUnitsExceeded')
    )
    await game.refuse(
      game.prepare({ amplify: { units: 3 } }),
      reason('notEnoughAmplifyCost')
    )
    await game.refuse(
      game.prepare({
        amplify: { units: 1, payment: { handCards: ['hand-3'] } },
      }),
      reason('paymentInvalid')
    )
  })

  it('REQ-253: units 1 numa habilidade sem amplify → notAmplifiable', async () => {
    const game = setup({ ability: outside({ amplify: null }) })

    await game.refuse(game.prepare({ amplify: { units: 1 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notAmplifiable' },
    })
  })
})

describe('Amplificar na habilidade da montaria (REQ-255)', () => {
  it('REQ-255: combate com mountAbility → opção, cobrança e amplifiedUnits como na arma', async () => {
    const game = await started({ slot: 'mount' })

    expect(game.option()).toMatchObject({
      mountAbility: true,
      amplify: { maxUnits: 3, payableUnits: 2 },
    })
    await game.use({ amplify: { units: 2, payment: payBoth } })

    expect(game.player().vigor).toBe(8)
    expect(game.player().discard).toEqual([strength.id, strength.id])
    expect(game.used()).toEqual([
      expect.objectContaining({ mountAbility: true, amplifiedUnits: 2 }),
    ])
  })

  it('REQ-255: montaria — units 1 numa habilidade sem amplify → notAmplifiable', async () => {
    const game = await started({
      slot: 'mount',
      ability: makeAbility({ amplify: null }),
    })

    await game.refuse(game.request({ amplify: { units: 1 } }), {
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notAmplifiable' },
    })
  })

  it('REQ-255: montaria fora do combate → usableAbilities e prepare com Amplificar', async () => {
    const game = setup({
      slot: 'mount',
      ability: makeAbility({
        timing: 'outsideCombat',
        target: 'self',
        power: null,
        effects: [healEffect(1)],
        amplify: amplifyOf({
          powerPerUnit: 0,
          effectsPerUnit: [healEffect(2)],
        }),
      }),
    })

    expect(game.usable()).toMatchObject([
      { mountAbility: true, amplify: { payableUnits: 2 } },
    ])
    await game.accept(
      game.prepare({
        amplify: { units: 1, payment: { handCards: ['hand-1'] } },
      })
    )

    expect(game.player().health).toBe(13)
    expect(game.player().discard).toEqual([strength.id])
  })
})
