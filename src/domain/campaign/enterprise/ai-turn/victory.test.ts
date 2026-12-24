import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type {
  TCard,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import { describe, expect, it } from 'vitest'
import {
  makeCombatEventCard,
  makeEffect,
  makeEnemy,
  makeEquipmentCard,
  makeZoneCard,
} from '../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../test/fakes/fixed-clock'
import { PartyMember } from '../entities/party-member'
import { combatCandidates } from './combat'
import { aiTurnIntents } from '.'

const now = fixedClock('2026-12-24T12:00:00Z').now()
const zone = makeZoneCard({ id: 'fixture.gray-harbor' })
const spark: TExecutableAbility = {
  id: 'spark',
  name: 'Faísca',
  text: 'Causa 1 de dano.',
  form: 'targeted',
  element: null,
  cost: [],
  power: null,
  effects: [
    makeEffect({
      cost: [],
      activation: [{ kind: 'effectDamage', amount: 1 }],
      duration: { kind: 'immediate' },
    }),
  ],
  cooldown: 0,
  timing: 'combat',
  classRestriction: [],
  usesPerTurn: 1,
  target: 'opponent',
  duration: null,
  channel: null,
}
const wand = makeEquipmentCard({
  id: 'fixture.spark-wand',
  abilities: [spark],
})

// Inimigo inofensivo, a um golpe da derrota, que reflete 1 de dano.
function fight({ health = 15, enemies = 1, weapon = false } = {}) {
  const trial = makeCombatEventCard({
    goodOutcome: { text: '', steps: [] },
    badOutcome: { text: '', steps: [] },
    enemies: Array.from({ length: enemies }, () =>
      makeEnemy({
        health: 1,
        modifiers: {
          ...makeEnemy().modifiers,
          attack: 0,
          defense: 0,
          evasion: 0,
          celerity: 0,
          reflection: 1,
        },
      })
    ),
  })
  const cards = new Map<string, TCard>([
    [trial.id, trial],
    [zone.id, zone],
    [wand.id, wand],
  ])
  const base = makePlayerState()
  const helper = PartyMember.create(
    {
      characterName: 'ai',
      kind: 'aiHelper',
      player: makePlayerState({
        zoneId: zone.id,
        health,
        vigor: 10,
        modifiers: {
          ...base.modifiers,
          attack: 5,
          accuracy: 100,
          celerity: 100,
        },
        equipment: { ...base.equipment, weapon: weapon ? wand.id : null },
      }),
    },
    new UniqueEntityID('ai')
  )
  const party = makeParty({
    members: [helper],
    hostMemberId: helper.id,
    turnOrder: [helper.id],
    turn: { memberId: helper.id, round: 1, actionPoints: 1 },
    rewardDecks: [{ zoneType: zone.zoneType, cards: [] }],
    eventDecks: [{ zoneType: zone.zoneType, cards: [trial.id], discard: [] }],
  })
  const act = (action: Parameters<typeof party.takeEventAction>[0]) =>
    expect(
      party.takeEventAction(action, zone, null, cards, now, undefined).isRight()
    ).toBe(true)
  act({ type: 'startEvent' })
  act({ type: 'revealEvent', encounterId: party.eventEncounter!.id })
  expect(party.combat?.turn.actorId).toBe('ai')

  const safety = (type: string) =>
    combatCandidates(
      party,
      cards,
      party.describeCombat(cards)!,
      party.combatActor!.player,
      () => 0
    ).find(({ action }) => action.type === type)?.scores?.avoidKnockout
  return {
    safety,
    first: aiTurnIntents(party, cards, null, [], false)[0].type,
  }
}

describe('REQ-279 — vitória ao alcance', () => {
  it('REQ-279: dá o golpe final com dano refletido não letal em vez de fugir ou passar', () => {
    const { safety, first } = fight()
    expect(safety('combatAttack')).toBeCloseTo(14 / 15)
    expect(safety('escapeCombat')).toBeCloseTo(14 / 15)
    expect(safety('endCombatTurn')).toBeCloseTo(14 / 15)
    expect(first).toBe('combatAttack')
  })

  it('REQ-279: a fuga continua mais segura quando o reflexo nocautearia o ajudante', () => {
    const { safety, first } = fight({ health: 1 })
    expect(safety('combatAttack')).toBe(0)
    expect(safety('escapeCombat')).toBe(1)
    expect(first).not.toBe('combatAttack')
  })

  it('REQ-279: a fuga continua mais segura quando nenhum golpe encerra o combate', () => {
    const { safety } = fight({ enemies: 2 })
    expect(safety('escapeCombat')).toBe(1)
    expect(safety('endCombatTurn')).toBe(1)
  })

  it('REQ-279: prefere vencer sem sofrer o reflexo', () => {
    const { safety, first } = fight({ weapon: true })
    expect(safety('useAbility')).toBe(1)
    expect(safety('combatAttack')).toBeCloseTo(14 / 15)
    expect(first).toBe('useAbility')
  })
})
