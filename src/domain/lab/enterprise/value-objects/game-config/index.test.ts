import { describe, expect, it } from 'vitest'

import { GAME_CONFIG_DEFAULTS, GAME_CONFIG_LIMITS } from './defaults'
import { GameConfig } from '.'

describe('GameConfig', () => {
  it('REQ-04: padrões do Apêndice A (D-11)', () => {
    expect(GAME_CONFIG_DEFAULTS).toMatchObject({
      minPlayers: 1,
      maxPlayers: 6,
      actionPointsPerTurn: 3,
      initialPeak: 10,
      initialVigor: 10,
      baseHealth: 20,
      initialGold: 10,
      initialHandSize: 7,
      minDeckSize: 60,
      lockOneEssential: 18,
      lockTwoEssentials: 10,
      mapMaxAttempts: 1000,
      defaultAttack: 5,
      defaultDefense: 3,
      defaultAccuracy: 50,
      defaultEvasion: 20,
      defaultCelerity: 10,
      defaultPiercing: 0,
      defaultReflection: 0,
      maxCopiesPerCard: 4,
      tcgFolderCapacity: 30,
      recoverHealthPercent: 15,
      recoverVigorPercent: 5,
      recoverHandSize: 7,
      inventoryCapacity: 10,
      purseCapacity: 300,
      vaultCapacity: 30,
      vaultDeckSlots: 10,
      vaultGoldCapacity: 2000,
      escapeVigorPercent: 20,
      reserveDeck: [{ type: 'gold', amount: 1, weight: 1 }],
    })
    expect(GameConfig.withDefaults().values).toEqual(GAME_CONFIG_DEFAULTS)
  })

  it('REQ-308: maxCombatCycles tem padrão 40 e faixa de 1 a 100', () => {
    expect(GAME_CONFIG_DEFAULTS.maxCombatCycles).toBe(40)
    expect(GAME_CONFIG_LIMITS.maxCombatCycles).toEqual({ min: 1, max: 100 })
  })

  it('REQ-80: vaultCapacity, vaultDeckSlots e vaultGoldCapacity com padrão e limites de D-89', () => {
    expect(GAME_CONFIG_DEFAULTS).toMatchObject({
      vaultCapacity: 30,
      vaultDeckSlots: 10,
      vaultGoldCapacity: 2000,
      escapeVigorPercent: 20,
      reserveDeck: [{ type: 'gold', amount: 1, weight: 1 }],
    })
    expect(GAME_CONFIG_LIMITS).toMatchObject({
      vaultCapacity: { min: 0, max: 1000 },
      vaultDeckSlots: { min: 1, max: 100 },
      vaultGoldCapacity: { min: 0, max: 10000000 },
    })

    const ok = GameConfig.withDefaults().applyPatch({ vaultGoldCapacity: 5000 })
    expect(ok.isRight() && ok.value.values.vaultGoldCapacity).toBe(5000)

    const bad = GameConfig.withDefaults().applyPatch({ vaultDeckSlots: 0 })
    expect(bad.isLeft() && bad.value).toEqual([
      { field: 'vaultDeckSlots', reason: 'outOfRange' },
    ])
  })

  it('REQ-29: chaves novas com os limites de D-41', () => {
    expect(GAME_CONFIG_LIMITS).toMatchObject({
      minDeckSize: { min: 1, max: 200 },
      lockOneEssential: { min: 0, max: 200 },
      lockTwoEssentials: { min: 0, max: 200 },
      mapMaxAttempts: { min: 1, max: 100000 },
      defaultAttack: { min: 0, max: 1000 },
      defaultDefense: { min: 0, max: 1000 },
      defaultAccuracy: { min: 0, max: 1000 },
      defaultEvasion: { min: 0, max: 1000 },
      defaultCelerity: { min: 0, max: 1000 },
      defaultPiercing: { min: 0, max: 1000 },
      defaultReflection: { min: 0, max: 1000 },
    })
  })

  it('REQ-29: as chaves novas aceitam ajuste e respeitam o limite (REQ-05, REQ-06)', () => {
    const ok = GameConfig.withDefaults().applyPatch({ minDeckSize: 40 })
    expect(ok.isRight() && ok.value.values.minDeckSize).toBe(40)

    const bad = GameConfig.withDefaults().applyPatch({ mapMaxAttempts: 0 })
    expect(bad.isLeft() && bad.value).toEqual([
      { field: 'mapMaxAttempts', reason: 'outOfRange' },
    ])
  })

  it('REQ-60: chaves do deck com padrões e limites (D-67)', () => {
    expect(GAME_CONFIG_DEFAULTS).toMatchObject({
      maxCopiesPerCard: 4,
      tcgFolderCapacity: 30,
      recoverHealthPercent: 15,
      recoverVigorPercent: 5,
      recoverHandSize: 7,
    })
    expect(GAME_CONFIG_LIMITS).toMatchObject({
      maxCopiesPerCard: { min: 1, max: 200 },
      tcgFolderCapacity: { min: 0, max: 1000 },
      recoverHealthPercent: { min: 0, max: 100 },
      recoverVigorPercent: { min: 0, max: 100 },
      recoverHandSize: { min: 0, max: 200 },
    })
  })

  it('REQ-69: inventoryCapacity e purseCapacity com padrão e limites de D-73', () => {
    expect(GAME_CONFIG_DEFAULTS).toMatchObject({
      inventoryCapacity: 10,
      purseCapacity: 300,
    })
    expect(GAME_CONFIG_LIMITS).toMatchObject({
      inventoryCapacity: { min: 0, max: 100 },
      purseCapacity: { min: 0, max: 1000000 },
    })

    const ok = GameConfig.withDefaults().applyPatch({ purseCapacity: 500 })
    expect(ok.isRight() && ok.value.values.purseCapacity).toBe(500)

    const bad = GameConfig.withDefaults().applyPatch({ inventoryCapacity: 101 })
    expect(bad.isLeft() && bad.value).toEqual([
      { field: 'inventoryCapacity', reason: 'outOfRange' },
    ])
  })

  it('REQ-60: as chaves do deck aceitam ajuste e respeitam o limite (REQ-05, REQ-06)', () => {
    const ok = GameConfig.withDefaults().applyPatch({ recoverHandSize: 10 })
    expect(ok.isRight() && ok.value.values.recoverHandSize).toBe(10)

    const bad = GameConfig.withDefaults().applyPatch({ maxCopiesPerCard: 0 })
    expect(bad.isLeft() && bad.value).toEqual([
      { field: 'maxCopiesPerCard', reason: 'outOfRange' },
    ])
  })

  it('REQ-04: limites inclusivos de cada chave (D-12)', () => {
    expect(GAME_CONFIG_LIMITS).toMatchObject({
      minPlayers: { min: 1, max: 6 },
      maxPlayers: { min: 1, max: 6 },
      actionPointsPerTurn: { min: 1, max: 10 },
      initialPeak: { min: 1, max: 1000 },
      initialVigor: { min: 0, max: 1000 },
      baseHealth: { min: 1, max: 1000 },
      initialGold: { min: 0, max: 100000 },
      initialHandSize: { min: 0, max: 60 },
    })
  })

  it('REQ-05: aplica um ajuste parcial e mantém as demais chaves', () => {
    const result = GameConfig.withDefaults().applyPatch({
      actionPointsPerTurn: 4,
    })

    expect(result.isRight()).toBe(true)
    if (result.isRight()) {
      expect(result.value.values).toEqual({
        ...GAME_CONFIG_DEFAULTS,
        actionPointsPerTurn: 4,
      })
    }
  })

  it('REQ-05: ajuste parcial parte da configuração atual, não dos padrões', () => {
    const current = GameConfig.create({
      ...GAME_CONFIG_DEFAULTS,
      initialGold: 50,
    })

    const result = current.applyPatch({ baseHealth: 30 })

    expect(result.isRight() && result.value.values).toEqual({
      ...GAME_CONFIG_DEFAULTS,
      initialGold: 50,
      baseHealth: 30,
    })
  })

  it('REQ-130: inicializa os cinco ajustes de nocaute com os padrões', () => {
    expect(GameConfig.withDefaults().values).toMatchObject({
      knockoutHealthPercent: 10,
      knockoutPeakLossPercent: 10,
      knockoutVigorCapPercent: 50,
      soloKnockoutGoldLossPercent: 10,
      soloKnockoutWaitRounds: 1,
    })
  })

  it('REQ-130: aceita espera zero e os extremos dos percentuais', () => {
    const patch = {
      knockoutHealthPercent: 100,
      knockoutPeakLossPercent: 0,
      knockoutVigorCapPercent: 100,
      soloKnockoutGoldLossPercent: 0,
      soloKnockoutWaitRounds: 0,
    }
    const result = GameConfig.withDefaults().applyPatch(patch)

    expect(result.isRight() && result.value.values).toMatchObject(patch)
  })

  it('REQ-130: rejeita vida de respawn zero e espera fracionária', () => {
    const current = GameConfig.withDefaults()
    const values = current.values
    const result = current.applyPatch({
      knockoutHealthPercent: 0,
      soloKnockoutWaitRounds: 1.5,
      initialGold: 1,
    })

    expect(result.isLeft() && result.value).toEqual([
      { field: 'knockoutHealthPercent', reason: 'outOfRange' },
      { field: 'soloKnockoutWaitRounds', reason: 'notInteger' },
    ])
    expect(current.values).toEqual(values)
  })

  it('REQ-05: {} é aceito e não muda nada', () => {
    const result = GameConfig.withDefaults().applyPatch({})

    expect(result.isRight() && result.value.values).toEqual(
      GAME_CONFIG_DEFAULTS
    )
  })

  it('REQ-05: aceita os extremos dos limites', () => {
    const result = GameConfig.withDefaults().applyPatch({
      actionPointsPerTurn: 10,
      initialVigor: 0,
      initialGold: 100000,
    })

    expect(result.isRight()).toBe(true)
  })

  it('REQ-05: não altera a configuração original (imutável)', () => {
    const current = GameConfig.withDefaults()

    current.applyPatch({ actionPointsPerTurn: 4 })

    expect(current.values.actionPointsPerTurn).toBe(3)
  })

  it.each([null, [], 'texto', 42, true])(
    'REQ-06: corpo que não é objeto (%j) → invalidBody',
    (input) => {
      const result = GameConfig.withDefaults().applyPatch(input)

      expect(result.isLeft() && result.value).toEqual([
        { field: null, reason: 'invalidBody' },
      ])
    }
  )

  it('REQ-06: fora do limite e chave desconhecida, na ordem do pedido', () => {
    const result = GameConfig.withDefaults().applyPatch({
      actionPointsPerTurn: 0,
      foo: 1,
    })

    expect(result.isLeft() && result.value).toEqual([
      { field: 'actionPointsPerTurn', reason: 'outOfRange' },
      { field: 'foo', reason: 'unknownKey' },
    ])
  })

  it.each([2.5, '4', null, true])(
    'REQ-06: valor não inteiro (%j) → notInteger',
    (value) => {
      const result = GameConfig.withDefaults().applyPatch({
        initialGold: value,
      })

      expect(result.isLeft() && result.value).toEqual([
        { field: 'initialGold', reason: 'notInteger' },
      ])
    }
  )

  it('REQ-06: acima do máximo → outOfRange', () => {
    const result = GameConfig.withDefaults().applyPatch({ maxPlayers: 7 })

    expect(result.isLeft() && result.value).toEqual([
      { field: 'maxPlayers', reason: 'outOfRange' },
    ])
  })

  it('REQ-06: minPlayers > maxPlayers → minAboveMax nas duas chaves', () => {
    const result = GameConfig.withDefaults().applyPatch({
      minPlayers: 5,
      maxPlayers: 3,
    })

    expect(result.isLeft() && result.value).toEqual([
      { field: 'minPlayers', reason: 'minAboveMax' },
      { field: 'maxPlayers', reason: 'minAboveMax' },
    ])
  })

  it('REQ-06: minAboveMax considera a configuração atual', () => {
    const current = GameConfig.create({
      ...GAME_CONFIG_DEFAULTS,
      maxPlayers: 3,
    })

    const result = current.applyPatch({ minPlayers: 4 })

    expect(result.isLeft() && result.value).toEqual([
      { field: 'minPlayers', reason: 'minAboveMax' },
      { field: 'maxPlayers', reason: 'minAboveMax' },
    ])
  })

  it('REQ-06: minAboveMax vem depois dos erros por chave', () => {
    const result = GameConfig.withDefaults().applyPatch({
      minPlayers: 5,
      foo: 1,
      maxPlayers: 3,
    })

    expect(result.isLeft() && result.value).toEqual([
      { field: 'foo', reason: 'unknownKey' },
      { field: 'minPlayers', reason: 'minAboveMax' },
      { field: 'maxPlayers', reason: 'minAboveMax' },
    ])
  })

  it('REQ-137: chances do booster que não somam 1000 → sumMismatch nas cinco', () => {
    const result = GameConfig.withDefaults().applyPatch({
      boosterChanceCommon: 700,
    })
    expect(result.value).toEqual(
      [
        'boosterChanceCommon',
        'boosterChanceUncommon',
        'boosterChanceRare',
        'boosterChanceEpic',
        'boosterChanceLegendary',
      ].map((field) => ({ field, reason: 'sumMismatch' }))
    )
  })

  it('REQ-137: fator mínimo acima do máximo → minAboveMax nas duas chaves', () => {
    expect(
      GameConfig.withDefaults().applyPatch({ marketFactorMinPercent: 130 })
        .value
    ).toEqual([
      { field: 'marketFactorMinPercent', reason: 'minAboveMax' },
      { field: 'marketFactorMaxPercent', reason: 'minAboveMax' },
    ])
    expect(
      GameConfig.withDefaults()
        .applyPatch({
          marketFactorMinPercent: 115,
          marketFactorMaxPercent: 115,
        })
        .isRight()
    ).toBe(true)
  })
})

describe('GameConfig: chaves da FEAT-24 (REQ-196, D-159)', () => {
  it('REQ-196: padrões e limites', () => {
    expect(GAME_CONFIG_DEFAULTS).toMatchObject({
      aiSimulationMaxRuns: 20,
      aiSimulationMaxRounds: 200,
      aiTargetMaxKnockoutsPer100Rounds: 10,
      aiTargetMaxRoundsToComplete: 60,
    })
    expect(GAME_CONFIG_LIMITS).toMatchObject({
      aiSimulationMaxRuns: { min: 1, max: 100 },
      aiSimulationMaxRounds: { min: 1, max: 300 },
      aiTargetMaxKnockoutsPer100Rounds: { min: 0, max: 100 },
      aiTargetMaxRoundsToComplete: { min: 1, max: 1000 },
    })
  })

  it('REQ-196: aceita as bordas', () => {
    const result = GameConfig.withDefaults().applyPatch({
      aiSimulationMaxRuns: 100,
      aiSimulationMaxRounds: 1,
      aiTargetMaxKnockoutsPer100Rounds: 0,
      aiTargetMaxRoundsToComplete: 1000,
    })
    expect(result.isRight()).toBe(true)
  })

  it.each([
    ['aiSimulationMaxRuns', 0, 'outOfRange'],
    ['aiSimulationMaxRuns', 101, 'outOfRange'],
    ['aiSimulationMaxRounds', 301, 'outOfRange'],
    ['aiTargetMaxKnockoutsPer100Rounds', -1, 'outOfRange'],
    ['aiTargetMaxRoundsToComplete', 0, 'outOfRange'],
    ['aiTargetMaxRoundsToComplete', 1.5, 'notInteger'],
  ])('REQ-196: %s = %j → %s, sem salvar', (field, value, reason) => {
    const result = GameConfig.withDefaults().applyPatch({ [field]: value })
    expect(result.value).toEqual([{ field, reason }])
  })
})
