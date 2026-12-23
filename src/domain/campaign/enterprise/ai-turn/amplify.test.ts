import { combatCandidates } from './combat'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import { describe, expect, it, vi } from 'vitest'
import { aiTradeProposal } from './trade'
import { nextCombatTurn } from '../combat'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type {
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  makeAttributeCard,
  makeItemCard,
  makeClassDefinition,
  makeCombatEventCard,
  makeEffect,
  makeEquipmentCard,
  makeZoneCard,
} from '../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../test/fakes/fixed-clock'
import { PartyMember, type TPlayerState } from '../entities/party-member'
import { aiBuildOptions } from './build'
import { cardValues } from './information'
import { aiTurnIntents } from '.'

// T-201: ajudantes de IA não amplificam, o backend envia units: 0 (REQ-256; CONTRATO FEAT-42, P-03).

const now = fixedClock('2026-12-17T12:00:00Z').now()
const zone = makeZoneCard({ id: 'fixture.gray-harbor' })
const strength = makeAttributeCard()
const damage = makeEffect({
  cost: [],
  text: 'Causa 3 de dano.',
  activation: [{ kind: 'effectDamage', amount: 3 }],
  duration: { kind: 'immediate' },
})
const ability: TExecutableAbility = {
  id: 'cleave',
  name: 'Golpe Rúnico',
  text: 'Causa 3 de dano.',
  form: 'targeted',
  element: null,
  cost: [{ kind: 'spendVigor', amount: 2 }],
  power: null,
  effects: [damage],
  cooldown: 0,
  timing: 'combat',
  classRestriction: [],
  usesPerTurn: 1,
  target: 'opponent',
  duration: null,
  channel: null,
  amplify: {
    unitCost: [
      {
        kind: 'discardFromHand',
        requirements: [{ attribute: 'strength', count: 1 }],
        excludeAttributes: [],
        constraint: 'none',
        random: false,
      },
    ],
    maxUnits: 3,
    powerPerUnit: 0,
    effectsPerUnit: [damage],
    text: 'Amplificar (até 3×): descarte 1 carta de Força: +3 de dano.',
  },
}
const axe = makeEquipmentCard({ id: 'fixture.rune-axe', abilities: [ability] })
const trial = makeCombatEventCard({
  goodOutcome: { text: '', steps: [] },
  badOutcome: { text: '', steps: [] },
})
const cards = new Map<string, TCard>([
  [trial.id, trial],
  [zone.id, zone],
  [strength.id, strength],
  [axe.id, axe],
])

function member(
  id: string,
  kind: 'human' | 'aiHelper',
  celerity: number,
  extra: Partial<TPlayerState> = {}
) {
  const base = makePlayerState()
  const player: Partial<TPlayerState> = {
    zoneId: zone.id,
    vigor: 10,
    hand: [strength.id, strength.id],
    equipment: { ...base.equipment, weapon: axe.id },
    modifiers: { ...base.modifiers, celerity },
    ...extra,
  }
  return PartyMember.create(
    { characterName: id, kind, player: makePlayerState(player) },
    new UniqueEntityID(id)
  )
}

describe('REQ-256 — ajudante de IA e Amplificar', () => {
  it('REQ-256: a intenção useAbility do ajudante traz amplify.units 0, mesmo podendo pagar unidades', () => {
    const party = setup()
    const before = [...party.rngState]
    const intents = aiTurnIntents(party, cards, null, [], false)
    expect(party.rngState).toEqual(before) // REQ-278
    const used = intents.find((intent) => intent.type === 'useAbility')

    expect(used).toMatchObject({
      type: 'useAbility',
      abilityId: 'cleave',
      amplify: { units: 0 },
    })
  })
})

function setup(
  extra: Partial<TPlayerState> = {},
  ally: Partial<TPlayerState> = {}
) {
  const human = member('human', 'human', 5, ally)
  const helper = member('ai', 'aiHelper', 9, extra)
  const party = makeParty({
    members: [human, helper],
    hostMemberId: human.id,
    turnOrder: [human.id, helper.id],
    turn: { memberId: human.id, round: 2, actionPoints: 1 },
    rewardDecks: [{ zoneType: zone.zoneType, cards: [] }],
    eventDecks: [{ zoneType: zone.zoneType, cards: [trial.id], discard: [] }],
  })
  expect(
    party
      .takeEventAction(
        { type: 'startEvent' },
        zone,
        null,
        cards,
        now,
        undefined
      )
      .isRight()
  ).toBe(true)
  const combatId = party.eventEncounter!.id
  expect(
    party
      .takeEventAction(
        { type: 'revealEvent', encounterId: combatId },
        zone,
        null,
        cards,
        now,
        undefined
      )
      .isRight()
  ).toBe(true)
  expect(
    party
      .confirmCombatRoster(
        'human',
        combatId,
        party.pendingCombatDecision!.id,
        ['ai'],
        cards,
        now
      )
      .isRight()
  ).toBe(true)
  expect(party.combat?.turn.actorId).toBe('ai')

  return party
}

describe('REQ-284 cooperação', () => {
  it.each(['heal', 'buff'])('avalia o risco do aliado após %s', (kind) => {
    const modifiers = makePlayerState().modifiers
    const party = setup(
      { modifiers: { ...modifiers, defense: 9, celerity: 9 } },
      { health: 3, modifiers: { ...modifiers, defense: 0, celerity: 5 } }
    )
    const effect =
      kind === 'heal'
        ? makeEffect({
            cost: [],
            activation: [{ kind: 'heal', amount: 10 }],
            duration: { kind: 'immediate' },
          })
        : makeEffect({
            cost: [],
            mark: 'buff',
            activation: [
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'defense', amount: 2 }],
              },
            ],
            duration: { kind: 'forCombatCycles', cycles: 2 },
          })
    const catalog = new Map(cards).set(axe.id, {
      ...axe,
      abilities: [
        {
          ...ability,
          target: 'ally' as const,
          effects: [effect],
          duration: effect.duration,
        },
      ],
    })
    const support = combatCandidates(
      party,
      catalog,
      party.describeCombat(catalog)!,
      party.combatActor!.player,
      () => 0
    ).find(
      (c) => c.action.type === 'useAbility' && c.action.targetId === 'human'
    )
    expect(support?.scores?.avoidKnockout).toBeLessThan(1)
    expect(support?.scores?.peak).toBeGreaterThan(0)
    expect(party.members[0].player.health).toBe(3)
  })

  it('desempata golpes pelo foco aliado do ciclo', () => {
    const party = setup()
    const forecast = party.combatForecast(cards)!
    const target = forecast.state.enemies[1].id
    const group = {
      ...forecast.state.group!,
      attacksThisCycle: { [target]: ['human'] },
    }
    vi.spyOn(party, 'combatForecast').mockReturnValue({
      ...forecast,
      state: { ...forecast.state, group },
    })
    const first = aiTurnIntents(party, cards, null, [], false).find(
      (a) => a.type === 'useAbility'
    )
    expect(first).toMatchObject({ targetId: target })
    const next = nextCombatTurn(
      { ...forecast.state, group, actedThisCycle: forecast.state.order },
      forecast.fighters.map((f) => ({
        id: f.memberId,
        side: 'player',
        health: f.health,
        celerity: f.modifiers.celerity,
      }))
    )
    expect(next.group?.attacksThisCycle).toEqual({})
  })

  it('oferece o atributo que falta para pagar a habilidade', () => {
    const luck = makeAttributeCard({ id: 'fixture.aaa', attributes: ['luck'] })
    const catalog = new Map(cards).set(luck.id, luck).set(axe.id, {
      ...axe,
      abilities: [{ ...ability, cost: ability.amplify!.unitCost }],
    })
    const ai = member('ai', 'aiHelper', 9, {
      gold: 0,
      tcgFolder: [luck.id, strength.id].map((cardId) => ({
        cardId,
        copies: 1,
      })),
    })
    const human = member('human', 'human', 5, {
      gold: 10,
      hand: [],
      deck: [],
      build: [],
      tcgFolder: [],
    })
    const party = makeParty({
      members: [ai, human],
      status: 'inSession',
      turnOrder: [ai.id, human.id],
      turn: { memberId: ai.id, round: 1, actionPoints: 0 },
    })
    expect(
      aiTradeProposal(party, ai, catalog, null, [])?.offer.offered.items[0]
        .cardId
    ).toBe(strength.id)
    const stocked = member('stocked', 'human', 5, {
      playerClasses: [{ playerClass: 'warrior', deckLockMet: false }],
      gold: 10,
      hand: [strength.id],
      deck: [],
      build: [],
      tcgFolder: [],
    })
    const full = makeParty({
      config: { ...party.config, lockOneEssential: 2 },
      members: [ai, stocked],
      status: 'inSession',
      turnOrder: [ai.id, stocked.id],
      turn: { memberId: ai.id, round: 1, actionPoints: 0 },
    })
    expect(
      aiTradeProposal(full, ai, catalog, null, [])?.offer.offered.items[0]
        .cardId
    ).toBe(luck.id)
    expect(
      aiTradeProposal(full, ai, catalog, null, [makeClassDefinition()])?.offer
        .offered.items[0].cardId
    ).toBe(strength.id)
  })
})

describe('REQ-280 repertório', () => {
  const buff = makeEffect({
    cost: [],
    mark: 'buff',
    duration: { kind: 'forCombatCycles', cycles: 2 },
    activation: [
      { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 5 }] },
    ],
  })
  const variants: TExecutableAbility[] = [
    { ...ability, id: 'arrow', form: 'projectile', power: 5 },
    { ...ability, id: 'storm', form: 'area', target: 'allOpponents', power: 4 },
    {
      ...ability,
      id: 'aura',
      form: 'continuous',
      target: 'self',
      duration: buff.duration,
      effects: [buff],
    },
    {
      ...ability,
      id: 'charge',
      form: 'channeled',
      channel: { chargesRequired: 2, releaseForm: 'targeted' },
    },
    {
      ...ability,
      id: 'weak',
      effects: [
        makeEffect({
          ...buff,
          mark: 'debuff',
          activation: [
            {
              kind: 'enemyModifierFlat',
              changes: [{ modifier: 'attack', amount: -4 }],
            },
          ],
        }),
      ],
    },
    {
      ...ability,
      id: 'stun',
      effects: [
        makeEffect({
          cost: [],
          activation: [{ kind: 'skipEnemyTurn', count: 1 }],
        }),
      ],
    },
    {
      ...ability,
      id: 'heal',
      target: 'self',
      effects: [makeEffect({ cost: [] })],
    },
    { ...ability, id: 'paid', cost: ability.amplify!.unitCost },
    { ...ability, id: 'cheap', cost: [{ kind: 'spendVigor', amount: 1 }] },
    ability,
  ]

  it('REQ-280 soma os dois alvos e limita a aura a dois ciclos', () => {
    const party = setup()
    const catalog = new Map(cards).set(axe.id, {
      ...axe,
      modifiers: [],
      abilities: [
        ability,
        { ...ability, id: 'both', form: 'area', target: 'allOpponents' },
        ...[1, 2, 3].map((cycles) => ({
          ...variants[2],
          id: 'buff' + cycles,
          duration: { kind: 'forCombatCycles' as const, cycles },
        })),
      ],
    })
    const player = party.combatActor!.player
    const candidates = combatCandidates(
      party,
      catalog,
      party.describeCombat(catalog)!,
      player,
      cardValues(player, catalog, [])
    )
    const score = (id: string) =>
      candidates.find(
        (c) => c.action.type === 'useAbility' && c.action.abilityId === id
      )!.scores!.peak!
    expect(score('both')).toBeCloseTo(2 * score('cleave'))
    expect(score('buff1')).toBeGreaterThan(0)
    expect(score('buff2')).toBeCloseTo(2 * score('buff1'))
    expect(score('buff3')).toBeCloseTo(score('buff2'))
  })
  it('REQ-281 preserva Força para o próximo custo e valida a cópia escolhida', () => {
    const luck = makeAttributeCard({ id: 'luck', attributes: ['luck'] })
    const party = setup({ hand: [strength.id, luck.id] })
    const any: TExecutableAbility = {
      ...ability,
      id: 'any',
      cost: [
        {
          kind: 'discardFromHand',
          requirements: [{ attribute: 'any', count: 1 }],
          excludeAttributes: [],
          constraint: 'none',
          random: false,
        },
      ],
    }
    const catalog = new Map(cards)
      .set(luck.id, luck)
      .set(axe.id, { ...axe, abilities: [variants[7], any] })
    const action = aiTurnIntents(party, catalog, null, [], false).find(
      (i) => i.type === 'useAbility' && i.abilityId === 'any'
    )
    if (action?.type !== 'useAbility') throw Error('missing action')
    expect(action.payment?.handCards).toEqual(['hand-2'])
    expect(party.takeCombatAction(action, catalog, now).isRight()).toBe(true)
  })
  it('REQ-281 consumível de compra vale pelas cartas reais do topo', () => {
    const item = makeItemCard({
      effects: [makeEffect({ activation: [{ kind: 'drawCards', count: 1 }] })],
    })
    const luck = makeAttributeCard({ id: 'luck', attributes: ['luck'] })
    const catalog = new Map(cards)
      .set(luck.id, luck)
      .set(item.id, item)
      .set(axe.id, { ...axe, abilities: [variants[7]] })
    function score(deck: string[]) {
      const party = setup({
        inventory: [{ cardId: item.id, quantity: 1 }],
        hand: [],
        deck,
        discard: [],
      })
      const player = party.combatActor!.player
      return combatCandidates(
        party,
        catalog,
        party.describeCombat(catalog)!,
        player,
        cardValues(player, catalog, [])
      ).find((c) => c.action.type === 'activateCombatEffect')!.scores!.peak!
    }
    expect(score([strength.id, luck.id])).toBeGreaterThan(
      score([luck.id, strength.id])
    )
  })

  it('REQ-280 debuff e perda de turno reduzem o dano recebido', () => {
    const party = setup({
      modifiers: { ...makePlayerState().modifiers, defense: 0, celerity: 9 },
    })
    const catalog = new Map(cards).set(axe.id, { ...axe, abilities: variants })
    const player = party.combatActor!.player
    const candidates = combatCandidates(
      party,
      catalog,
      party.describeCombat(catalog)!,
      player,
      cardValues(player, catalog, [])
    )
    for (const id of ['weak', 'stun']) {
      const options = candidates.filter(
        (c) => c.action.type === 'useAbility' && c.action.abilityId === id
      )
      expect(
        options.some((c) => (c.scores?.peak ?? 0) > 0),
        id
      ).toBe(true)
    }
  })
  function choices() {
    const party = setup()
    const catalog = new Map(cards).set(axe.id, { ...axe, abilities: variants })
    const before = JSON.stringify([
      party.rngState,
      party.combat,
      party.combatActor!.player,
    ])
    const intents = aiTurnIntents(party, catalog, null, [], false)
    expect(
      JSON.stringify([party.rngState, party.combat, party.combatActor!.player])
    ).toBe(before)
    return intents.filter((i) => i.type === 'useAbility')
  }
  it.each(variants)('inclui $form $id', ({ id, target }) => {
    const action = choices().find((a) => a.abilityId === id)
    expect(action?.amplify?.units).toBe(0)
    if (target === 'allOpponents' || target === 'self')
      expect(action?.targetId).toBeUndefined()
    if (id === 'paid') expect(action?.payment?.handCards).toHaveLength(1)
  })
  it('reserva Vigor', () =>
    expect(
      choices()
        .filter((a) => ['cheap', 'cleave', 'paid'].includes(a.abilityId))
        .map((a) => a.abilityId)
    ).toEqual(['paid', 'paid', 'cheap', 'cheap', 'cleave', 'cleave']))
})
it('REQ-281 compra com vida e vigor cheios quando o topo ajuda', () => {
  const ai = PartyMember.create(
    {
      characterName: 'ai',
      kind: 'aiHelper',
      player: makePlayerState({
        hand: [],
        deck: [strength.id],
        health: 22,
        vigor: 10,
        peak: 10,
      }),
    },
    new UniqueEntityID('ai')
  )
  const party = makeParty({
    members: [ai],
    turnOrder: [ai.id],
    hostMemberId: ai.id,
    turn: { memberId: ai.id, round: 1, actionPoints: 1 },
  })
  expect(aiTurnIntents(party, cards, null, [], false)).toContainEqual({
    type: 'recover',
    option: 'drawToHand',
  })
})

it('REQ-281 prioriza atributos que pagam habilidades e considera reposição', () => {
  const dual = makeAttributeCard({
    id: 'dual',
    attributes: ['strength', 'luck'],
  })
  const catalog = new Map(cards).set(dual.id, dual).set(axe.id, {
    ...axe,
    abilities: [
      {
        ...ability,
        cost: [
          {
            kind: 'discardFromHand',
            requirements: [{ attribute: 'luck', count: 1 }],
            constraint: 'none',
            excludeAttributes: [],
            random: false,
          } as const,
        ],
      },
    ],
  })
  const player = makePlayerState({
    equipment: member('ai', 'aiHelper', 9).player.equipment,
    build: [],
    playerClasses: [{ playerClass: 'warrior', deckLockMet: false }],
    tcgFolder: [strength.id, dual.id].map((cardId) => ({ cardId, copies: 1 })),
    hand: [dual.id, strength.id],
    deck: [],
    discard: [],
  })
  const config = { ...makeParty().config, lockOneEssential: 1 }
  expect(
    aiBuildOptions(player, catalog, [makeClassDefinition()], config)[0].build[0]
      .cardId
  ).toBe(dual.id)
  const value = cardValues(player, catalog, [])
  expect(value(dual.id)).toBeGreaterThan(value(strength.id))
  for (const extra of [
    { deck: [dual.id] },
    { discard: [dual.id] },
    { inventory: [{ cardId: dual.id, quantity: 1 }] },
    { vault: { ...player.vault, slots: [{ cardId: dual.id, quantity: 1 }] } },
  ])
    expect(
      cardValues({ ...player, ...extra }, catalog, [])(dual.id)
    ).toBeLessThan(value(dual.id))
  for (const other of [
    makePlayerState({ hand: [dual.id] }),
    makePlayerState({ inventory: [{ cardId: dual.id, quantity: 1 }] }),
  ])
    expect(cardValues(player, catalog, [other])(dual.id)).toBeLessThan(
      value(dual.id)
    )
})

it('REQ-281 usa consumível fora do combate se houver compra útil', () => {
  const item = makeItemCard({
    effects: [makeEffect({ activation: [{ kind: 'drawCards', count: 1 }] })],
  })
  const catalog = new Map(cards).set(item.id, item).set(axe.id, {
    ...axe,
    abilities: [{ ...ability, cost: ability.amplify!.unitCost }],
  })
  function choices(deck: string[]) {
    const ai = member('ai', 'aiHelper', 9, {
      deck,
      hand: [],
      inventory: [{ cardId: item.id, quantity: 1 }],
    })
    const party = makeParty({
      members: [ai],
      turnOrder: [ai.id],
      hostMemberId: ai.id,
      turn: { memberId: ai.id, round: 1, actionPoints: 1 },
    })
    return aiTurnIntents(party, catalog, null, [], false)
  }
  const use = {
    type: 'prepare',
    operation: 'activate',
    cardId: item.id,
    effectIndex: 0,
  }
  expect(choices([strength.id])).toContainEqual(use)
  expect(choices([])).not.toContainEqual(use)
})
it('REQ-281 descansar considera apenas o topo comprável', () => {
  const luck = makeAttributeCard({ id: 'luck', attributes: ['luck'] })
  const catalog = new Map(cards).set(luck.id, luck).set(axe.id, {
    ...axe,
    abilities: [{ ...ability, cost: ability.amplify!.unitCost }],
  })
  function first(deck: string[], aiPriorityTolerancePercent: number) {
    const ai = member('ai', 'aiHelper', 9, {
      deck,
      hand: Array(6).fill(luck.id),
    })
    const party = makeParty({
      config: { ...GAME_CONFIG_DEFAULTS, aiPriorityTolerancePercent },
      members: [ai],
      turnOrder: [ai.id],
      hostMemberId: ai.id,
      turn: { memberId: ai.id, round: 1, actionPoints: 1 },
    })
    return aiTurnIntents(party, catalog, null, [], true)[0].type
  }
  expect(first([strength.id, luck.id], 0)).toBe('recover')
  expect(first([luck.id, strength.id], 0)).toBe('startEvent')
  expect(first([strength.id, luck.id], 5)).toBe('startEvent')
})
