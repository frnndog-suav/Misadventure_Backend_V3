import { describe, expect, it } from 'vitest'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type {
  TCard,
  TExecutableAbility,
  TZoneQuestCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  makeAttributeCard,
  makeClassDefinition,
  makeCombatEventCard,
  makeDimensionCard,
  makeEffect,
  makeEnemy,
  makeEquipmentCard,
  makeItemCard,
  makeZoneCard,
} from '../../../../../../test/factories/make-card'
import {
  makeParty,
  makePlayerState,
} from '../../../../../../test/factories/make-party'
import { fixedClock } from '../../../../../../test/fakes/fixed-clock'
import { sequentialIds } from '../../../../../../test/fakes/sequential-ids'
import type { TCombatAction } from '../../party-action'
import { PartyMember, type TPlayerState } from '../party-member'

const now = fixedClock('2026-11-27T12:00:00Z').now()
const zone = makeZoneCard({ id: 'fixture.gray-harbor' })
const card = makeCombatEventCard({
  goodOutcome: { text: '', steps: [] },
  badOutcome: { text: '', steps: [] },
})
const cards = new Map<string, TCard>([
  [card.id, card],
  [zone.id, zone],
])

function member(
  id: string,
  kind: 'human' | 'aiHelper',
  player: Partial<TPlayerState> = {}
) {
  return PartyMember.create(
    {
      characterName: id,
      kind,
      player: makePlayerState({ zoneId: zone.id, ...player }),
    },
    new UniqueEntityID(id)
  )
}

function encounter(
  members: PartyMember[],
  initiator = members[0],
  order = members,
  battleCard = card,
  maxCombatCycles?: number,
  catalog = new Map(cards).set(battleCard.id, battleCard),
  rewardCards: string[] = []
) {
  const party = makeParty({
    status: 'inSession',
    ...(maxCombatCycles !== undefined && {
      config: { ...makeParty().config, maxCombatCycles },
    }),
    members,
    hostMemberId: members.find(({ kind }) => kind === 'human')!.id,
    turnOrder: order.map(({ id }) => id),
    turn: { memberId: initiator.id, round: 2, actionPoints: 1 },
    rewardDecks: [{ zoneType: zone.zoneType, cards: rewardCards }],
    eventDecks: [
      { zoneType: zone.zoneType, cards: [battleCard.id], discard: [] },
    ],
  })
  expect(
    party
      .takeEventAction(
        { type: 'startEvent' },
        zone,
        null,
        catalog,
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
        catalog,
        now,
        undefined
      )
      .isRight()
  ).toBe(true)
  return { party, combatId, catalog }
}

describe('REQ-331 a REQ-333 — Técnica no combate da vez do ajudante', () => {
  const deck = Array<string>(10).fill('fixture.strength-basic')
  const catalog = new Map(cards).set(deck[0], makeAttributeCard())
  const classes = [makeClassDefinition()]
  const setup = (accept: boolean, player: Partial<TPlayerState> = {}) => {
    const human = member('human', 'human', { hand: deck, deck, ...player })
    const ai = member('ai', 'aiHelper')
    const { party, combatId } = encounter([human, ai], ai)
    const technique = () =>
      party.classTechniques(party.members[0], catalog, classes)[0]
    expect(technique().unavailableReason).toBe(
      'Resolva antes a escolha pendente.'
    )
    expect(
      party
        .respondCombatInvite(
          'human',
          combatId,
          (party.pendingCombatDecision as { id: string }).id,
          accept,
          cards,
          now
        )
        .isRight()
    ).toBe(true)
    return { party, technique }
  }
  const intent = {
    playerClass: 'warrior' as const,
    discardCopyIds: ['hand-1', 'hand-2'],
  }

  it('REQ-332: quem recusou o convite só usa na própria vez', () => {
    const { technique } = setup(false)
    expect(technique().unavailableReason).toBe('Só na sua vez.')
  })

  it('REQ-331/REQ-333 (cenário 7): usa no próprio turno e não renova no combate', () => {
    const { party, technique } = setup(true, {
      modifiers: { ...makePlayerState().modifiers, celerity: 500 },
    })
    const { id: combatId, turn } = party.combat!
    expect(turn.actorId).toBe('human')
    expect(technique().available).toBe(true)
    expect(party.useClassTechnique(intent, catalog, classes, now).value).toBe(
      'techniqueUnavailable'
    )
    const ids = { combatId, turnId: turn.id }
    expect(
      party
        .useClassTechnique(
          { type: 'useClassTechnique', ...ids, ...intent },
          catalog,
          classes,
          now
        )
        .isRight()
    ).toBe(true)
    expect(party.combat!.turn).toEqual(turn)
    expect(technique().unavailableReason).toBe('Já usada nesta vez.')
    party.takeCombatAction({ type: 'endCombatTurn', ...ids }, cards, now)
    expect(party.combat!.turn.actorId).toBe('ai')
    expect(technique().unavailableReason).toBe('Só no seu turno.')
    // Cenário 6: o ciclo seguinte não renova.
    const { cycle } = party.combat!
    party.takeCombatAction(
      { type: 'endCombatTurn', combatId, turnId: party.combat!.turn.id },
      cards,
      now
    )
    expect(party.combat!.cycle).toBeGreaterThan(cycle)
    expect(party.combat!.turn.actorId).toBe('human')
    expect(technique().unavailableReason).toBe('Já usada nesta vez.')
  })

  it('REQ-332: combate decidido, ordem e recompensa pendentes', () => {
    const { party } = setup(true, {
      modifiers: { ...makePlayerState().modifiers, celerity: 500 },
    })
    const snapshot = party.combatSnapshot()
    const reasonWith = (props: Parameters<typeof makeParty>[0]) => {
      const other = makeParty({
        status: 'inSession',
        members: [...party.members],
        hostMemberId: party.hostMemberId,
        turnOrder: [...party.turnOrder],
        turn: party.turn,
        ...props,
      })
      return other.classTechniques(other.members[0], catalog, classes)[0]
        .unavailableReason
    }
    const combat = snapshot.combat!
    expect(
      reasonWith({
        combat: {
          ...combat,
          enemies: combat.enemies.map((enemy) => ({ ...enemy, health: 0 })),
        },
      })
    ).toBe('O combate já acabou.')
    expect(
      reasonWith({
        combatRecruitment: {
          combatId: combat.id,
          card,
          initiatorMemberId: 'human',
          phase: 'confirmed',
          participantMemberIds: ['human', 'ai'],
          decision: {
            type: 'order',
            id: 'order',
            combatId: combat.id,
            memberId: 'human',
            defaultMemberIds: ['ai', 'human'],
            alternativeMemberOrders: [['human', 'ai']],
          },
        },
      })
    ).toBe('Resolva antes a escolha pendente.')
    expect(
      reasonWith({
        pendingReward: {
          id: 'reward',
          memberId: 'human',
          cardId: 'fixture.strength-basic',
          origin: { type: 'fixed' },
          source: { type: 'combatEvent', combatId: combat.id },
          destination: 'tcgFolder',
          discardOptions: [],
          decisionDeadlineAt: null,
        },
      })
    ).toBe('Resolva antes a escolha pendente.')
  })

  it('REQ-336: Recuperar vem antes dos acontecimentos do combate seguinte', () => {
    const ai = member('ai', 'aiHelper', { health: 1 })
    const party = makeParty({
      status: 'inSession',
      members: [ai],
      hostMemberId: ai.id,
      turnOrder: [ai.id],
      turn: { memberId: ai.id, round: 1, actionPoints: 2 },
      eventDecks: [{ zoneType: zone.zoneType, cards: [card.id], discard: [] }],
    })
    const events: Parameters<typeof party.recordAutomaticTurn>[0] = []
    party.recordAutomaticTurn(events)
    party.recover('none', now)
    party.takeEventAction(
      { type: 'startEvent' },
      zone,
      null,
      cards,
      now,
      undefined
    )
    party.takeEventAction(
      { type: 'revealEvent', encounterId: party.eventEncounter!.id },
      zone,
      null,
      cards,
      now,
      undefined
    )
    const types = events.map(({ type }) => type)
    expect(types[0]).toBe('recovered')
    expect(types.filter((type) => type === 'recovered')).toHaveLength(1)
    expect(types).toContain('combatUpdated')
  })
})

describe('REQ-186 — recrutamento de combate', () => {
  it.each(['quest', 'finalBoss'])(
    'REQ-186 / REQ-295: abre o recrutamento com a carta e cobra uma vez em %s',
    (source) => {
      const quest: TZoneQuestCard = {
        type: 'zoneQuest',
        id: 'fixture.combat-quest',
        collectionId: 'fixture',
        title: 'Combate de missão',
        summary: '',
        stages: [
          {
            type: 'combatEvent',
            location: { type: 'zoneType', zoneType: zone.zoneType },
            text: '',
            combat: {
              enemies: card.enemies,
              noEscape: card.noEscape,
              goodOutcome: { text: '', steps: [] },
              badOutcome: { text: '', steps: [] },
            },
          },
        ],
        rewards: [],
      }
      const human = member('human', 'human', {
        openZoneQuests: [
          {
            questId: 'quest',
            questCardId: quest.id,
            originZoneId: zone.id,
            stageIndex: 0,
          },
        ],
      })
      const ai = member('ai', 'aiHelper')
      const party = makeParty({
        members: [human, ai],
        hostMemberId: human.id,
        turnOrder: [human.id, ai.id],
        turn: { memberId: human.id, round: 1, actionPoints: 1 },
      })
      const dimension = makeDimensionCard({
        completion: {
          zoneTitle: zone.title,
          requirement: [],
          grandPrize: { cards: [], gold: 0 },
          finalBoss: card,
        },
      })
      const catalog = new Map(cards).set(quest.id, quest)
      const result =
        source === 'quest'
          ? party.takeZoneQuestAction(
              { type: 'continueQuest', questId: 'quest' },
              catalog,
              now,
              sequentialIds(),
              dimension
            )
          : party.completeDimension(
              zone,
              dimension,
              catalog,
              now,
              sequentialIds()
            )
      expect(result.isRight()).toBe(true)
      const decision = party.pendingCombatDecision!
      expect(decision).toMatchObject({
        type: 'roster',
        candidateMemberIds: ['ai'],
        card:
          source === 'finalBoss'
            ? { id: dimension.id, title: card.title }
            : { title: quest.title },
      })
      expect(party.turn.actionPoints).toBe(0)
      expect(
        party
          .confirmCombatRoster(
            'human',
            decision.combatId,
            decision.id,
            [],
            catalog,
            now
          )
          .isRight()
      ).toBe(true)
      expect(party.turn.actionPoints).toBe(0)
      expect(party.combat).toMatchObject({
        id: decision.combatId,
        finalBoss: source === 'finalBoss',
        card: 'card' in decision ? decision.card : undefined,
      })
      if (source === 'quest')
        expect(party.questAttempt?.encounterId).toBe(decision.combatId)
    }
  )

  it('revalida os candidatos e aplica o limiar de PV com PA zero', () => {
    const { party, combatId } = encounter([
      member('human', 'human'),
      member('half', 'aiHelper', { health: 11 }),
      member('below', 'aiHelper', { health: 10 }),
      member('elsewhere', 'aiHelper', { zoneId: 'fixture.old-mine' }),
      member('down', 'aiHelper', { health: 0 }),
    ])
    const decision = party.pendingCombatDecision!
    expect(decision).toMatchObject({
      type: 'roster',
      combatId,
      memberId: 'human',
      candidateMemberIds: ['half', 'below'],
    })
    expect(party.combat).toBeNull()
    const rng = party.rngState
    const savedAt = party.savedAt
    const confirm = (ids: string[]) =>
      party.confirmCombatRoster('human', combatId, decision.id, ids, cards, now)
    for (const ids of [['half', 'half'], ['elsewhere'], ['down']]) {
      expect(confirm(ids).value).toBe('combatCandidateIneligible')
      expect(party.pendingCombatDecision).toEqual(decision)
      expect(party.turn.actionPoints).toBe(0)
      expect(party.rngState).toEqual(rng)
      expect(party.savedAt).toEqual(savedAt)
      expect(party.combatUpdates).toEqual([])
    }
    expect(confirm(['half', 'below']).isRight()).toBe(true)
    expect(party.pendingCombatDecision).toMatchObject({
      type: 'turn',
      memberId: 'human',
    })
    expect(
      party.combatUpdates.find(({ type }) => type === 'combatRosterConfirmed')
    ).toEqual({
      type: 'combatRosterConfirmed',
      combatId,
      initiatorMemberId: 'human',
      participantMemberIds: ['human', 'half'],
      declinedMemberIds: ['below'],
    })
    expect(party.turn.actionPoints).toBe(0)
    expect(party.rngState).toEqual(rng)
    expect(confirm([]).value).toBe('combatDecisionExpired')
    expect(
      party.confirmCombatRoster('human', combatId, 'late', [], cards, now).value
    ).toBe('combatRecruitmentClosed')
    expect(party.combat?.participants?.map(({ memberId }) => memberId)).toEqual(
      ['human', 'half']
    )
  })

  it('recusa candidato projetado que mudou de zona antes da confirmação', () => {
    const human = member('human', 'human')
    const helper = member('helper', 'aiHelper')
    const { party, combatId } = encounter([human, helper])
    const restored = makeParty({
      ...party.combatSnapshot(),
      members: [
        human,
        member('helper', 'aiHelper', { zoneId: 'fixture.old-mine' }),
      ],
      hostMemberId: human.id,
      turnOrder: [human.id, helper.id],
      turn: party.turn,
      rngState: party.rngState,
    })
    const decision = restored.pendingCombatDecision!
    expect(decision).toEqual(party.pendingCombatDecision)
    expect(
      restored.confirmCombatRoster(
        'human',
        combatId,
        decision.id,
        ['helper'],
        cards,
        now
      ).value
    ).toBe('combatCandidateIneligible')
    expect(restored.pendingCombatDecision).toEqual(decision)
    expect(restored.combatUpdates).toEqual([])
  })

  it.each(['legacy', 'empty', 'declined'])(
    'usa o combate solo em %s',
    (scenario) => {
      const human = member('human', 'human')
      const { party, combatId } = encounter(
        scenario === 'legacy'
          ? [human]
          : [human, member('below', 'aiHelper', { health: 10 })]
      )
      if (scenario !== 'legacy') {
        expect(
          party
            .confirmCombatRoster(
              'human',
              combatId,
              party.pendingCombatDecision!.id,
              scenario === 'empty' ? [] : ['below'],
              cards,
              now
            )
            .isRight()
        ).toBe(true)
      }
      expect(party.combat?.id).toBe(combatId)
      expect(party.combatUpdates.slice(-3).map(({ type }) => type)).toEqual([
        'combatRosterConfirmed',
        'combatStarted',
        'combatTurnStarted',
      ])
      expect(party.turn.actionPoints).toBe(0)
    }
  )

  it.each([true, false])(
    'aguarda o humano convidado com aceite %s',
    (accept) => {
      const human = member('human', 'human', { health: 1 })
      const ai = member('ai', 'aiHelper')
      const { party, combatId } = encounter([human, ai], ai)
      const decision = party.pendingCombatDecision!
      expect(decision).toMatchObject({
        type: 'invite',
        combatId,
        memberId: 'human',
        initiatorMemberId: 'ai',
        cardTitle: card.title,
      })
      expect(party.combatUpdates.map(({ type }) => type)).toEqual([
        'combatInviteOpened',
      ])
      expect(party.eventActionBlock({ type: 'endTurn' })).toBe(
        'combatDecisionPending'
      )
      expect(
        party.respondCombatInvite('ai', combatId, 'old', accept, cards, now)
          .value
      ).toBe('combatDecisionExpired')
      expect(
        party.respondCombatInvite(
          'ai',
          combatId,
          decision.id,
          accept,
          cards,
          now
        ).value
      ).toBe('combatDecisionNotOwned')
      expect(
        party
          .respondCombatInvite(
            'human',
            combatId,
            decision.id,
            accept,
            cards,
            now
          )
          .isRight()
      ).toBe(true)
      expect(party.turn.memberId).toEqual(ai.id)
      expect(party.turn.round).toBe(2)
      expect(party.turn.actionPoints).toBe(0)
      expect(party.combatUpdates.slice(0, 3)).toMatchObject([
        { type: 'combatInviteOpened' },
        { type: 'combatInviteAnswered', accept },
        {
          type: 'combatRosterConfirmed',
          participantMemberIds: accept ? ['ai', 'human'] : ['ai'],
          declinedMemberIds: accept ? [] : ['human'],
        },
      ])
      expect(party.combat?.id).toBe(combatId)
      expect(
        party.combat?.participants?.map(({ memberId }) => memberId)
      ).toEqual(accept ? ['ai', 'human'] : undefined)
    }
  )

  it('convida todos os elegíveis na ordem fixa das vezes da campanha', () => {
    const ai = member('ai', 'aiHelper')
    const members = [
      member('half', 'aiHelper', { health: 11 }),
      member('human', 'human'),
      ai,
      member('below', 'aiHelper', { health: 10 }),
      member('elsewhere', 'aiHelper', { zoneId: 'fixture.old-mine' }),
    ]
    const { party, combatId } = encounter(members, ai, [...members].reverse())
    expect(
      party.combatUpdates.flatMap((update) =>
        update.type === 'combatInviteOpened' ? [update.inviteeMemberId] : []
      )
    ).toEqual(['below', 'human', 'half'])
    const rng = party.rngState
    expect(
      party
        .respondCombatInvite(
          'human',
          combatId,
          party.pendingCombatDecision!.id,
          true,
          cards,
          now
        )
        .isRight()
    ).toBe(true)
    expect(party.combatUpdates.at(-1)).toMatchObject({
      type: 'combatRosterConfirmed',
      participantMemberIds: ['ai', 'human', 'half'],
      declinedMemberIds: ['below'],
    })
    expect(party.rngState).toEqual(rng)
  })
})

describe('REQ-295 — carta nas decisões anteriores ao primeiro ciclo', () => {
  const ambush = makeCombatEventCard({
    ...card,
    id: 'fixture.goblin-ambush',
    title: 'Emboscada de Goblins',
    enemies: [makeEnemy({ name: 'Goblin Salteador' })],
  })
  const catalog = new Map(cards).set(ambush.id, ambush)

  it('REQ-295: elenco e desempate trazem a carta do combate que vai começar', () => {
    const human = member('human', 'human')
    const ai = member('ai', 'aiHelper')
    const { party, combatId } = encounter(
      [human, ai],
      human,
      [ai, human],
      ambush
    )
    const roster = party.pendingCombatDecision!
    expect(party.combat).toBeNull()
    expect(roster).toMatchObject({
      type: 'roster',
      card: {
        title: 'Emboscada de Goblins',
        enemies: [{ name: 'Goblin Salteador' }],
      },
    })
    party.confirmCombatRoster(
      'human',
      combatId,
      roster.id,
      ['ai'],
      catalog,
      now
    )
    const order = party.pendingCombatDecision!
    expect(party.combat).toBeNull()
    expect(order).toMatchObject({ type: 'order', card: ambush })
    party.confirmCombatOrder(
      'human',
      combatId,
      order.id,
      ['human', 'ai'],
      catalog,
      now
    )
    expect(party.combat?.card).toEqual(ambush)
    expect(party.pendingCombatDecision).toMatchObject({ type: 'turn' })
    expect(party.pendingCombatDecision).not.toHaveProperty('card')
  })

  it('REQ-295: o convite mantém a carta após uma resposta superada', () => {
    const human = member('human', 'human')
    const ai = member('ai', 'aiHelper')
    const { party, combatId } = encounter([human, ai], ai, [human, ai], ambush)
    const invite = party.pendingCombatDecision!
    expect(invite).toMatchObject({
      type: 'invite',
      cardTitle: ambush.title,
      card: ambush,
    })
    const respond = (decisionId: string) =>
      party.respondCombatInvite(
        'human',
        combatId,
        decisionId,
        true,
        catalog,
        now
      )
    expect(respond('old').value).toBe('combatDecisionExpired')
    expect(party.pendingCombatDecision).toEqual(invite)
    expect(respond(invite.id).isRight()).toBe(true)
    expect(party.combat?.card).toEqual(ambush)
  })
})

describe('REQ-188 — ciclos de combate em grupo', () => {
  it('aceita a prioridade alternativa antes do ciclo e mantém a vez de exploração', () => {
    const human = member('human', 'human', { automaticEventEscape: true })
    const ai = member('ai', 'aiHelper', { automaticEventEscape: true })
    const { party, combatId } = encounter([human, ai], human, [ai, human])
    const roster = party.pendingCombatDecision!
    expect(
      party
        .confirmCombatRoster('human', combatId, roster.id, ['ai'], cards, now)
        .isRight()
    ).toBe(true)
    const order = party.pendingCombatDecision!
    expect(order).toMatchObject({
      type: 'order',
      defaultMemberIds: ['ai', 'human'],
      alternativeMemberOrders: [['human', 'ai']],
    })
    expect(
      party
        .confirmCombatOrder(
          'human',
          combatId,
          order.id,
          ['human', 'ai'],
          cards,
          now
        )
        .isRight()
    ).toBe(true)
    expect(
      party.combat?.order.filter((id) => id === 'human' || id === 'ai')
    ).toEqual(['human', 'ai'])
    expect(party.turn.memberId.toString()).toBe('human')
  })

  it('encerra como fuga só depois que todos saem individualmente', () => {
    const human = member('human', 'human', { automaticEventEscape: true })
    const ai = member('ai', 'aiHelper', { automaticEventEscape: true })
    const { party, combatId } = encounter([human, ai])
    const roster = party.pendingCombatDecision!
    expect(
      party
        .confirmCombatRoster('human', combatId, roster.id, ['ai'], cards, now)
        .isRight()
    ).toBe(true)
    for (const actorId of ['human', 'ai']) {
      const turn = party.combat!.turn
      expect(turn.actorId).toBe(actorId)
      expect(
        party
          .takeCombatAction(
            { type: 'escapeCombat', combatId, turnId: turn.id },
            cards,
            now
          )
          .isRight()
      ).toBe(true)
    }
    expect(party.lastCombatResult).toMatchObject({
      resolution: 'escaped',
      participants: [
        { memberId: 'human', condition: 'escaped' },
        { memberId: 'ai', condition: 'escaped' },
      ],
    })
  })
})

function combatMember(
  id: string,
  kind: 'human' | 'aiHelper',
  celerity: number,
  player: Partial<TPlayerState> = {}
) {
  return member(id, kind, {
    ...player,
    modifiers: {
      ...makePlayerState().modifiers,
      celerity,
      ...player.modifiers,
    },
  })
}

function recruit(
  { party, combatId, catalog }: ReturnType<typeof encounter>,
  ...invitees: string[]
) {
  const decision = party.pendingCombatDecision!
  expect(
    party
      .confirmCombatRoster(
        'human',
        combatId,
        decision.id,
        invitees,
        catalog,
        now
      )
      .isRight()
  ).toBe(true)
}

function combatAction(
  { party, combatId, catalog }: ReturnType<typeof encounter>,
  action:
    | { type: 'combatAttack'; targetId: string }
    | { type: 'endCombatTurn' | 'escapeCombat' }
) {
  return party.takeCombatAction(
    {
      ...action,
      combatId,
      turnId: party.combat!.turn.id,
    } satisfies TCombatAction,
    catalog,
    now
  )
}

describe('REQ-188 — alvos, nocaute, ressurreição e limite', () => {
  const enemy = makeEnemy()
  const swift = makeEnemy({
    health: 1,
    modifiers: {
      ...enemy.modifiers,
      attack: 40,
      celerity: 8,
      defense: 0,
      evasion: 0,
    },
  })
  const revive = makeItemCard({
    id: 'fixture.revival',
    effects: [
      makeEffect({ activation: [{ kind: 'reviveAlly', healthPercent: 50 }] }),
    ],
  })
  const setback = makeEffect({
    cost: [],
    activation: [{ kind: 'loseGold', amount: 5 }],
  })
  const trial = makeCombatEventCard({
    enemies: [swift],
    noEscape: true,
    goodOutcome: { text: '', steps: [] },
    badOutcome: { text: '', steps: [{ type: 'effect', effect: setback }] },
  })
  it.each([true, false])(
    'adia o respawn e aplica a condição final na vitória com ressurreição %s',
    (revived) => {
      const human = combatMember('human', 'human', 9, {
        inventory: [{ cardId: revive.id, quantity: 1 }],
      })
      const helperPlayer = makePlayerState()
      const helper = combatMember('ai', 'aiHelper', 8, {
        modifiers: {
          ...helperPlayer.modifiers,
          celerity: 8,
          defense: 0,
          evasion: 0,
        },
        respawnZoneId: 'fixture.respawn',
      })
      const catalog = new Map(cards).set(trial.id, trial).set(revive.id, revive)
      const setup = encounter(
        [human, helper],
        human,
        [human, helper],
        trial,
        3,
        catalog
      )
      recruit(setup, 'ai')
      const { party, combatId } = setup
      const enemyId = party.combat!.enemies[0].id
      expect(party.combat?.order).toEqual(['human', enemyId, 'ai'])
      expect(
        combatAction(setup, { type: 'combatAttack', targetId: 'ai' }).value
      ).toBe('combatTargetUnavailable')
      expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(
        true
      )
      expect(party.combat?.turn).toMatchObject({ actorId: 'human' })
      expect(party.combat?.cycle).toBe(2)
      expect(party.combat?.participants?.[1]).toMatchObject({
        condition: 'knockedOut',
        health: 0,
      })
      expect(party.members[1].player).toMatchObject({
        zoneId: zone.id,
        peak: 10,
      })
      if (revived) {
        const option = party.combat!.effects.find(({ targetIds }) =>
          targetIds.includes('ai')
        )!
        expect(option.targetIds).toEqual(['ai'])
        expect(
          party
            .takeCombatAction(
              {
                type: 'activateCombatEffect',
                combatId,
                turnId: party.combat!.turn.id,
                effectId: option.effectId,
                targetId: 'ai',
              },
              catalog,
              now
            )
            .isRight()
        ).toBe(true)
        expect(party.combat?.participants?.[1]).toMatchObject({
          condition: 'standing',
          health: 11,
        })
        // T-249: a ressurreição gera a mudança de vida logo depois.
        const at = party.combatUpdates.findIndex(
          ({ type }) => type === 'combatParticipantRevived'
        )
        expect(party.combatUpdates[at + 1]).toEqual({
          type: 'combatHealthChanged',
          combatId,
          actorId: 'human',
          targetId: 'ai',
          amount: 11,
          targetHealth: 11,
        })
      }
      expect(
        combatAction(setup, {
          type: 'combatAttack',
          targetId: enemyId,
        }).isRight()
      ).toBe(true)
      expect(party.lastCombatResult).toMatchObject({
        resolution: 'victory',
        participants: [
          { memberId: 'human', condition: 'standing' },
          {
            memberId: 'ai',
            condition: revived ? 'standing' : 'knockedOut',
            knockedOut: true,
            revived,
            respawned: !revived,
            skipsNextTurn: !revived,
          },
        ],
      })
      expect(party.members[1].player).toMatchObject({
        zoneId: revived ? zone.id : 'fixture.respawn',
        gold: 10,
      })
      if (revived) expect(party.members[1].player.peak).toBe(11)
      // D-238: renascer depois do combate não gera mudança de vida.
      expect(
        party.combatUpdates.filter(({ type }) => type === 'combatHealthChanged')
      ).toHaveLength(revived ? 1 : 0)
    }
  )

  it('REQ-313 e REQ-314: habilidade que cura um aliado traz o aliado e a vida dele', () => {
    const mend: TExecutableAbility = {
      id: 'mend',
      name: 'Remendo',
      text: '',
      form: 'targeted',
      target: 'ally',
      element: null,
      cost: [],
      power: null,
      effects: [makeEffect({ cost: [] })],
      cooldown: 0,
      timing: 'combat',
      classRestriction: [],
      usesPerTurn: 1,
      duration: null,
      channel: null,
    }
    const staff = makeEquipmentCard({
      id: 'fixture.staff',
      abilities: [mend],
      peakRequirement: null,
    })
    const members = [
      combatMember('human', 'human', 9, {
        equipment: { ...makePlayerState().equipment, weapon: staff.id },
      }),
      combatMember('ai', 'aiHelper', 8, { health: 15 }),
    ]
    const catalog = new Map(cards).set(trial.id, trial).set(staff.id, staff)
    const setup = encounter(members, members[0], members, trial, 3, catalog)
    recruit(setup, 'ai')
    const { party, combatId } = setup
    party.clearCombatUpdates()

    expect(
      party
        .takeCombatAction(
          {
            type: 'useAbility',
            combatId,
            turnId: party.combat!.turn.id,
            abilityId: 'mend',
            equipmentSlot: 'weapon',
            targetId: 'ai',
          },
          catalog,
          now
        )
        .isRight()
    ).toBe(true)

    const max = party.members[1].maxHealth
    expect(party.combatUpdates).toEqual([
      expect.objectContaining({ type: 'combatAbilityUsed', targetIds: ['ai'] }),
      {
        type: 'combatHealthChanged',
        combatId,
        actorId: 'human',
        targetId: 'ai',
        amount: Math.min(10, max - 15),
        targetHealth: Math.min(25, max),
      },
    ])
  })

  it('REQ-310/REQ-311: em grupo, reviver fica indisponível até alguém cair', () => {
    const human = combatMember('human', 'human', 9, {
      inventory: [{ cardId: revive.id, quantity: 1 }],
    })
    const helper = combatMember('ai', 'aiHelper', 8, {
      modifiers: {
        ...makePlayerState().modifiers,
        celerity: 8,
        defense: 0,
        evasion: 0,
      },
    })
    const catalog = new Map(cards).set(trial.id, trial).set(revive.id, revive)
    const members = [human, helper]
    const setup = encounter(members, human, members, trial, 3, catalog)
    recruit(setup, 'ai')
    const { party } = setup

    expect(party.combat?.effects).toEqual([])
    expect(party.combat?.unavailableOptions).toEqual([
      expect.objectContaining({
        type: 'effect',
        origin: { type: 'inventory', cardId: revive.id, effectIndex: 0 },
        targetId: null,
        reasonText: 'Nenhum aliado nocauteado.',
      }),
    ])

    expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(true)

    expect(party.combat?.effects[0].targetIds).toEqual(['ai'])
    expect(party.combat?.unavailableOptions).toEqual([])
  })

  it('aplica o limite em Sem fuga e só dá revés a quem foi nocauteado', () => {
    const human = combatMember('human', 'human', 9, { vigor: 3 })
    const helper = combatMember('ai', 'aiHelper', 7, {
      modifiers: {
        ...makePlayerState().modifiers,
        celerity: 7,
        defense: 0,
        evasion: 0,
      },
    })
    const setup = encounter([human, helper], human, [human, helper], trial, 1)
    recruit(setup, 'ai')
    expect(combatAction(setup, { type: 'escapeCombat' }).value).toBe(
      'escapeForbidden'
    )
    expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(true)
    expect(setup.party.lastCombatResult).toMatchObject({
      resolution: 'defeat',
      cause: 'cycleLimit',
      participants: [
        {
          memberId: 'human',
          condition: 'escaped',
          peakDelta: -setup.party.config.combatEscapePeakLoss,
          vigorDelta: 0,
        },
        { memberId: 'ai', condition: 'knockedOut', respawned: true },
      ],
    })
    expect(setup.party.members.map(({ player }) => player.gold)).toEqual([
      10, 5,
    ])
    expect(setup.party.members[0].player.vigor).toBe(3)
  })
})

describe('REQ-188 — ordem recalculada e ataques inimigos', () => {
  it.each([true, false])(
    'mantém a prioridade %s e reaplica a Celeridade no ciclo seguinte',
    (alternative) => {
      const fast = combatMember('fast', 'aiHelper', 8, {
        statuses: [
          {
            statusId: 'speed',
            sourceCardId: 'fixture.speed',
            effectIndex: 0,
            text: '',
            mark: 'buff',
            activation: [
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'celerity', amount: 4 }],
              },
            ],
            duration: { kind: 'forCombatCycles', cycles: 1 },
            remaining: 1,
          },
        ],
      })
      const helper = combatMember('ai', 'aiHelper', 8)
      const human = combatMember('human', 'human', 8)
      const setup = encounter([human, fast, helper], human, [
        fast,
        helper,
        human,
      ])
      recruit(setup, 'fast', 'ai')
      const { party, combatId, catalog } = setup
      const decision = party.pendingCombatDecision!
      expect(decision).toMatchObject({
        type: 'order',
        defaultMemberIds: ['fast', 'ai', 'human'],
        alternativeMemberOrders: [['human', 'fast', 'ai']],
      })
      const priority = alternative
        ? ['human', 'fast', 'ai']
        : ['fast', 'ai', 'human']
      const snapshot = party.combatSnapshot()
      const rng = party.rngState
      expect(
        party.confirmCombatOrder(
          'human',
          combatId,
          decision.id,
          ['human', 'ai', 'fast'],
          catalog,
          now
        ).value
      ).toBe('combatOrderInvalid')
      expect(party.combatSnapshot()).toEqual(snapshot)
      expect(party.rngState).toEqual(rng)
      expect(
        party
          .confirmCombatOrder(
            'human',
            combatId,
            decision.id,
            priority,
            catalog,
            now
          )
          .isRight()
      ).toBe(true)
      const first = alternative ? ['fast', 'human', 'ai'] : priority
      for (const actorId of first) {
        expect(party.combat?.turn.actorId).toBe(actorId)
        expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(
          true
        )
      }
      expect(party.combat?.cycle).toBe(2)
      expect(party.combat?.order.slice(0, 3)).toEqual(priority)
    }
  )

  it('inicia com a prioridade da campanha quando o humano ficou fora do elenco', () => {
    const first = combatMember('first', 'aiHelper', 8)
    const initiator = combatMember('initiator', 'aiHelper', 8)
    const human = combatMember('human', 'human', 8, { zoneId: 'fixture.away' })
    const { party } = encounter([human, first, initiator], initiator, [
      human,
      first,
      initiator,
    ])
    expect(party.pendingCombatDecision).toBeNull()
    expect(party.combat?.order.slice(0, 2)).toEqual(['first', 'initiator'])
    expect(party.turn.memberId.toString()).toBe('initiator')
  })

  it('cobra a tentativa, concede um ataque livre e reserva o revés para quem cai', () => {
    const human = combatMember('human', 'human', 9, {
      modifiers: { ...makePlayerState().modifiers, celerity: 9, evasion: 0 },
    })
    const helper = combatMember('ai', 'aiHelper', 8, {
      automaticEventEscape: true,
    })
    const enemy = makeEnemy()
    const trial = makeCombatEventCard({
      enemies: [
        makeEnemy({
          modifiers: { ...enemy.modifiers, attack: 20, celerity: 7 },
        }),
      ],
      escapeThreshold: 20,
      goodOutcome: { text: '', steps: [] },
      badOutcome: {
        text: '',
        steps: [
          {
            type: 'effect',
            effect: makeEffect({
              cost: [],
              activation: [{ kind: 'loseGold', amount: 5 }],
            }),
          },
        ],
      },
    })
    const setup = encounter([human, helper], human, [human, helper], trial)
    recruit(setup, 'ai')
    const { party } = setup
    const enemyId = party.combat!.enemies[0].id
    expect(combatAction(setup, { type: 'escapeCombat' }).isRight()).toBe(true)
    const attempt = party.combatUpdates.find(
      ({ type }) => type === 'combatEscapeAttempted'
    )
    expect(attempt).toMatchObject({ actorId: 'human', succeeded: false })
    expect(attempt?.type).toBe('combatEscapeAttempted')
    if (attempt?.type === 'combatEscapeAttempted')
      expect(party.members[0].player.vigor).toBe(10 - attempt.vigorSpent)
    expect(
      party.combatUpdates.filter(({ type }) => type === 'combatDamageResolved')
    ).toMatchObject([{ actorId: enemyId, targetId: 'human', targetHealth: 7 }])
    expect(party.combat?.turn.actorId).toBe('ai')
    expect(combatAction(setup, { type: 'escapeCombat' }).isRight()).toBe(true)
    expect(
      party.combatUpdates.filter(({ type }) => type === 'combatDamageResolved')
    ).toMatchObject([
      { actorId: enemyId, targetId: 'human', targetHealth: 7 },
      { actorId: enemyId, targetId: 'human', targetHealth: 0 },
    ])
    expect(party.lastCombatResult).toMatchObject({
      resolution: 'defeat',
      cause: 'playerDown',
      participants: [
        { memberId: 'human', condition: 'knockedOut', respawned: true },
        { memberId: 'ai', condition: 'escaped', respawned: false },
      ],
    })
    expect(party.members.map(({ player }) => player.gold)).toEqual([5, 10])
  })

  it('atinge os combatentes de pé com uma única habilidade de área e preserva o ataque básico', () => {
    const human = combatMember('human', 'human', 9)
    const helper = combatMember('ai', 'aiHelper', 8)
    const enemy = makeEnemy()
    const trial = makeCombatEventCard({
      enemies: [
        makeEnemy({
          modifiers: {
            ...enemy.modifiers,
            attack: 6,
            celerity: 10,
            accuracy: 500,
          },
          abilities: [
            {
              id: 'sweep',
              name: 'Varredura',
              text: '',
              form: 'area',
              target: 'allOpponents',
              element: null,
              cost: [],
              power: 9,
              effects: [],
              cooldown: 0,
              timing: 'combat',
              classRestriction: [],
              usesPerTurn: 1,
              duration: null,
              channel: null,
            },
          ],
        }),
      ],
      goodOutcome: { text: '', steps: [] },
      badOutcome: { text: '', steps: [] },
    })
    const setup = encounter([human, helper], human, [human, helper], trial)
    recruit(setup, 'ai')
    expect(
      setup.party.combatUpdates.filter(
        ({ type }) => type === 'combatAbilityUsed'
      )
    ).toHaveLength(1)
    expect(
      setup.party.combatUpdates.filter(
        ({ type }) => type === 'combatDamageResolved'
      )
    ).toMatchObject([
      { source: 'ability', targetId: 'human', targetHealth: 17 },
      { source: 'ability', targetId: 'ai', targetHealth: 17 },
      { source: 'attack', targetId: 'human' },
    ])
  })
})

describe('REQ-188 — encerramento sem dano e turno de inimigo pulado', () => {
  it('REQ-314: a vida cortada pela redução do Pico na fuga sai sem autor', () => {
    const full = makePlayerState({ peak: 10, health: 22 })
    const human = combatMember('human', 'human', 8, full)
    const helper = combatMember('ai', 'aiHelper', 8, full)
    const enemy = makeEnemy()
    const trial = makeCombatEventCard({
      noEscape: true,
      enemies: [makeEnemy({ modifiers: { ...enemy.modifiers, accuracy: 0 } })],
      goodOutcome: { text: '', steps: [] },
      badOutcome: { text: '', steps: [] },
    })
    const setup = encounter([human, helper], human, [human, helper], trial, 1)
    recruit(setup, 'ai')
    for (let turn = 0; turn < 2; turn++)
      expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(
        true
      )

    // Pico 10 → 8: a vida máxima cai de 22 para 21.
    const changes = setup.party.combatUpdates.filter(
      ({ type }) => type === 'combatHealthChanged'
    )
    expect(changes).toEqual(
      ['human', 'ai'].map((targetId) => ({
        type: 'combatHealthChanged',
        combatId: setup.combatId,
        actorId: null,
        targetId,
        amount: -1,
        targetHealth: 21,
      }))
    )
    expect(setup.party.combatUpdates.at(-1)?.type).toBe('combatEnded')
  })

  it('classifica o limite como fuga quando todos seguem de pé', () => {
    const human = combatMember('human', 'human', 8, { vigor: 4 })
    const helper = combatMember('ai', 'aiHelper', 8, { vigor: 3 })
    const enemy = makeEnemy()
    const trial = makeCombatEventCard({
      noEscape: true,
      enemies: [makeEnemy({ modifiers: { ...enemy.modifiers, accuracy: 0 } })],
      goodOutcome: { text: '', steps: [] },
      badOutcome: { text: '', steps: [] },
    })
    const setup = encounter([human, helper], human, [human, helper], trial, 1)
    recruit(setup, 'ai')
    const rng = setup.party.rngState
    for (const actorId of ['human', 'ai']) {
      expect(setup.party.combat?.turn.actorId).toBe(actorId)
      expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(
        true
      )
    }
    expect(setup.party.lastCombatResult).toMatchObject({
      cause: 'cycleLimit',
      resolution: 'escaped',
      participants: [
        {
          memberId: 'human',
          condition: 'escaped',
          peakDelta: -2,
          vigorDelta: 0,
        },
        { memberId: 'ai', condition: 'escaped', peakDelta: -2, vigorDelta: 0 },
      ],
    })
    expect(
      setup.party.combatUpdates.filter(
        ({ type }) => type === 'combatEscapeAttempted'
      )
    ).toEqual([])
    expect(setup.party.rngState).toEqual(rng)
  })

  it('pula o turno do inimigo afetado antes de passar ao ajudante', () => {
    const item = makeItemCard({
      id: 'fixture.skip-enemy',
      effects: [
        makeEffect({ activation: [{ kind: 'skipEnemyTurn', count: 1 }] }),
      ],
    })
    const human = combatMember('human', 'human', 9, {
      inventory: [{ cardId: item.id, quantity: 1 }],
    })
    const helper = combatMember('ai', 'aiHelper', 4)
    const trial = makeCombatEventCard({
      ...card,
      enemies: [makeEnemy({})],
    })
    const catalog = new Map(cards).set(trial.id, trial).set(item.id, item)
    const setup = encounter(
      [human, helper],
      human,
      [human, helper],
      trial,
      2,
      catalog
    )
    recruit(setup, 'ai')
    const { party, combatId } = setup
    const { turn, effects, enemies } = party.combat!
    const enemyId = enemies[0].id
    expect(effects[0].targetIds).toEqual([enemyId])
    expect(
      party
        .takeCombatAction(
          {
            type: 'activateCombatEffect',
            combatId,
            turnId: turn.id,
            effectId: effects[0].effectId,
            targetId: enemyId,
          },
          catalog,
          now
        )
        .isRight()
    ).toBe(true)
    expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(true)
    expect(party.combat?.turn.actorId).toBe('ai')
    expect(
      party.combatUpdates.filter(({ type }) => type === 'combatDamageResolved')
    ).toEqual([])
  })
})

describe('REQ-189 e REQ-190 — recompensas e desfecho em grupo', () => {
  const target = makeEnemy({
    enemyCategory: 'boss',
    health: 1,
    modifiers: {
      ...makeEnemy().modifiers,
      celerity: 0,
      defense: 0,
      evasion: 0,
    },
  })

  it('REQ-189 e REQ-258 aplicam Pico e Vigor, reservam ouro ao iniciador e retiram o chefe', () => {
    const battle = makeCombatEventCard({
      enemies: [target],
      badOutcome: { text: '', steps: [] },
      goodOutcome: {
        text: '',
        steps: [
          {
            type: 'effect',
            effect: makeEffect({
              cost: [],
              activation: [
                { kind: 'gainPeak', amount: 4 },
                { kind: 'restoreVigor', amount: 2 },
                { kind: 'gainGold', amount: 7 },
              ],
            }),
          },
        ],
      },
    })
    const human = combatMember('human', 'human', 9, { vigor: 0, gold: 0 })
    const ai = combatMember('ai', 'aiHelper', 8, { vigor: 0, gold: 0 })
    const setup = encounter([human, ai], human, [human, ai], battle)
    recruit(setup, 'ai')
    const { party } = setup
    expect(
      combatAction(setup, {
        type: 'combatAttack',
        targetId: party.combat!.enemies[0].id,
      }).isRight()
    ).toBe(true)
    expect(party.lastCombatResult?.participants).toMatchObject([
      {
        peakDelta: 4 + party.config.bossPeakGain,
        vigorDelta: 2,
        goldGranted: 7,
      },
      {
        peakDelta: 4 + party.config.bossPeakGain,
        vigorDelta: 2,
        goldGranted: 0,
      },
    ])
    expect(party.members.map(({ player }) => player.gold)).toEqual([7, 0])
    expect(party.eventDecks[0]).toMatchObject({ cards: [], discard: [] })
  })

  it('REQ-189 divide ouro e pausa o rodízio até o humano resolver a carta', () => {
    const loot = ['first', 'second', 'third'].map((id) =>
      makeItemCard({ id: 'fixture.' + id })
    )
    const battle = makeCombatEventCard({
      enemies: [target],
      badOutcome: { text: '', steps: [] },
      goodOutcome: {
        text: '',
        steps: [
          {
            type: 'effect',
            effect: makeEffect({
              cost: [],
              activation: [{ kind: 'gainGold', amount: 7 }],
            }),
          },
          { type: 'drawRewards', count: 3 },
        ],
      },
    })
    const filler = Array.from({ length: 10 }, (_, i) =>
      makeItemCard({ id: 'fixture.filler-' + i })
    )
    const human = combatMember('human', 'human', 8, {
      gold: 0,
      inventory: filler.map(({ id }) => ({ cardId: id, quantity: 1 })),
    })
    const initiator = combatMember('initiator', 'aiHelper', 9, {
      gold: 0,
      automaticEventEscape: true,
    })
    const helper = combatMember('helper', 'aiHelper', 8, { gold: 0 })
    const catalog = new Map(cards).set(battle.id, battle)
    for (const item of [...loot, ...filler]) catalog.set(item.id, item)
    const members = [initiator, human, helper]
    const setup = encounter(
      members,
      initiator,
      members,
      battle,
      3,
      catalog,
      loot.map(({ id }) => id)
    )
    const { party, combatId } = setup
    expect(
      party
        .respondCombatInvite(
          'human',
          combatId,
          party.pendingCombatDecision!.id,
          true,
          catalog,
          now
        )
        .isRight()
    ).toBe(true)
    const order = party.pendingCombatDecision
    if (order?.type === 'order')
      expect(
        party
          .confirmCombatOrder(
            'human',
            combatId,
            order.id,
            order.defaultMemberIds,
            catalog,
            now
          )
          .isRight()
      ).toBe(true)
    expect(combatAction(setup, { type: 'escapeCombat' }).isRight()).toBe(true)
    expect(
      combatAction(setup, {
        type: 'combatAttack',
        targetId: party.combat!.enemies[0].id,
      }).isRight()
    ).toBe(true)
    expect(party.members.map(({ player }) => player.gold)).toEqual([0, 3, 3])
    expect(party.pendingRewards[0]).toMatchObject({
      memberId: 'human',
      cardId: loot[0].id,
      roundRobinPosition: 1,
    })
    expect(party.rewardDecks[0].cards).toEqual([loot[1].id, loot[2].id])
    expect(
      party.combatUpdates.filter(({ type }) => type === 'combatEnded')
    ).toHaveLength(0)
    const first = party.pendingRewards[0].id
    expect(
      party
        .resolveReward(
          {
            type: 'resolveReward',
            rewardId: first,
            choice: 'keep',
            discard: [{ cardId: filler[0].id, copies: 1 }],
          },
          catalog,
          now,
          sequentialIds()
        )
        .isRight()
    ).toBe(true)
    expect(party.members[2].player.inventory).toEqual([
      { cardId: loot[1].id, quantity: 1 },
    ])
    expect(party.pendingRewards[0]).toMatchObject({
      memberId: 'human',
      cardId: loot[2].id,
      roundRobinPosition: 1,
    })
    expect(
      party
        .resolveReward(
          {
            type: 'resolveReward',
            rewardId: party.pendingRewards[0].id,
            choice: 'leave',
          },
          catalog,
          now,
          undefined
        )
        .isRight()
    ).toBe(true)
    expect(
      party.lastCombatResult?.participants?.map(
        ({ rewardIds }) => rewardIds.length
      )
    ).toEqual([0, 2, 1])
    expect(
      party.combatUpdates.filter(({ type }) => type === 'combatEnded')
    ).toHaveLength(1)
  })

  it.each([true, false])(
    'REQ-189 preserva vitória por Reflexão com elenco solo ou grupo (%s)',
    (group) => {
      const battle = makeCombatEventCard({
        enemies: [
          { ...target, modifiers: { ...target.modifiers, reflection: 1 } },
        ],
        goodOutcome: {
          text: '',
          steps: [
            {
              type: 'effect',
              effect: makeEffect({
                cost: [],
                activation: [{ kind: 'gainGold', amount: 7 }],
              }),
            },
          ],
        },
        badOutcome: { text: '', steps: [] },
      })
      const human = combatMember('human', 'human', 8, { health: 1, gold: 0 })
      const ai = combatMember('ai', 'aiHelper', 9, {
        automaticEventEscape: true,
        gold: 0,
      })
      const setup = encounter([human, ai], human, [human, ai], battle)
      recruit(setup, ...(group ? ['ai'] : []))
      if (group)
        expect(combatAction(setup, { type: 'escapeCombat' }).isRight()).toBe(
          true
        )
      expect(
        combatAction(setup, {
          type: 'combatAttack',
          targetId: setup.party.combat!.enemies[0].id,
        }).isRight()
      ).toBe(true)
      expect(setup.party.lastCombatResult).toMatchObject({
        resolution: 'victory',
        playerDown: true,
      })
      expect(setup.party.members[0].player.gold).toBe(group ? 0 : 7)
      if (group)
        expect(setup.party.lastCombatResult?.participants?.[0]).toMatchObject({
          condition: 'knockedOut',
          goldGranted: 0,
          respawned: true,
          skipsNextTurn: true,
        })
    }
  )

  it.each(['victory', 'escaped', 'defeat'] as const)(
    'REQ-189 registra o resultado %s na etapa do dono da missão',
    (resolution) => {
      const enemy = {
        ...target,
        modifiers: {
          ...target.modifiers,
          attack: 60,
          accuracy: 100,
          celerity: 0,
        },
      }
      const quest: TZoneQuestCard = {
        type: 'zoneQuest',
        id: 'fixture.group-quest',
        collectionId: 'fixture',
        title: 'Combate',
        summary: '',
        rewards: [],
        stages: [
          {
            type: 'combatEvent',
            location: { type: 'zoneType', zoneType: zone.zoneType },
            text: '',
            combat: {
              enemies: [enemy],
              noEscape: false,
              goodOutcome: { text: '', steps: [] },
              badOutcome: { text: '', steps: [] },
            },
          },
        ],
      }
      const questState = {
        questId: 'quest',
        questCardId: quest.id,
        originZoneId: zone.id,
        stageIndex: 0,
      }
      const human = combatMember('human', 'human', 9, {
        automaticEventEscape: true,
        openZoneQuests: [questState],
      })
      const ai = combatMember('ai', 'aiHelper', 8, {
        automaticEventEscape: true,
        openZoneQuests: [{ ...questState, status: 'inProgress' }],
      })
      const party = makeParty({
        members: [human, ai],
        hostMemberId: human.id,
        turnOrder: [human.id, ai.id],
        turn: { memberId: human.id, round: 2, actionPoints: 1 },
      })
      const catalog = new Map(cards).set(quest.id, quest)
      expect(
        party
          .takeZoneQuestAction(
            { type: 'continueQuest', questId: 'quest' },
            catalog,
            now,
            sequentialIds(),
            null
          )
          .isRight()
      ).toBe(true)
      const setup = {
        party,
        combatId: party.pendingCombatDecision!.combatId,
        catalog,
      }
      recruit(setup, 'ai')
      expect(combatAction(setup, { type: 'escapeCombat' }).isRight()).toBe(true)
      const turn = party.combat!.turn
      const action =
        resolution === 'victory'
          ? {
              type: 'combatAttack' as const,
              targetId: party.combat!.enemies[0].id,
            }
          : {
              type:
                resolution === 'escaped'
                  ? ('escapeCombat' as const)
                  : ('endCombatTurn' as const),
            }
      expect(combatAction(setup, action).isRight()).toBe(true)
      expect(party.lastCombatResult?.resolution).toBe(resolution)
      expect(party.members[0].player.openZoneQuests?.[0].status).toBe(
        resolution === 'victory' ? 'completed' : 'ready'
      )
      expect(party.members[1].player.openZoneQuests?.[0].status).toBe(
        'inProgress'
      )
      expect(party.questAttempt).toBeUndefined()
      expect(
        party
          .takeCombatAction(
            { ...action, combatId: setup.combatId, turnId: turn.id },
            catalog,
            now
          )
          .isLeft()
      ).toBe(true)
    }
  )

  it('REQ-190 concede o Pico de Chefe ao sobrevivente após a fuga do iniciador', () => {
    const human = combatMember('human', 'human', 9, {
      automaticEventEscape: true,
    })
    const ai = combatMember('ai', 'aiHelper', 8, { vigor: 0 })
    const dimension = makeDimensionCard({
      completion: {
        zoneTitle: zone.title,
        requirement: [],
        grandPrize: { cards: [], gold: 5 },
        finalBoss: { ...card, noEscape: false, enemies: [target] },
      },
    })
    const party = makeParty({
      members: [human, ai],
      hostMemberId: human.id,
      turnOrder: [human.id, ai.id],
      turn: { memberId: human.id, round: 2, actionPoints: 1 },
    })
    const catalog = new Map(cards).set(dimension.id, dimension)
    expect(
      party
        .completeDimension(zone, dimension, catalog, now, sequentialIds())
        .isRight()
    ).toBe(true)
    const setup = {
      party,
      combatId: party.pendingCombatDecision!.combatId,
      catalog,
    }
    recruit(setup, 'ai')
    expect(combatAction(setup, { type: 'escapeCombat' }).isRight()).toBe(true)
    expect(
      combatAction(setup, {
        type: 'combatAttack',
        targetId: party.combat!.enemies[0].id,
      }).isRight()
    ).toBe(true)
    expect(party.lastCombatResult).toMatchObject({
      finalBoss: true,
      resolution: 'victory',
      participants: [
        { condition: 'escaped' },
        {
          condition: 'standing',
          peakDelta: party.config.bossPeakGain,
          vigorDelta: 0,
        },
      ],
    })
  })
})

describe('REQ-287 — alvo dos inimigos no combate em grupo', () => {
  const ability = (
    override: Partial<TExecutableAbility>
  ): TExecutableAbility => ({
    id: 'sweep',
    name: 'Varredura',
    text: '',
    form: 'area',
    target: 'allOpponents',
    element: null,
    cost: [],
    power: 9,
    effects: [],
    cooldown: 0,
    timing: 'combat',
    classRestriction: [],
    usesPerTurn: 1,
    duration: null,
    channel: null,
    ...override,
  })
  const ambush = (override: Parameters<typeof makeEnemy>[0]) =>
    makeCombatEventCard({
      enemies: [
        makeEnemy({
          health: 50,
          ...override,
          modifiers: {
            ...makeEnemy().modifiers,
            attack: 6,
            celerity: 10,
            accuracy: 500,
            ...override?.modifiers,
          },
        }),
      ],
      goodOutcome: { text: '', steps: [] },
      badOutcome: { text: '', steps: [] },
    })
  const attacks = ({ party }: ReturnType<typeof encounter>) =>
    party.combatUpdates.flatMap((update) =>
      update.type === 'combatDamageResolved' && update.source === 'attack'
        ? [update.targetId]
        : []
    )

  it('REQ-287: a área não troca o alvo já escolhido no turno', () => {
    // Menor vida antes da área: human (20 < 21). Depois dela, o ajudante sem
    // Defesa fica com menos vida, mas o ataque básico segue no human.
    const base = makePlayerState().modifiers
    const human = combatMember('human', 'human', 9, { health: 20 })
    const helper = combatMember('ai', 'aiHelper', 8, {
      health: 21,
      modifiers: { ...base, celerity: 8, defense: 0 },
    })
    const trial = ambush({ behavior: 'hunter', abilities: [ability({})] })
    const setup = encounter([human, helper], human, [human, helper], trial)
    recruit(setup, 'ai')

    const afterArea = setup.party.combatUpdates.flatMap((update) =>
      update.type === 'combatDamageResolved' && update.source === 'ability'
        ? [update.targetHealth]
        : []
    )
    expect(afterArea[1]).toBeLessThan(afterArea[0])
    expect(attacks(setup)).toEqual(['human'])
  })

  const staff = (override: Partial<TExecutableAbility> = {}) =>
    makeEquipmentCard({
      id: 'fixture.staff',
      modifiers: [],
      abilities: [
        ability({
          id: 'mend',
          form: 'targeted',
          target: 'ally',
          power: null,
          cost: [{ kind: 'spendVigor', amount: 999 }],
          effects: [
            makeEffect({
              cost: [],
              activation: [{ kind: 'heal', amount: 5 }],
            }),
          ],
          ...override,
        }),
      ],
    })

  it.each([
    ['com cura em aliado, mesmo sem poder pagar', staff(), false, 'ai'],
    [
      'com buff em aliado',
      staff({
        effects: [
          makeEffect({
            cost: [],
            activation: [
              {
                kind: 'modifierPercent',
                changes: [{ modifier: 'attack', percent: 10 }],
              },
            ],
            duration: { kind: 'forCombatCycles', cycles: 1 },
            mark: 'buff',
          }),
        ],
      }),
      false,
      'ai',
    ],
    ['com cura só em si', staff({ target: 'self' }), false, 'human'],
    ['fora de combate', staff({ timing: 'outsideCombat' }), false, 'human'],
    ['com habilidades anuladas', staff(), true, 'human'],
  ])('REQ-287: healer %s', (_case, equipment, silenced, expected) => {
    const human = combatMember('human', 'human', 9)
    const helper = combatMember('ai', 'aiHelper', 8, {
      equipment: { ...makePlayerState().equipment, weapon: equipment.id },
      ...(silenced && {
        statuses: [
          {
            statusId: 'silence',
            sourceCardId: 'fixture.silence',
            effectIndex: 0,
            text: '',
            mark: 'debuff',
            duration: { kind: 'infinite' },
            remaining: null,
            activation: [{ kind: 'nullifyAbilities', slots: [], tags: [] }],
          },
        ],
      }),
    })
    const trial = ambush({ combatRules: { targetPriority: ['healer'] } })
    const setup = encounter(
      [human, helper],
      human,
      [human, helper],
      trial,
      undefined,
      new Map(cards).set(trial.id, trial).set(equipment.id, equipment)
    )
    recruit(setup, 'ai')
    expect(attacks(setup)).toEqual([expected])
  })

  it.each([
    [false, 'human'],
    [true, 'ai'],
  ])('REQ-287: healer em recarga (%s) → alvo %s', (used, expected) => {
    const equipment = staff({ cost: [], cooldown: 3 })
    const human = combatMember('human', 'human', 20, {
      equipment: { ...makePlayerState().equipment, weapon: equipment.id },
    })
    const helper = combatMember('ai', 'aiHelper', 8, {
      health: 15,
      modifiers: { ...makePlayerState().modifiers, celerity: 8, defense: 0 },
    })
    const trial = ambush({
      combatRules: { targetPriority: ['healer', 'lowestDefense'] },
    })
    const setup = encounter(
      [human, helper],
      human,
      [human, helper],
      trial,
      undefined,
      new Map(cards).set(trial.id, trial).set(equipment.id, equipment)
    )
    recruit(setup, 'ai')
    const { party, combatId, catalog } = setup
    if (used)
      expect(
        party
          .takeCombatAction(
            {
              type: 'useAbility',
              combatId,
              turnId: party.combat!.turn.id,
              equipmentSlot: 'weapon',
              abilityId: 'mend',
              targetId: 'ai',
            },
            catalog,
            now
          )
          .isRight()
      ).toBe(true)
    expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(true)
    expect(attacks(setup)).toEqual([expected])
  })
})

describe('REQ-291 — ataque anunciado no combate em grupo', () => {
  const slam: TExecutableAbility = {
    id: 'slam',
    name: 'Golpe anunciado',
    text: '',
    form: 'targeted',
    target: 'opponent',
    element: null,
    cost: [],
    power: 9,
    effects: [],
    cooldown: 0,
    timing: 'combat',
    classRestriction: [],
    usesPerTurn: 1,
    duration: null,
    channel: null,
    telegraphed: true,
  }
  const low = makePlayerState().modifiers
  const start = (
    ability: TExecutableAbility = slam,
    human: Partial<TPlayerState> = {},
    ai: Partial<TPlayerState> = {}
  ) => {
    const members = [
      combatMember('human', 'human', 9, human),
      combatMember('ai', 'aiHelper', 8, ai),
    ]
    const trial = makeCombatEventCard({
      enemies: [
        makeEnemy({
          health: 500,
          behavior: 'hunter',
          abilities: [ability],
          modifiers: {
            ...makeEnemy().modifiers,
            attack: 6,
            accuracy: 500,
            celerity: 10,
          },
        }),
      ],
      goodOutcome: { text: '', steps: [] },
      badOutcome: { text: '', steps: [] },
    })
    const setup = encounter(members, members[0], members, trial)
    recruit(setup, 'ai')
    return setup
  }
  const boss = ({ party }: ReturnType<typeof encounter>) =>
    party.combat!.enemies[0]
  /** Tira o membro do combate, como numa fuga, sem gastar o turno dele. */
  const leave = ({ party }: ReturnType<typeof encounter>, memberId: string) => {
    const entry = party
      .combatSnapshot()
      .combat!.group!.participants.find((one) => one.memberId === memberId)!
    entry.condition = 'escaped'
  }
  /** Transições do turno do chefe que vem depois dos turnos dos jogadores. */
  const nextBossTurn = (
    setup: ReturnType<typeof encounter>,
    first: Parameters<typeof combatAction>[1] = { type: 'endCombatTurn' }
  ) => {
    setup.party.clearCombatUpdates()
    expect(combatAction(setup, first).isRight()).toBe(true)
    while (setup.party.combat && setup.party.combat.cycle === 1)
      expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(
        true
      )
    return setup.party.combatUpdates.flatMap((update) => {
      if (update.type === 'combatDamageResolved')
        return [`${update.source}:${update.targetId}`]
      if (update.type === 'combatAnnouncementCanceled') return [update.reason]
      return update.type === 'combatAbilityUsed' ? [update.abilityId] : []
    })
  }

  it('REQ-291: executa no alvo anunciado e o ataque básico segue o perfil', () => {
    // Anuncia no human (20 < 21); depois do ataque básico ele tem menos vida.
    const setup = start(
      slam,
      { health: 25, modifiers: { ...low, celerity: 9, defense: 0 } },
      { health: 26, modifiers: { ...low, celerity: 8, defense: 0 } }
    )
    expect(boss(setup).announcement).toEqual({
      abilityId: 'slam',
      targetIds: ['human'],
    })
    // O ajudante passa a ser o de menor vida: o perfil agora escolheria ele.
    const ai = setup.party.members[1]
    ;(ai.player as { health: number }).health = 7
    expect(nextBossTurn(setup)).toEqual(['slam', 'ability:human', 'attack:ai'])
    expect(boss(setup).announcement).toBeNull()
  })

  it('REQ-291: Área anuncia todos os de pé e atinge só os que continuam de pé', () => {
    const setup = start({ ...slam, form: 'area', target: 'allOpponents' })
    expect(boss(setup).announcement?.targetIds).toEqual(['human', 'ai'])
    leave(setup, 'ai')
    expect(nextBossTurn(setup)).toEqual([
      'slam',
      'ability:human',
      'attack:human',
    ])
    expect(
      setup.party.combatUpdates.find(({ type }) => type === 'combatAbilityUsed')
    ).toMatchObject({ targetIds: ['human'] })
  })

  it('REQ-313: a Área em grupo traz os jogadores de pé que ela atinge', () => {
    const setup = start({
      ...slam,
      form: 'area',
      target: 'allOpponents',
      telegraphed: false,
    })
    setup.party.clearCombatUpdates()
    while (
      !setup.party.combatUpdates.some(
        ({ type }) => type === 'combatAbilityUsed'
      )
    )
      expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(
        true
      )

    const used = setup.party.combatUpdates.find(
      ({ type }) => type === 'combatAbilityUsed'
    )
    const struck = setup.party.combatUpdates.flatMap((update) =>
      update.type === 'combatDamageResolved' && update.source === 'ability'
        ? [update.targetId]
        : []
    )
    expect(used).toMatchObject({ targetIds: struck })
    expect([...struck].sort()).toEqual(['ai', 'human'])
  })

  it('REQ-291 (cenário 8): o alvo anunciado saiu → noTarget, sem trocar de alvo', () => {
    const setup = start(slam, { health: 15 })
    expect(boss(setup).announcement?.targetIds).toEqual(['human'])
    expect(combatAction(setup, { type: 'endCombatTurn' }).isRight()).toBe(true)
    leave(setup, 'human')
    // Numa vez automática, as mesmas transições vão para `domainEvents` (FEAT-21).
    const events: Parameters<typeof setup.party.recordAutomaticTurn>[0] = []
    setup.party.recordAutomaticTurn(events)
    expect(nextBossTurn(setup)).toEqual(['noTarget', 'attack:ai'])
    expect(events).toContainEqual({
      type: 'combatUpdated',
      payload: {
        update: expect.objectContaining({
          type: 'combatAnnouncementCanceled',
          reason: 'noTarget',
        }),
        combatUpdateIndex: expect.any(Number),
      },
    })
  })
})
