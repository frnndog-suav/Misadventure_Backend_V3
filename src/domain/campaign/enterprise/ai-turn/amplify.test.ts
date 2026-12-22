import { describe, expect, it } from 'vitest'

import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type {
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  makeAttributeCard,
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

function member(id: string, kind: 'human' | 'aiHelper', celerity: number) {
  const base = makePlayerState()
  const player: Partial<TPlayerState> = {
    zoneId: zone.id,
    vigor: 10,
    hand: [strength.id, strength.id],
    equipment: { ...base.equipment, weapon: axe.id },
    modifiers: { ...base.modifiers, celerity },
  }
  return PartyMember.create(
    { characterName: id, kind, player: makePlayerState(player) },
    new UniqueEntityID(id)
  )
}

describe('REQ-256 — ajudante de IA e Amplificar', () => {
  it('REQ-256: a intenção useAbility do ajudante traz amplify.units 0, mesmo podendo pagar unidades', () => {
    const human = member('human', 'human', 5)
    const helper = member('ai', 'aiHelper', 9)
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
