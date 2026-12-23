import { describe, expect, it } from 'vitest'

import {
  makeAttributeCard,
  makeCombatEventCard,
  makeDimensionCard,
  makeEnemy,
  makeRandomEventCard,
  makeZoneCard,
  toCardInput,
} from '../../../test/factories/make-card'

import { ZodCardInputParser } from './zod-card-input-parser'

const parser = new ZodCardInputParser()

describe('ZodCardInputParser (D-46)', () => {
  const legacyAbility = { name: 'Investida', text: 'Avança sobre o alvo.' }
  const ability = {
    ...legacyAbility,
    id: 'charge',
    form: 'targeted',
    element: null,
    cost: [],
    power: 2,
    effects: [],
    cooldown: 0,
    timing: 'combat',
    classRestriction: [],
    usesPerTurn: 1,
    target: 'opponent',
    duration: null,
    channel: null,
  }

  describe('REQ-239 e REQ-240: arrowSides', () => {
    const withoutSides = () => {
      const input = toCardInput(makeZoneCard({ arrowLayout: 'corner' }))
      delete input.arrowSides
      return input
    }

    it('REQ-239: criar e editar exigem arrowSides', () => {
      const result = parser.parse(withoutSides())
      expect(result.isLeft() && result.value).toEqual([
        expect.objectContaining({
          path: 'arrowSides',
          reason: 'invalidFormat',
        }),
      ])
    })

    it('REQ-240: na importação, zona sem arrowSides recebe os lados legados', () => {
      const result = parser.parse(withoutSides(), { legacyArrowSides: true })
      expect(result.isRight() && result.value).toMatchObject({
        arrowSides: ['north', 'east'],
      })
    })

    it('REQ-240: na importação, arrowSides presente fica como veio', () => {
      const input = toCardInput(
        makeZoneCard({ arrowLayout: 'corner', arrowSides: ['south', 'west'] })
      )
      const result = parser.parse(input, { legacyArrowSides: true })
      expect(result.isRight() && result.value).toMatchObject({
        arrowSides: ['south', 'west'],
      })
    })
  })

  it('REQ-261: o inimigo guarda só os ids; habilidade escrita dentro do bloco é campo desconhecido', () => {
    const input = toCardInput(makeCombatEventCard())
    const [enemy] = input.enemies as Record<string, unknown>[]
    const result = parser.parse({
      ...input,
      enemies: [{ ...enemy, abilities: [ability] }],
    })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toEqual(
      expect.arrayContaining([
        { path: 'enemies.0.abilities', reason: 'unknownField' },
      ])
    )
  })

  it('REQ-261: sem abilityIds o inimigo é recusado', () => {
    const input = toCardInput(makeCombatEventCard())
    const [enemy] = input.enemies as Record<string, unknown>[]
    const { abilityIds: _ids, ...withoutIds } = enemy
    void _ids

    const result = parser.parse({ ...input, enemies: [withoutIds] })

    expect(result.isLeft()).toBe(true)
    expect(result.value).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'enemies.0.abilityIds',
          reason: 'invalidFormat',
        }),
      ])
    )
  })

  it('REQ-117/D-109/REQ-261: lê combate executável preservando cópias, abilityIds e regras do bloco', () => {
    const card = makeCombatEventCard()
    const input = {
      ...toCardInput(card),
      escapeThreshold: 0,
      enemies: [
        {
          ...(toCardInput(card).enemies as Record<string, unknown>[])[0],
          count: 2,
          abilityIds: [ability.id],
          combatRules: {
            abilityUsesPerTurn: 1,
            abilityPriority: ['highestPower'],
            preferredAbilityIds: [ability.id],
          },
        },
      ],
      goodOutcome: { ...card.goodOutcome, steps: [] },
      badOutcome: { ...card.badOutcome, steps: [] },
    }
    const result = parser.parse(input)
    expect(result.isRight()).toBe(true)
    expect(result.value).toEqual(input)
  })

  describe('REQ-288: combatRules.targetPriority', () => {
    const enemyWith = (combatRules: unknown) => ({
      ...(toCardInput(makeCombatEventCard()).enemies as object[])[0],
      combatRules,
    })
    const combatEvent = (combatRules: unknown) => ({
      ...toCardInput(makeCombatEventCard()),
      enemies: [enemyWith(combatRules)],
    })
    const dimension = (combatRules: unknown) => ({
      ...toCardInput(makeDimensionCard()),
      completion: {
        zoneTitle: 'Porto',
        requirement: [],
        grandPrize: { cards: [], gold: 0 },
        finalBoss: {
          title: 'Chefe',
          flavorText: null,
          enemies: [enemyWith(combatRules)],
          noEscape: false,
        },
      },
    })

    it('aceita a lista e os critérios novos, na mesma ordem', () => {
      const input = combatEvent({
        targetPriority: ['healer', 'lowestHealth'],
        abilityPriority: ['finisher', 'area', 'highestPower'],
      })
      expect(parser.parse(input).value).toEqual(input)
    })

    it.each([
      ['vazia', [], '', 'Não pode ficar vazio.'],
      ['repetida', ['healer', 'healer'], '.1', 'Valor repetido.'],
      ['desconhecida', ['nope'], '.0', 'Formato inválido.'],
    ])(
      'recusa lista %s no evento e no chefe',
      (_case, list, suffix, message) => {
        const path = `enemies.0.combatRules.targetPriority${suffix}`
        expect(
          parser.parse(combatEvent({ targetPriority: list })).value
        ).toEqual([{ path, reason: 'invalidFormat', message }])
        expect(parser.parse(dimension({ targetPriority: list })).value).toEqual(
          [
            {
              path: `completion.finalBoss.${path}`,
              reason: 'invalidFormat',
              message,
            },
          ]
        )
      }
    )
  })

  describe('REQ-292: phases', () => {
    const blockWith = (phases: unknown) => ({
      ...(toCardInput(makeCombatEventCard()).enemies as object[])[0],
      abilityIds: ['fixture.shatter'],
      phases,
    })
    const combatEvent = (phases: unknown) => ({
      ...toCardInput(makeCombatEventCard()),
      enemies: [blockWith(phases)],
    })
    const dimension = (phases: unknown) => ({
      ...toCardInput(makeDimensionCard()),
      completion: {
        zoneTitle: 'Porto',
        requirement: [],
        grandPrize: { cards: [], gold: 0 },
        finalBoss: {
          title: 'Chefe',
          flavorText: null,
          enemies: [blockWith(phases)],
          noEscape: false,
        },
      },
    })

    it('aceita as fases na mesma ordem; ausente continua ausente', () => {
      const input = combatEvent([
        {
          healthBelowPercent: 99,
          behavior: 'hunter',
          modifiers: { attack: 2, defense: -1 },
        },
        { healthBelowPercent: 70 },
        {
          healthBelowPercent: 1,
          targetPriority: ['knockoutChance', 'lowestHealth'],
          abilityPriority: ['finisher', 'highestPower'],
          abilityIds: ['fixture.shatter'],
        },
      ])
      expect(parser.parse(input).value).toEqual(input)
      const plain = parser.parse(toCardInput(makeCombatEventCard()))
      expect(
        (plain.value as unknown as { enemies: object[] }).enemies[0]
      ).not.toHaveProperty('phases')
    })

    const at = (healthBelowPercent: number, rest: object = {}) => ({
      healthBelowPercent,
      ...rest,
    })
    const range = 'Valor fora da faixa permitida.'
    const order = 'O limite precisa ser menor que o da fase anterior.'
    const shatter = { abilityIds: ['fixture.shatter'] }
    it.each<[string, unknown[], string, string]>([
      ['vazia', [], '', 'Não pode ficar vazio.'],
      ['limite 0', [at(0)], '.0.healthBelowPercent', range],
      ['limite 100', [at(100)], '.0.healthBelowPercent', range],
      ['limite 50,5', [at(50.5)], '.0.healthBelowPercent', range],
      ['limite igual', [at(50), at(50)], '.1.healthBelowPercent', order],
      ['limite maior', [at(50), at(60)], '.1.healthBelowPercent', order],
      [
        'habilidade de fora do bloco',
        [at(50, { abilityIds: ['fixture.other'] })],
        '.0.abilityIds.0',
        'A habilidade informada não existe neste bloco.',
      ],
      [
        'habilidade repetida na fase',
        [at(50, { abilityIds: ['fixture.shatter', 'fixture.shatter'] })],
        '.0.abilityIds.1',
        'Valor repetido.',
      ],
      [
        'habilidade repetida em outra fase',
        [at(50, shatter), at(20, shatter)],
        '.1.abilityIds.0',
        'Valor repetido.',
      ],
      [
        'lista de alvo vazia',
        [at(50, { targetPriority: [] })],
        '.0.targetPriority',
        'Não pode ficar vazio.',
      ],
      [
        'lista de habilidade vazia',
        [at(50, { abilityPriority: [] })],
        '.0.abilityPriority',
        'Não pode ficar vazio.',
      ],
      [
        'critério de alvo repetido',
        [at(50, { targetPriority: ['healer', 'healer'] })],
        '.0.targetPriority.1',
        'Valor repetido.',
      ],
      [
        'critério de habilidade repetido',
        [at(50, { abilityPriority: ['area', 'area'] })],
        '.0.abilityPriority.1',
        'Valor repetido.',
      ],
      [
        'critério desconhecido',
        [at(50, { abilityPriority: ['nope'] })],
        '.0.abilityPriority.0',
        'Formato inválido.',
      ],
      [
        'comportamento desconhecido',
        [at(50, { behavior: 'nope' })],
        '.0.behavior',
        'Formato inválido.',
      ],
      [
        'modificador não inteiro',
        [at(50, { modifiers: { attack: 1.5 } })],
        '.0.modifiers.attack',
        range,
      ],
    ])('recusa %s no evento e no chefe', (_case, phases, suffix, message) => {
      const path = `enemies.0.phases${suffix}`
      expect(parser.parse(combatEvent(phases)).value).toEqual([
        { path, reason: 'invalidFormat', message },
      ])
      expect(parser.parse(dimension(phases)).value).toEqual([
        {
          path: `completion.finalBoss.${path}`,
          reason: 'invalidFormat',
          message,
        },
      ])
    })
  })

  it('REQ-43: corpo no formato → CardInput', () => {
    const input = toCardInput(makeAttributeCard())

    expect(parser.parse(input).value).toEqual(input)
  })

  it('REQ-43: corpo que não é objeto → path ""', () => {
    for (const raw of [null, 'x', [1]]) {
      expect(parser.parse(raw).value).toEqual([
        { path: '', reason: 'notAnObject' },
      ])
    }
  })

  it('REQ-43: problemas de formato com caminho em pontos e texto do Zod', () => {
    const input = toCardInput(
      makeCombatEventCard({
        enemies: [makeEnemy({ health: 'muita' as unknown as number })],
      })
    )

    const result = parser.parse(input)

    expect(result.isLeft()).toBe(true)
    expect(result.value).toEqual([
      {
        path: 'enemies.0.health',
        reason: 'invalidFormat',
        message: expect.any(String),
      },
    ])
  })

  it('REQ-43: tipo desconhecido → path type', () => {
    const result = parser.parse({ type: 'monster', slug: 'x' })

    expect(result.value).toEqual([
      { path: 'type', reason: 'invalidFormat', message: expect.any(String) },
    ])
  })

  it('REQ-43: campo desconhecido (inclusive id e status) → problema no próprio campo', () => {
    const input = {
      ...toCardInput(makeAttributeCard()),
      id: 'fixture.x',
      status: 'draft',
    }

    expect(parser.parse(input).value).toEqual([
      { path: 'id', reason: 'unknownField' },
      { path: 'status', reason: 'unknownField' },
    ])
  })

  describe('REQ-242: desfechos opcionais no evento de combate', () => {
    const base = () => toCardInput(makeCombatEventCard())
    const step = { type: 'drawRewards', count: 1 }

    it.each(['goodOutcome', 'badOutcome'])(
      'REQ-242: %s com text vazio e steps [] é aceito',
      (field) => {
        const input = { ...base(), [field]: { text: '', steps: [] } }
        const result = parser.parse(input)
        expect(result.isRight()).toBe(true)
        expect(result.value).toEqual(input)
      }
    )

    it('REQ-242: text vazio sem a chave steps é aceito', () => {
      const result = parser.parse({ ...base(), badOutcome: { text: '' } })
      expect(result.isRight()).toBe(true)
    })

    it.each(['goodOutcome', 'badOutcome'])(
      'REQ-242: %s com text vazio e passos → CONTENT_INVALID no caminho .text',
      (field) => {
        const result = parser.parse({
          ...base(),
          [field]: { text: '', steps: [step] },
        })
        expect(result.isLeft()).toBe(true)
        expect(result.value).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ path: `${field}.text` }),
          ])
        )
      }
    )

    it('REQ-242: evento aleatório continua exigindo texto no desfecho', () => {
      const card = makeRandomEventCard()
      const result = parser.parse({
        ...toCardInput(card),
        badOutcome: { text: '', steps: [] },
      })
      expect(result.isLeft()).toBe(true)
    })
  })
})
