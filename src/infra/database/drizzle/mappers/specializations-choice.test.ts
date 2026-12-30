import { describe, expect, it } from 'vitest'

import {
  ELEMENTS,
  type TElement,
} from '@/domain/catalog/enterprise/value-objects/card'

import { makeEffect } from '../../../../../test/factories/make-card'
import {
  ability,
  activated,
  caster,
  damages,
  granted,
  me,
  setup,
  spec,
} from '../../../../../test/factories/make-specialization-game'

// FEAT-60, lote 4: janela de escolha única e Elemental (REQ-377 a REQ-379).

const elemental = spec('elemental', 'Elemental', [
  makeEffect({
    text: 'Escolha o elemento da sua próxima habilidade.',
    cost: [],
    activation: [{ kind: 'chooseNextAbilityElement' }],
    duration: { kind: 'untilNextCombatEnd' },
    mark: 'buff',
    limit: { uses: 1, per: 'combat' },
  }),
])
/** Fogo tem vantagem contra Gelo: 18 × 1,25 = 22. */
const base = (deckLockMet = true) =>
  setup({
    specializations: [elemental],
    deckLockMet,
    player: caster(),
    weapon: { abilities: [ability({ power: 10, usesPerTurn: 5 })] },
    enemy: { element: 'frost' },
  })
type TGame = ReturnType<typeof base>

const open = (game: TGame) =>
  game.accept({
    type: 'activateCombatEffect',
    ...game.turn(),
    effectId: game.effectId(),
  })
const choice = (game: TGame) => game.party().effectChoice!
const choose = (game: TGame, element: TElement) =>
  game.accept({
    type: 'resolveEffectChoice',
    choiceId: choice(game).choiceId,
    decision: 'choose',
    optionIds: [element],
  })

describe('REQ-377 e REQ-378: Elemental', () => {
  it('REQ-378: aparece nos efeitos do combate, sem custo nem carta', async () => {
    const game = base()
    await game.start()

    expect(game.combat().effects).toEqual([
      {
        effectId: expect.any(String),
        text: 'Escolha o elemento da sua próxima habilidade.',
        origin: {
          type: 'specialization',
          classId: 'warrior',
          specializationId: 'elemental',
          effectIndex: 0,
        },
        vigorCost: 0,
        paymentCosts: [],
        targetIds: [],
      },
    ])
  })

  it('REQ-377: ativar abre a janela com os 17 elementos', async () => {
    const game = base()
    await game.start()
    const updates = await open(game)

    expect(activated(updates)).toEqual([])
    expect(choice(game)).toEqual({
      choiceId: expect.any(String),
      memberId: me,
      origin: {
        type: 'specialization',
        classId: 'warrior',
        specializationId: 'elemental',
        effectIndex: 0,
      },
      text: 'Escolha o elemento da sua próxima habilidade.',
      options: ELEMENTS.map((element) => ({
        optionId: element,
        type: 'element',
        element,
      })),
      min: 1,
      max: 1,
      ordered: false,
      canDecline: true,
    })
    expect(game.view().availableActions).toEqual(['resolveEffectChoice'])
  })

  it('REQ-378: escolher vale só na próxima habilidade', async () => {
    const game = base()
    await game.start()
    await open(game)
    const updates = await choose(game, 'fire')

    expect(game.party().effectChoice).toBeNull()
    expect(activated(updates)).toEqual([
      expect.objectContaining({ cardId: null, actorId: me, targetIds: [me] }),
    ])
    expect(damages(await game.useAbility('strike', 0))).toEqual([22])
    expect(damages(await game.useAbility('strike', 0))).toEqual([18])
  })

  it('REQ-378: uma vez por combate, com o motivo depois', async () => {
    const game = base()
    await game.start()
    await open(game)
    await choose(game, 'fire')

    for (const turn of [1, 2]) {
      expect(game.combat().effects, `turno ${turn}`).toEqual([])
      expect(game.combat().unavailableOptions).toContainEqual(
        expect.objectContaining({
          type: 'effect',
          targetId: null,
          reasonText: 'Já usado neste combate.',
        })
      )
      await game.endTurn()
    }
  })

  it('REQ-378: recusar não gasta o uso', async () => {
    const game = base()
    await game.start()
    await open(game)
    const updates = await game.accept({
      type: 'resolveEffectChoice',
      choiceId: choice(game).choiceId,
      decision: 'decline',
    })

    expect(updates).toEqual([])
    expect(game.party().effectChoice).toBeNull()
    expect(game.player().statuses).toEqual([])
    expect(game.combat().effects).toHaveLength(1)
  })

  it('REQ-377: com a janela aberta, as outras ações são recusadas', async () => {
    const game = base()
    await game.start()
    await open(game)

    for (const action of [
      game.attack(),
      game.useAbility('strike', 0),
      game.endTurn(),
      game.accept({ type: 'endTurn' }),
      game.accept({ type: 'saveRespawnPoint' }),
    ])
      await expect(action).rejects.toThrow('"reason":"choicePending"')
    expect(() => game.boostPreview()).toThrow('choicePending')
  })

  it.each([
    [{ choiceId: 'antiga' }, 'staleEffectChoice'],
    [{ optionIds: [] }, 'effectChoiceInvalid'],
    [{ optionIds: ['fire', 'frost'] }, 'effectChoiceInvalid'],
    [{ optionIds: ['fire', 'fire'] }, 'effectChoiceInvalid'],
    [{ optionIds: ['light'] }, 'effectChoiceInvalid'],
  ])('REQ-377: %j → %s, sem mudar nada', async (override, reason) => {
    const game = base()
    await game.start()
    await open(game)
    const before = choice(game)

    await expect(
      game.accept({
        type: 'resolveEffectChoice',
        choiceId: before.choiceId,
        decision: 'choose',
        optionIds: ['fire'],
        ...override,
      })
    ).rejects.toThrow(`"reason":"${reason}"`)
    expect(choice(game)).toEqual(before)
  })

  it('REQ-377: sem janela, a resposta é antiga', async () => {
    const game = base()
    await game.start()
    await expect(
      game.accept({
        type: 'resolveEffectChoice',
        choiceId: 'antiga',
        decision: 'decline',
      })
    ).rejects.toThrow('"reason":"staleEffectChoice"')
  })

  it.each([
    [{ decision: 'choose' }, 'optionIds'],
    [{ decision: 'choose', optionIds: [1] }, 'optionIds.0'],
    [{ decision: 'talvez' }, 'decision'],
    [{ decision: 'decline', optionIds: [] }, 'optionIds'],
  ])('REQ-377: corpo %j → ACTION_INVALID em %s', async (body, field) => {
    const game = base()
    await game.start()
    await open(game)
    await expect(
      game.accept({
        type: 'resolveEffectChoice',
        choiceId: choice(game).choiceId,
        ...body,
      })
    ).rejects.toThrow(`"field":"${field}"`)
  })

  it('REQ-377: a janela e o uso resistem a reabrir', async () => {
    const game = base()
    await game.start()
    await open(game)
    const before = choice(game)
    game.reopen()
    expect(choice(game)).toEqual(before)

    await choose(game, 'fire')
    game.reopen()
    expect(damages(await game.useAbility('strike', 0))).toEqual([22])
    expect(game.combat().effects).toEqual([])
  })

  it('REQ-378: sem a trava, não aparece', async () => {
    const game = base(false)
    await game.start()
    expect(game.combat().effects).toEqual([])
    expect(
      game.combat().unavailableOptions.some(({ type }) => type === 'effect')
    ).toBe(false)
  })

  it('REQ-378: o status não usado acaba com o combate', async () => {
    const game = setup({
      specializations: [elemental],
      player: caster(),
      enemy: { health: 1 },
    })
    await game.start()
    await open(game)
    await choose(game, 'fire')
    expect(game.player().statuses).toHaveLength(1)
    await game.attack()
    expect(game.party().combatSnapshot().combat).toBeFalsy()
    expect(game.player().statuses).toEqual([])
  })
})

describe('REQ-379: o ajudante Elemental', () => {
  const helped = async (element: TElement | null) => {
    const game = setup({
      specializations: [elemental],
      player: { ...caster(), specializations: [] },
      weapon: { abilities: [ability({ power: 10 })] },
      enemy: { element, combatRules: { targetPriority: ['lowestHealth'] } },
    })
    await game.start()
    const { equipment } = game.player()
    game.joinAllies({
      ...caster(),
      equipment: { ...equipment, weapon: 'fixture.sword' },
      specializations: [granted('elemental')],
    })
    // O ajudante joga logo depois, na mesma resposta.
    return { game, updates: await game.endTurn() }
  }

  it('REQ-379: escolhe um elemento com vantagem e não deixa a janela aberta', async () => {
    const { game, updates } = await helped('frost')
    expect(activated(updates)).toHaveLength(1)
    expect(game.party().effectChoice).toBeNull()
    expect(updates).toContainEqual(
      expect.objectContaining({
        type: 'combatDamageResolved',
        actorId: 'ally-1',
        source: 'ability',
        damage: 22,
      })
    )
  })

  it('REQ-379: contra um inimigo sem elemento, não usa', async () => {
    const { updates } = await helped(null)
    expect(activated(updates)).toEqual([])
  })
})
