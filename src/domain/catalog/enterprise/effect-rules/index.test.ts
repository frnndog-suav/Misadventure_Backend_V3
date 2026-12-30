import { describe, expect, it } from 'vitest'

import { checkCatalogIntegrity } from '@/domain/catalog/enterprise/catalog-integrity'
import { effectCitationPublicationIssues } from '@/domain/catalog/enterprise/card-validation'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TActivation,
  TCost,
  TDuration,
  TEffect,
  TTrigger,
} from '@/domain/catalog/enterprise/value-objects/effect'
import {
  makeAttributeCard,
  makeCollection,
  makeDimensionCard,
  makeEffect,
  makeEquipmentCard,
  makeMountCard,
  makeItemCard,
  makeZoneCard,
  makeZoneEffect,
} from '../../../../../test/factories/make-card'

import { makeLibraryAbility } from '../../../../../test/factories/make-library-ability'
import { checkEffects, checkEventOutcomeEffect, EFFECT_KINDS } from '.'

/** Problemas de uma carta sozinha, como `[campo, motivo]`. */
function problems(card: TCard): [string, string][] {
  return checkCatalogIntegrity({
    collections: [makeCollection()],
    cards: [card],
  }).map((issue) => [issue.field, issue.reason])
}

const potion = (effect: Partial<TEffect>) =>
  makeItemCard({ effects: [makeEffect(effect)] })
const gear = (effect: Partial<TEffect>) =>
  makeEquipmentCard({ effects: [makeEffect({ cost: [], ...effect })] })
describe('REQ-315: revelar informações', () => {
  const activation = [
    { kind: 'revealEnemyInfo', info: ['phases'], target: 'enemy' },
  ] as const
  const cost = [{ kind: 'payGold', amount: 1 }] as const
  it('aceita inimigo escolhido em item, equipamento e montaria', () => {
    expect(problems(potion({ activation }))).toEqual([])
    expect(problems(gear({ activation, cost }))).toEqual([])
    expect(
      problems(makeMountCard({ effects: [makeEffect({ activation, cost })] }))
    ).toEqual([])
  })
  it('sem escolha ou com gatilho só aceita todos', () => {
    for (const override of [
      {},
      { cost, trigger: { kind: 'onCombatFleeAttempt' } as const },
    ]) {
      expect(problems(gear({ ...override, activation }))).toContainEqual([
        'effects[0].activation[0].target',
        'revealNeedsEnemy',
      ])
      expect(
        problems(
          gear({
            ...override,
            activation: [{ ...activation[0], target: 'allEnemies' }],
          })
        )
      ).toEqual([])
    }
  })
})

describe('REQ-337: impedir o Reforço fora de habilidade', () => {
  const effect = {
    trigger: null,
    cost: [],
    activation: [{ kind: 'forbidAttackBoost' }],
    duration: { kind: 'infinite' },
    mark: 'buff',
  } as const
  it('recusa em equipamento, item e montaria', () => {
    for (const card of [
      gear(effect),
      potion({ ...effect, cost: [{ kind: 'consumeSelf' }] }),
      makeMountCard({ effects: [makeEffect(effect)] }),
    ])
      expect(problems(card)).toEqual([
        ['effects[0].activation[0]', 'unknownEffectKind'],
      ])
  })
  it('recusa em desfecho de evento', () => {
    const reported: string[] = []
    checkEventOutcomeEffect(
      { text: 'Impeça.', ...effect },
      'badOutcome.steps[0].effect',
      (field) => reported.push(field)
    )
    expect(reported).toEqual(['badOutcome.steps[0].effect.activation[0]'])
  })
})

const unknown = <T>(value: unknown) => value as T

describe('REQ-98: catálogo de variações (D-96, D-97)', () => {
  it('REQ-98: as quatro uniões cobrem as 209 variações do catálogo validado', () => {
    expect(Object.values(EFFECT_KINDS).map((kinds) => kinds.length)).toEqual([
      58, 11, 80, 60,
    ])
  })

  it('REQ-98: nenhum kind se repete dentro de uma união', () => {
    for (const kinds of Object.values(EFFECT_KINDS)) {
      expect(new Set(kinds).size).toBe(kinds.length)
    }
  })
})

describe('REQ-99: regras do efeito', () => {
  it('REQ-195 (FE): valida as listas e a forma obrigatória do efeito de zona', () => {
    const restriction = {
      kind: 'restrictPayment',
      costKinds: ['actionPoints'],
      attributes: [],
    } as const
    const effect = makeZoneEffect({
      trigger: null,
      cost: [],
      activation: [restriction],
      duration: { kind: 'whileInThisZone' },
    })
    expect(problems(makeZoneCard({ effects: [effect] }))).toEqual([])
    expect(
      problems(
        makeZoneCard({
          effects: [
            {
              ...effect,
              activation: [
                { ...restriction, costKinds: ['actionPoints', 'actionPoints'] },
              ],
            },
          ],
        })
      )
    ).toContainEqual(['effects[0].activation[0].costKinds', 'duplicateValue'])
    expect(
      problems(
        makeZoneCard({
          effects: [
            {
              ...effect,
              duration: { kind: 'immediate' },
            },
          ],
        })
      )
    ).toContainEqual(['effects[0].duration', 'unknownEffectKind'])
  })
  it('REQ-99: efeito válido de cada tipo de carta não gera problema', () => {
    expect(problems(potion({}))).toEqual([])
    expect(problems(gear({}))).toEqual([])
    expect(problems(makeZoneCard({ effects: [makeZoneEffect()] }))).toEqual([])
    expect(
      problems(
        makeAttributeCard({
          attributeKind: 'enhanced',
          effects: [makeEffect({ cost: [] })],
        })
      )
    ).toEqual([])
    expect(
      problems(makeDimensionCard({ effects: [makeZoneEffect()] }))
    ).toEqual([])
  })

  it('REQ-99: texto vazio', () => {
    expect(problems(potion({ text: '  ' }))).toEqual([
      ['effects[0].text', 'empty'],
    ])
  })

  it('REQ-99: activation vazia', () => {
    expect(problems(potion({ activation: [] }))).toEqual([
      ['effects[0].activation', 'empty'],
    ])
  })

  describe('kind desconhecido', () => {
    it('REQ-99: no gatilho, no custo, na ativação e na duração', () => {
      expect(
        problems(potion({ trigger: unknown<TTrigger>({ kind: 'onFullMoon' }) }))
      ).toEqual([['effects[0].trigger.kind', 'unknownEffectKind']])
      expect(
        problems(
          potion({
            cost: [{ kind: 'consumeSelf' }, unknown<TCost>({ kind: 'x' })],
          })
        )
      ).toEqual([['effects[0].cost[1].kind', 'unknownEffectKind']])
      expect(
        problems(
          potion({
            activation: [
              { kind: 'heal', amount: 1 },
              unknown<TActivation>({ kind: 'x' }),
            ],
          })
        )
      ).toEqual([['effects[0].activation[1].kind', 'unknownEffectKind']])
      for (const kind of ['constructor', 'toString', '__proto__']) {
        expect(
          problems(potion({ trigger: unknown<TTrigger>({ kind }) }))
        ).toEqual([['effects[0].trigger.kind', 'unknownEffectKind']])
      }
      expect(
        problems(potion({ duration: unknown<TDuration>({ kind: 'x' }) }))
      ).toEqual([['effects[0].duration.kind', 'unknownEffectKind']])
    })
  })

  describe('parâmetro fora da faixa do catálogo', () => {
    it('REQ-99: o exemplo do contrato (activation.1.amount)', () => {
      expect(
        problems(
          potion({
            activation: [
              { kind: 'heal', amount: 5 },
              { kind: 'gainGold', amount: 0 },
            ],
          })
        )
      ).toEqual([['effects[0].activation[1].amount', 'outOfRange']])
    })

    it('REQ-99: número não inteiro', () => {
      expect(
        problems(potion({ activation: [{ kind: 'heal', amount: 1.5 }] }))
      ).toEqual([['effects[0].activation[0].amount', 'outOfRange']])
    })

    it.each<[string, Partial<TEffect>, string]>([
      [
        'gatilho: times ≥ 1',
        {
          trigger: {
            kind: 'onZoneActionUsed',
            action: 'recover',
            times: 0,
            consecutive: false,
          },
        },
        'effects[0].trigger.times',
      ],
      [
        'gatilho: percent 0..100',
        { trigger: { kind: 'whileVigorRatio', percent: 101, op: 'gte' } },
        'effects[0].trigger.percent',
      ],
      [
        'gatilho: value ≥ 0',
        { trigger: { kind: 'whileGold', value: -1, op: 'gte' } },
        'effects[0].trigger.value',
      ],
      [
        'gatilho: lista de 1 a 4 fases',
        { trigger: { kind: 'onEventPhase', phases: [], exclude: false } },
        'effects[0].trigger.phases',
      ],
      [
        'gatilho: max de classe primária ≥ 1 ou null',
        { trigger: { kind: 'whilePrimaryClassCount', min: 1, max: 0 } },
        'effects[0].trigger.max',
      ],
      [
        'custo: leave ≥ 0',
        { cost: [{ kind: 'discardHandDownTo', leave: -1, minimum: 1 }] },
        'effects[0].cost[0].leave',
      ],
      [
        'custo: count de abdicar 1..8',
        {
          cost: [
            {
              kind: 'abandonEquipment',
              slots: [],
              excludeSlots: [],
              count: 9,
              random: false,
            },
          ],
        },
        'effects[0].cost[0].count',
      ],
      [
        'custo: percent do Pico 1..100',
        { cost: [{ kind: 'reducePeak', amount: null, percent: 0 }] },
        'effects[0].cost[0].percent',
      ],
      [
        'custo: exigência de mão com 0 cartas',
        {
          cost: [
            {
              kind: 'discardFromHand',
              requirements: [{ attribute: 'strength', count: 0 }],
              excludeAttributes: [],
              constraint: 'none',
              random: false,
            },
          ],
        },
        'effects[0].cost[0].requirements[0].count',
      ],
      [
        'custo: exigência de mão com mais de 9 itens',
        {
          cost: [
            {
              kind: 'discardFromHand',
              requirements: Array.from({ length: 10 }, () => ({
                attribute: 'any' as const,
                count: 1,
              })),
              excludeAttributes: [],
              constraint: 'none',
              random: false,
            },
          ],
        },
        'effects[0].cost[0].requirements',
      ],
      [
        'ativação: modifierFlat com 8 mudanças',
        {
          activation: [
            {
              kind: 'modifierFlat',
              changes: Array.from({ length: 8 }, () => ({
                modifier: 'attack' as const,
                amount: 1,
              })),
            },
          ],
        },
        'effects[0].activation[0].changes',
      ],
      [
        'ativação: factor ≥ 2',
        {
          activation: [
            { kind: 'attributeValueMultiplier', attribute: 'luck', factor: 1 },
          ],
        },
        'effects[0].activation[0].factor',
      ],
      [
        'ativação: percent 1..100',
        { activation: [{ kind: 'reviveAlly', healthPercent: 101 }] },
        'effects[0].activation[0].healthPercent',
      ],
      [
        'ativação: loseLife aceita número ≥ 1 ou halfHealth',
        { activation: [{ kind: 'loseLife', amount: 0 }] },
        'effects[0].activation[0].amount',
      ],
      [
        'duração: turns ≥ 1',
        { duration: { kind: 'forOwnTurns', turns: 0 }, mark: 'buff' },
        'effects[0].duration.turns',
      ],
      [
        'duração: effectIndex ≥ 0',
        {
          duration: {
            kind: 'whileEffectActive',
            cardId: 'fixture.x',
            effectIndex: -1,
          },
          mark: 'buff',
        },
        'effects[0].duration.effectIndex',
      ],
    ])('REQ-99: %s', (_name, effect, path) => {
      const card = path.includes('.cost')
        ? potion({
            ...effect,
            cost: [...(effect.cost ?? []), { kind: 'consumeSelf' }],
          })
        : potion(effect)
      expect(problems(card)).toContainEqual([path, 'outOfRange'])
    })

    it('REQ-99: Quantidade em fórmula com multiplicador 0 ou mínimo negativo', () => {
      const amount = (multiplier: number, minimum: number): TCost => ({
        kind: 'payGold',
        amount: { base: 'halfGold', multiplier, minimum },
      })
      expect(
        problems(potion({ cost: [{ kind: 'consumeSelf' }, amount(0, 0)] }))
      ).toEqual([['effects[0].cost[1].amount.multiplier', 'outOfRange']])
      expect(
        problems(potion({ cost: [{ kind: 'consumeSelf' }, amount(1, -1)] }))
      ).toEqual([['effects[0].cost[1].amount.minimum', 'outOfRange']])
      expect(
        problems(
          potion({
            cost: [{ kind: 'consumeSelf' }, { kind: 'payGold', amount: -1 }],
          })
        )
      ).toEqual([['effects[0].cost[1].amount', 'outOfRange']])
    })

    it('REQ-99: lista com faixa sem repetição', () => {
      expect(
        problems(
          potion({
            trigger: {
              kind: 'whileHighestModifier',
              modifiers: ['attack', 'attack'],
            },
          })
        )
      ).toEqual([['effects[0].trigger.modifiers', 'duplicateValue']])
    })
  })

  describe('escolha entre campos e filtros obrigatórios', () => {
    it('REQ-99: reducePeak com amount e percent, ou com nenhum', () => {
      const cost = (amount: number | null, percent: number | null): TCost => ({
        kind: 'reducePeak',
        amount,
        percent,
      })
      expect(
        problems(potion({ cost: [{ kind: 'consumeSelf' }, cost(1, 10)] }))
      ).toEqual([['effects[0].cost[1]', 'exactlyOneRequired']])
      expect(
        problems(potion({ cost: [{ kind: 'consumeSelf' }, cost(null, null)] }))
      ).toEqual([['effects[0].cost[1]', 'exactlyOneRequired']])
    })

    it('REQ-99: comparação de modificadores com right e value, ou com nenhum', () => {
      const comparison = (
        right: ('attack' | 'defense')[] | null,
        value: number | null
      ): TTrigger => ({
        kind: 'whileModifierComparison',
        left: ['accuracy'],
        op: 'gt',
        right,
        value,
      })
      expect(problems(potion({ trigger: comparison(['defense'], 3) }))).toEqual(
        [['effects[0].trigger', 'exactlyOneRequired']]
      )
      expect(problems(potion({ trigger: comparison(null, null) }))).toEqual([
        ['effects[0].trigger', 'exactlyOneRequired'],
      ])
      expect(
        problems(potion({ trigger: comparison(['defense'], null) }))
      ).toEqual([])
    })

    it('REQ-99: ao menos um filtro em onEnterZoneFilter, onAbilityUsed e nullifyAbilities', () => {
      expect(
        problems(
          potion({
            trigger: {
              kind: 'onEnterZoneFilter',
              zoneTypes: [],
              excludeZoneTypes: [],
              locations: [],
              excludeLocations: [],
            },
          })
        )
      ).toEqual([['effects[0].trigger', 'filterRequired']])
      expect(
        problems(
          potion({
            trigger: {
              kind: 'onAbilityUsed',
              slots: [],
              excludeSlots: [],
              tags: [],
              cardId: null,
            },
          })
        )
      ).toEqual([['effects[0].trigger', 'filterRequired']])
      expect(
        problems(
          potion({
            activation: [{ kind: 'nullifyAbilities', slots: [], tags: [] }],
          })
        )
      ).toEqual([['effects[0].activation[0]', 'filterRequired']])
    })
  })

  describe('marcação (README 13.6)', () => {
    it('REQ-99: duração immediate com mark', () => {
      expect(problems(potion({ mark: 'buff' }))).toEqual([
        ['effects[0].mark', 'markNotAllowed'],
      ])
    })

    it('REQ-99: outra duração sem mark em item, equipamento e atributo aprimorado', () => {
      const duration: TDuration = { kind: 'forOwnTurns', turns: 2 }
      expect(problems(potion({ duration }))).toEqual([
        ['effects[0].mark', 'markRequired'],
      ])
      expect(problems(gear({ duration }))).toEqual([
        ['effects[0].mark', 'markRequired'],
      ])
      expect(
        problems(
          makeAttributeCard({
            attributeKind: 'enhanced',
            effects: [makeEffect({ cost: [], duration })],
          })
        )
      ).toEqual([['effects[0].mark', 'markRequired']])
    })

    it('REQ-99: outra duração com mark é válida; zona e dimensão usam polarity', () => {
      expect(
        problems(
          potion({
            duration: { kind: 'forOwnTurns', turns: 2 },
            mark: 'debuff',
          })
        )
      ).toEqual([])
      expect(
        problems(
          makeZoneCard({
            effects: [makeZoneEffect({ duration: { kind: 'untilLeaveZone' } })],
          })
        )
      ).toEqual([])
    })
  })

  describe('Usar um recurso (README 13)', () => {
    it('REQ-99: o exemplo do contrato — poção com cost: []', () => {
      expect(problems(potion({ cost: [] }))).toEqual([
        ['effects[0].cost', 'consumableNeedsConsumeSelf'],
      ])
    })

    it('REQ-99: consumível passivo (sem gatilho e sem custo) cai na mesma regra (D-103)', () => {
      expect(problems(potion({ trigger: null, cost: [] }))).toEqual([
        ['effects[0].cost', 'consumableNeedsConsumeSelf'],
      ])
    })

    it('REQ-99: consumível com gatilho e custo sem consumeSelf', () => {
      expect(
        problems(
          potion({
            trigger: { kind: 'onEnterThisZone' },
            cost: [{ kind: 'payGold', amount: 1 }],
          })
        )
      ).toEqual([['effects[0].cost', 'consumableNeedsConsumeSelf']])
    })

    it('REQ-99: cada efeito do consumível é conferido, no seu índice', () => {
      expect(
        problems(
          makeItemCard({
            effects: [makeEffect(), makeEffect({ cost: [] })],
          })
        )
      ).toEqual([['effects[1].cost', 'consumableNeedsConsumeSelf']])
    })

    it('REQ-99: item que não é consumível não precisa de consumeSelf', () => {
      expect(
        problems(
          makeItemCard({
            itemCategory: 'relic',
            effects: [makeEffect({ cost: [] })],
          })
        )
      ).toEqual([])
    })

    it('REQ-99: consumeSelf fora de item (equipamento, atributo, zona, dimensão)', () => {
      const cost: TCost[] = [{ kind: 'consumeSelf' }]
      expect(problems(gear({ cost }))).toEqual([
        ['effects[0].cost[0]', 'consumeSelfOnlyInItem'],
      ])
      expect(
        problems(
          makeAttributeCard({
            attributeKind: 'enhanced',
            effects: [makeEffect({ cost })],
          })
        )
      ).toEqual([['effects[0].cost[0]', 'consumeSelfOnlyInItem']])
      expect(
        problems(makeZoneCard({ effects: [makeZoneEffect({ cost })] }))
      ).toEqual([['effects[0].cost[0]', 'consumeSelfOnlyInItem']])
      expect(
        problems(makeDimensionCard({ effects: [makeZoneEffect({ cost })] }))
      ).toEqual([['effects[0].cost[0]', 'consumeSelfOnlyInItem']])
    })
  })

  describe('citações (README 13, "O que um efeito pode citar")', () => {
    const offer = (resource: string, exclude: string[] = []): TCost => ({
      kind: 'offerResources',
      requirements: [{ resource, count: 1 }],
      constraint: 'none',
      exclude,
    })
    const withOffer = (cost: TCost) =>
      problems(potion({ cost: [{ kind: 'consumeSelf' }, cost] }))

    it.each(['item', 'equipment', 'any', 'relic', 'tag:Poção'])(
      'REQ-99: aceita a citação "%s"',
      (resource) => {
        expect(withOffer(offer(resource))).toEqual([])
      }
    )

    it('REQ-99: recurso citado fora do que o README permite', () => {
      expect(withOffer(offer('espada'))).toEqual([
        ['effects[0].cost[1].requirements[0].resource', 'citationNotAllowed'],
      ])
      expect(withOffer(offer('tag:'))).toEqual([
        ['effects[0].cost[1].requirements[0].resource', 'citationNotAllowed'],
      ])
    })

    it('REQ-99: exclusão aceita categoria, local de equipamento e etiqueta; recusa o resto', () => {
      expect(withOffer(offer('any', ['relic', 'head', 'tag:x']))).toEqual([])
      expect(withOffer(offer('any', ['relic', 'espada']))).toEqual([
        ['effects[0].cost[1].exclude[1]', 'citationNotAllowed'],
      ])
    })

    it('REQ-99: etiqueta de habilidade vazia', () => {
      expect(
        problems(
          potion({
            trigger: {
              kind: 'onAbilityUsed',
              slots: [],
              excludeSlots: [],
              tags: [' '],
              cardId: null,
            },
          })
        )
      ).toEqual([['effects[0].trigger.tags[0]', 'citationNotAllowed']])
    })
  })

  it('REQ-99: todos os efeitos da carta são conferidos', () => {
    expect(
      problems(
        makeItemCard({
          effects: [
            makeEffect({ text: '' }),
            makeEffect(),
            makeEffect({ activation: [] }),
          ],
        })
      )
    ).toEqual([
      ['effects[0].text', 'empty'],
      ['effects[2].activation', 'empty'],
    ])
  })

  it('REQ-99: zona e dimensão também têm as faixas conferidas', () => {
    const effects = [
      makeZoneEffect({ activation: [{ kind: 'loseLife', amount: 0 }] }),
    ]
    expect(problems(makeZoneCard({ effects }))).toEqual([
      ['effects[0].activation[0].amount', 'outOfRange'],
    ])
    expect(problems(makeDimensionCard({ effects }))).toEqual([
      ['effects[0].activation[0].amount', 'outOfRange'],
    ])
  })
})

describe('REQ-99: citação conferida ao publicar (D-91)', () => {
  const zone = makeZoneCard({ title: 'Forte Cinzento' })
  const sword = makeEquipmentCard({ id: 'other.sword', collectionId: 'other' })
  const catalog: TCard[] = [zone, sword]

  it('REQ-99: título de zona que existe em qualquer coleção passa', () => {
    const card = potion({
      trigger: { kind: 'onEnterZoneTitle', zoneTitle: 'Forte Cinzento' },
    })
    expect(effectCitationPublicationIssues(card, catalog)).toEqual([])
  })

  it('REQ-99: título de zona inexistente', () => {
    const card = potion({
      trigger: { kind: 'onEnterZoneTitle', zoneTitle: 'Forte Perdido' },
    })
    expect(effectCitationPublicationIssues(card, catalog)).toEqual([
      { path: 'effects.0.trigger.zoneTitle', reason: 'citedZoneNotFound' },
    ])
  })

  it('REQ-99: carta citada que existe (outra coleção) passa', () => {
    const card = gear({
      duration: { kind: 'whileResourceInInventory', cardId: 'other.sword' },
      mark: 'buff',
    })
    expect(effectCitationPublicationIssues(card, catalog)).toEqual([])
  })

  it('REQ-99: carta citada inexistente, no gatilho e na duração', () => {
    const card = makeEquipmentCard({
      effects: [
        makeEffect({
          cost: [],
          trigger: {
            kind: 'onAbilityUsed',
            slots: [],
            excludeSlots: [],
            tags: [],
            cardId: 'other.ghost',
          },
        }),
        makeEffect({
          cost: [],
          duration: { kind: 'untilCardDiscarded', cardId: 'other.ghost' },
          mark: 'buff',
        }),
      ],
    })
    expect(effectCitationPublicationIssues(card, catalog)).toEqual([
      { path: 'effects.0.trigger.cardId', reason: 'citedCardNotFound' },
      { path: 'effects.1.duration.cardId', reason: 'citedCardNotFound' },
    ])
  })

  it('REQ-99: carta que cita a si mesma existe (está no conjunto)', () => {
    const self = makeEquipmentCard({
      effects: [
        makeEffect({
          cost: [],
          duration: {
            kind: 'whileEffectActive',
            cardId: 'fixture.blade-of-dusk',
            effectIndex: 0,
          },
          mark: 'buff',
        }),
      ],
    })
    expect(effectCitationPublicationIssues(self, [self])).toEqual([])
  })

  it('REQ-99: carta sem citação e tipo sem efeitos não geram problema', () => {
    expect(effectCitationPublicationIssues(potion({}), [])).toEqual([])
    expect(
      effectCitationPublicationIssues(
        { ...makeDimensionCard(), effects: [] },
        []
      )
    ).toEqual([])
  })
})

describe('REQ-352: variantes da FEAT-60', () => {
  const whole = {
    cost: [],
    duration: { kind: 'whileSourceActive' },
    mark: 'buff',
  } as const
  const flat: TActivation = {
    kind: 'modifierFlat',
    changes: [{ modifier: 'attack', amount: 1 }],
  }
  const aura: TActivation = {
    kind: 'combatAuraFlat',
    changes: [{ modifier: 'defense', amount: 2 }],
  }
  const wounded: TTrigger = {
    kind: 'whileHealthPercent',
    percent: 50,
    op: 'lte',
  }
  const armed: TTrigger = {
    kind: 'whileEquipped',
    slots: ['weapon'],
    tags: ['espada'],
  }
  const strike: TTrigger = {
    kind: 'onBasicAttack',
    tags: [],
    firstOfTurn: true,
  }
  const draw = {
    cost: [],
    trigger: strike,
    activation: [{ kind: 'drawCards', count: 1 }],
    duration: { kind: 'immediate' },
    mark: null,
    limit: { uses: 2, per: 'combat' },
  } as const
  const growth = {
    cost: [],
    trigger: { kind: 'onCombatCycleEnd' },
    activation: [flat],
    duration: { kind: 'untilNextCombatEnd' },
    mark: 'buff',
    limit: { uses: 4, per: 'combat' },
  } as const
  const valid: Partial<TEffect>[] = [
    { ...whole, activation: [aura] },
    { ...whole, trigger: wounded, activation: [flat] },
    { ...whole, trigger: armed, activation: [flat] },
    draw,
    growth,
  ]

  const target = {
    kind: 'whileTargetEnemyType',
    enemyTypes: ['undead'],
  } as const
  const damage = {
    kind: 'onElementAbilityDamage',
    element: 'celestial',
  } as const
  it('REQ-360: aceita os gatilhos e passivos em equipamento e montaria', () => {
    for (const effect of [
      {
        ...whole,
        trigger: target,
        activation: [
          {
            kind: 'modifierFlat',
            changes: ['attack', 'accuracy', 'piercing'].map((modifier) => ({
              modifier,
              amount: 2,
            })),
          },
        ],
      },
      { ...draw, trigger: damage },
      {
        ...whole,
        activation: [
          { kind: 'fleeTargetModifier', amount: -3 },
          { kind: 'elementalAdvantageOverride', percent: 50 },
        ],
      },
    ] as Partial<TEffect>[]) {
      expect(problems(gear(effect))).toEqual([])
      expect(
        problems(makeMountCard({ effects: [makeEffect(effect)] }))
      ).toEqual([])
    }
  })
  it('REQ-360: rejeita modificadores e combinações fora do bônus por alvo', () => {
    for (const activation of [
      aura,
      {
        kind: 'modifierPercent',
        changes: [{ modifier: 'attack', percent: 1 }],
      },
      {
        kind: 'modifierFlat',
        changes: [
          { modifier: 'attack', amount: 1 },
          { modifier: 'defense', amount: 2 },
        ],
      },
    ] as TActivation[]) {
      expect(
        problems(
          gear({ ...whole, trigger: target, activation: [flat, activation] })
        )
      ).toContainEqual(['effects[0].activation[1]', 'unknownEffectKind'])
    }
    expect(problems(gear({ ...draw, trigger: target }))).toEqual(
      expect.arrayContaining([
        ['effects[0].duration', 'unknownEffectKind'],
        ['effects[0].limit', 'unknownEffectKind'],
      ])
    )
    expect(
      problems(
        gear({
          ...whole,
          trigger: target,
          activation: [flat],
          cost: [{ kind: 'payGold', amount: 1 }],
        })
      )
    ).toContainEqual(['effects[0].cost', 'unknownEffectKind'])
    expect(
      problems(gear({ ...whole, trigger: damage, activation: [flat] }))
    ).toContainEqual(['effects[0].duration', 'unknownEffectKind'])
  })
  it('REQ-360: recusa os dois passivos em atributo', () => {
    for (const activation of [
      { kind: 'fleeTargetModifier', amount: -3 },
      { kind: 'elementalAdvantageOverride', percent: 50 },
    ] as TActivation[]) {
      expect(
        problems(
          makeAttributeCard({
            attributeKind: 'enhanced',
            effects: [makeEffect({ ...whole, activation: [activation] })],
          })
        )
      ).toContainEqual(['effects[0].activation[0]', 'unknownEffectKind'])
    }
  })

  it('REQ-352: equipamento e montaria aceitam as cinco', () => {
    for (const effect of valid) {
      expect(problems(gear(effect))).toEqual([])
      expect(
        problems(makeMountCard({ effects: [makeEffect(effect)] }))
      ).toEqual([])
    }
  })

  it('REQ-352: item, atributo e zona recusam no caminho do problema', () => {
    const paths = [
      'effects[0].activation[0]',
      'effects[0].trigger',
      'effects[0].trigger',
      'effects[0].trigger',
      'effects[0].trigger',
    ]
    valid.forEach((effect, index) => {
      const refusal = [paths[index], 'unknownEffectKind']
      expect(
        problems(potion({ ...effect, cost: [{ kind: 'consumeSelf' }] }))
      ).toContainEqual(refusal)
      expect(
        problems(
          makeAttributeCard({
            attributeKind: 'enhanced',
            effects: [makeEffect(effect)],
          })
        )
      ).toContainEqual(refusal)
      const zoneEffect: Record<string, unknown> = { ...effect }
      delete zoneEffect.mark
      expect(
        problems(makeZoneCard({ effects: [makeZoneEffect(zoneEffect)] }))
      ).toContainEqual(refusal)
    })
  })

  it.each([
    [
      'condição com outra duração',
      { ...growth, trigger: wounded, limit: undefined },
      'effects[0].duration',
    ],
    [
      'condição com ativação imediata',
      { ...whole, trigger: armed, activation: [{ kind: 'heal', amount: 1 }] },
      'effects[0].activation[0]',
    ],
    [
      'condição com custo',
      {
        ...whole,
        trigger: wounded,
        activation: [flat],
        cost: [{ kind: 'payGold', amount: 1 }],
      },
      'effects[0].cost',
    ],
    [
      'momento com whileSourceActive',
      { ...whole, trigger: strike, activation: [flat] },
      'effects[0].duration',
    ],
    [
      'momento com ativação que não executa',
      { ...draw, activation: [{ kind: 'millDeck', count: 1, from: 'top' }] },
      'effects[0].activation[0]',
    ],
    [
      'aura com gatilho de momento',
      { ...growth, activation: [aura] },
      'effects[0].activation[0]',
    ],
    [
      'aura com outra duração',
      { ...whole, activation: [aura], duration: { kind: 'infinite' } },
      'effects[0].activation[0]',
    ],
    [
      'limite sem gatilho',
      { ...whole, activation: [flat], limit: draw.limit },
      'effects[0].limit',
    ],
    [
      'limite em condição',
      { ...whole, trigger: wounded, activation: [flat], limit: draw.limit },
      'effects[0].limit',
    ],
    [
      'encantamento extra em equipamento',
      { ...whole, activation: [{ kind: 'extraEnchantment', count: 1 }] },
      'effects[0].activation[0]',
    ],
  ] as [string, Partial<TEffect>, string][])(
    'REQ-352: %s é recusado',
    (_, effect, path) => {
      expect(problems(gear(effect))).toContainEqual([path, 'unknownEffectKind'])
    }
  )

  it('REQ-352: faixas de limit, percent e filtro do equipamento', () => {
    expect(
      problems(gear({ ...draw, limit: { uses: 0, per: 'combat' } }))
    ).toEqual([['effects[0].limit.uses', 'outOfRange']])
    expect(
      problems(
        gear({
          ...whole,
          trigger: { ...wounded, percent: 101 },
          activation: [flat],
        })
      )
    ).toEqual([['effects[0].trigger.percent', 'outOfRange']])
    expect(
      problems(
        gear({
          ...whole,
          trigger: { kind: 'whileEquipped', slots: [], tags: [] },
          activation: [flat],
        })
      )
    ).toEqual([['effects[0].trigger', 'filterRequired']])
  })

  const slotEmpty = { kind: 'whileSlotEmpty', slots: ['weapon'] } as const
  const emptyHand = { kind: 'whileHandCount', count: 0, op: 'eq' } as const
  const lightPack = {
    kind: 'whileInventoryResourceCount',
    count: 2,
    op: 'lte',
    distinct: false,
  } as const
  const lifePaid = { kind: 'onLifeCostPaid' } as const
  const onTarget = [
    { kind: 'whileTargetHealthPercent', percent: 50, op: 'lte' },
    { kind: 'whileFirstStrike' },
  ] as const
  const again: TActivation = { kind: 'extraAttack', count: 1 }
  const enemyAura = (amount: number): TActivation => ({
    kind: 'enemyAuraFlat',
    changes: [{ modifier: 'accuracy', amount }],
  })

  it('REQ-369: aceita os formatos do lote 3 em equipamento e montaria', () => {
    for (const effect of [
      ...onTarget.map((trigger) => ({
        ...whole,
        trigger,
        activation: [flat],
      })),
      ...[null, slotEmpty, armed, wounded].map((trigger) => ({
        ...whole,
        trigger,
        activation: [again],
      })),
      ...[slotEmpty, emptyHand, lightPack].map((trigger) => ({
        ...whole,
        trigger,
        activation: [flat, aura],
      })),
      { ...growth, trigger: lifePaid },
      { ...whole, activation: [enemyAura(-4)] },
    ] as Partial<TEffect>[]) {
      expect(problems(gear(effect))).toEqual([])
      expect(
        problems(makeMountCard({ effects: [makeEffect(effect)] }))
      ).toEqual([])
    }
  })

  it('REQ-369: o conteúdo gravado com as condições antigas segue aceito', () => {
    for (const trigger of [emptyHand, lightPack])
      expect(
        problems(
          gear({
            ...whole,
            trigger,
            activation: [{ kind: 'zeroModifiers', modifiers: ['attack'] }],
          })
        )
      ).toEqual([])
  })

  it('REQ-369: item e atributo recusam os cinco formatos', () => {
    for (const [effect, path] of [
      ...[...onTarget, slotEmpty].map((trigger) => [
        { ...whole, trigger, activation: [flat] },
        'effects[0].trigger',
      ]),
      [{ ...growth, trigger: lifePaid }, 'effects[0].trigger'],
      [{ ...whole, activation: [enemyAura(-4)] }, 'effects[0].activation[0]'],
      [
        { ...whole, trigger: emptyHand, activation: [aura] },
        'effects[0].activation[0]',
      ],
    ] as [Partial<TEffect>, string][]) {
      const refusal = [path, 'unknownEffectKind']
      expect(
        problems(potion({ ...effect, cost: [{ kind: 'consumeSelf' }] }))
      ).toContainEqual(refusal)
      expect(
        problems(
          makeAttributeCard({
            attributeKind: 'enhanced',
            effects: [makeEffect(effect)],
          })
        )
      ).toContainEqual(refusal)
    }
  })

  it.each([
    [
      'ataque a mais contra um alvo',
      { ...whole, trigger: onTarget[1], activation: [again] },
      'effects[0].activation[0]',
    ],
    [
      'Defesa pela vida do alvo',
      { ...whole, trigger: onTarget[0], activation: [aura] },
      'effects[0].activation[0]',
    ],
    [
      'slot vazio com outra duração',
      { ...growth, trigger: slotEmpty, limit: undefined },
      'effects[0].duration',
    ],
    [
      'custo com vida com whileSourceActive',
      { ...whole, trigger: lifePaid, activation: [flat] },
      'effects[0].duration',
    ],
    [
      'ataque a mais no custo com vida',
      { ...growth, trigger: lifePaid, activation: [again] },
      'effects[0].activation[0]',
    ],
    [
      'redução com condição',
      { ...whole, trigger: slotEmpty, activation: [enemyAura(-4)] },
      'effects[0].activation[0]',
    ],
    [
      'redução com a mão',
      { ...whole, trigger: emptyHand, activation: [enemyAura(-4)] },
      'effects[0].activation[0]',
    ],
    [
      'redução com outra duração',
      { ...whole, activation: [enemyAura(-4)], duration: { kind: 'infinite' } },
      'effects[0].activation[0]',
    ],
  ] as [string, Partial<TEffect>, string][])(
    'REQ-369: %s é recusado',
    (_, effect, path) => {
      expect(problems(gear(effect))).toContainEqual([path, 'unknownEffectKind'])
    }
  )

  it('REQ-369: faixas da vida do alvo, dos slots e da redução', () => {
    for (const [effect, path] of [
      [
        { trigger: { ...onTarget[0], percent: 0 }, activation: [flat] },
        'effects[0].trigger.percent',
      ],
      [
        { activation: [enemyAura(0)] },
        'effects[0].activation[0].changes[0].amount',
      ],
      [
        { activation: [enemyAura(4)] },
        'effects[0].activation[0].changes[0].amount',
      ],
    ] as [Partial<TEffect>, string][])
      expect(problems(gear({ ...whole, ...effect }))).toEqual([
        [path, 'outOfRange'],
      ])
    expect(
      problems(
        gear({
          ...whole,
          trigger: { ...slotEmpty, slots: [] },
          activation: [flat],
        })
      ).map(([path]) => path)
    ).toEqual(['effects[0].trigger.slots'])
  })

  // Lote 4: habilidade usada, cargas, debuffs, vida base e janela de escolha.
  const using = {
    kind: 'whileUsingAbility',
    forms: ['projectile'],
    elements: [],
    sourceTags: [],
    maxHealthPercent: null,
  } as const
  const cheaper: TActivation = {
    kind: 'abilityVigorCostModifier',
    percent: -15,
  }
  const charges: TActivation = { kind: 'channelChargeModifier', amount: -1 }
  const curse: TActivation = { kind: 'enemyDebuffBoost', amount: 2, cycles: 1 }
  const vitality: TActivation = { kind: 'gainBaseHealth', amount: 4 }
  const choose = {
    cost: [],
    activation: [{ kind: 'chooseNextAbilityElement' }],
    duration: { kind: 'untilNextCombatEnd' },
    mark: 'buff',
    limit: { uses: 1, per: 'combat' },
  } as const
  const sourced = (
    type: 'specialization' | 'enchantment',
    effect: Partial<TEffect>
  ) => {
    const found: [string, string][] = []
    checkEffects({ type, effects: [makeEffect(effect)] }, (path, reason) =>
      found.push([path, reason])
    )
    return found
  }
  const byAbility = [
    { ...whole, trigger: using, activation: [flat, cheaper, charges] },
    { ...whole, activation: [charges] },
    { ...whole, activation: [curse] },
  ]

  it('REQ-379: aceita os formatos do lote 4 em especialização, equipamento e montaria', () => {
    for (const effect of byAbility) {
      expect(sourced('specialization', effect)).toEqual([])
      expect(problems(gear(effect))).toEqual([])
      expect(
        problems(makeMountCard({ effects: [makeEffect(effect)] }))
      ).toEqual([])
    }
  })

  it('REQ-379: vida base passiva e janela de escolha só na especialização', () => {
    for (const effect of [{ ...whole, activation: [vitality] }, choose]) {
      const refusal = ['effects[0].activation[0]', 'unknownEffectKind']
      expect(sourced('specialization', effect)).toEqual([])
      expect(sourced('enchantment', effect)).toContainEqual(refusal)
      expect(problems(gear(effect))).toContainEqual(refusal)
    }
  })

  it('REQ-379: item e atributo recusam os formatos do lote 4', () => {
    for (const [effect, path] of [
      [byAbility[0], 'effects[0].trigger'],
      [byAbility[1], 'effects[0].activation[0]'],
      [byAbility[2], 'effects[0].activation[0]'],
      [choose, 'effects[0].activation[0]'],
    ] as [Partial<TEffect>, string][]) {
      const refusal = [path, 'unknownEffectKind']
      expect(
        problems(potion({ ...effect, cost: [{ kind: 'consumeSelf' }] }))
      ).toContainEqual(refusal)
      expect(
        problems(
          makeAttributeCard({
            attributeKind: 'enhanced',
            effects: [makeEffect(effect)],
          })
        )
      ).toContainEqual(refusal)
    }
  })

  it.each([
    [
      'desconto sem a condição',
      { ...whole, activation: [cheaper] },
      'effects[0].activation[0]',
    ],
    [
      'Defesa pela habilidade',
      { ...whole, trigger: using, activation: [aura] },
      'effects[0].activation[0]',
    ],
    [
      'debuff mais forte com condição',
      { ...whole, trigger: wounded, activation: [curse] },
      'effects[0].activation[0]',
    ],
    [
      'cargas com outra duração',
      { ...whole, activation: [charges], duration: { kind: 'infinite' } },
      'effects[0].activation[0]',
    ],
    [
      'escolha sem limite',
      { ...choose, limit: undefined },
      'effects[0].activation[0]',
    ],
    [
      'escolha com custo',
      { ...choose, cost: [{ kind: 'spendVigor', amount: 5 }] },
      'effects[0].activation[0]',
    ],
    [
      'escolha com outra duração',
      { ...choose, duration: { kind: 'immediate' } },
      'effects[0].activation[0]',
    ],
  ] as [string, Partial<TEffect>, string][])(
    'REQ-379: %s é recusado na especialização',
    (_, effect, path) => {
      expect(sourced('specialization', effect)).toContainEqual([
        path,
        'unknownEffectKind',
      ])
    }
  )

  // Lote 5: zonas e ações.
  const zone = {
    kind: 'onEnterZoneFilter',
    zoneTypes: ['forest'],
    excludeZoneTypes: [],
    locations: [],
    excludeLocations: [],
  } as const
  const inZone = { ...whole, duration: { kind: 'whileInThisZone' } } as const
  const moved = {
    cost: [],
    trigger: {
      kind: 'onZoneActionUsed',
      action: 'move',
      times: 1,
      consecutive: false,
    },
    activation: [flat],
    duration: { kind: 'untilCombatOrTurnEnd' },
    mark: 'buff',
  } as const
  const sharedVigor: TActivation = { kind: 'restoreVigorInZone', amount: 4 }
  const unharmed: TActivation = { kind: 'ignoreZoneEntryHarm' }
  const byZone: Partial<TEffect>[] = [
    { ...inZone, trigger: zone, activation: [flat, aura] },
    moved,
    {
      ...moved,
      trigger: zone,
      activation: [sharedVigor],
      duration: { kind: 'immediate' },
      mark: null,
    },
    { ...whole, activation: [unharmed] },
  ]

  it('REQ-386: aceita os formatos do lote 5 em especialização, equipamento e montaria', () => {
    for (const effect of byZone) {
      expect(sourced('specialization', effect)).toEqual([])
      expect(problems(gear(effect))).toEqual([])
      expect(
        problems(makeMountCard({ effects: [makeEffect(effect)] }))
      ).toEqual([])
    }
  })

  it('REQ-386: item recusa os três formatos novos', () => {
    for (const [effect, path] of [
      [moved, 'effects[0].duration'],
      [byZone[2], 'effects[0].activation[0]'],
      [byZone[3], 'effects[0].activation[0]'],
    ] as [Partial<TEffect>, string][])
      expect(
        problems(potion({ ...effect, cost: [{ kind: 'consumeSelf' }] }))
      ).toContainEqual([path, 'unknownEffectKind'])
  })

  it.each([
    [
      'Vigor na zona sem momento de zona',
      { ...whole, activation: [sharedVigor] },
      'effects[0].activation[0]',
    ],
    [
      'imunidade de entrada com condição',
      { ...inZone, trigger: zone, activation: [unharmed] },
      'effects[0].activation[0]',
    ],
    [
      'duração nova num momento de combate',
      { ...growth, duration: { kind: 'untilCombatOrTurnEnd' } },
      'effects[0].duration',
    ],
  ] as [string, Partial<TEffect>, string][])(
    'REQ-386: %s é recusado',
    (_, effect, path) => {
      expect(sourced('specialization', effect)).toContainEqual([
        path,
        'unknownEffectKind',
      ])
    }
  )

  // Lote 6: recursos e serviços.
  const won = {
    cost: [],
    trigger: { kind: 'onCombatWon' },
    activation: [{ kind: 'rollGold', minimum: 15, amount: 10 }],
    duration: { kind: 'immediate' },
    mark: null,
  } as const
  const resources: TActivation[] = [
    { kind: 'healingBonus', percent: 30 },
    {
      kind: 'consumableBonus',
      tags: ['Poção'],
      percent: 50,
      modifiers: true,
      allies: true,
    },
    { kind: 'damageConsumableBonus', percent: 50, allEnemies: true },
    {
      kind: 'refinedEquipmentBonus',
      modifier: 'defense',
      amount: 1,
      slots: ['torso'],
      max: 5,
    },
  ]
  const services: TActivation[] = [
    { kind: 'craftMaterialDiscount', amount: 1 },
    { kind: 'marketPriceModifier', buyPercent: -15, sellPercent: 0 },
  ]
  const limited: TActivation[] = [
    { kind: 'extraScavenge', count: 1 },
    { kind: 'freeScavenge' },
  ]
  const perTurn = { uses: 1, per: 'turn' } as const

  it('REQ-396: bônus e vitória valem nas três fontes', () => {
    for (const effect of [
      won,
      ...resources.map((entry) => ({ ...whole, activation: [entry] })),
    ]) {
      expect(sourced('specialization', effect)).toEqual([])
      expect(problems(gear(effect))).toEqual([])
      expect(
        problems(makeMountCard({ effects: [makeEffect(effect)] }))
      ).toEqual([])
    }
  })

  it('REQ-396: serviços e limite por vez, só em especialização', () => {
    for (const effect of [
      ...services.map((entry) => ({ ...whole, activation: [entry] })),
      ...limited.map((entry) => ({
        ...whole,
        activation: [entry],
        limit: perTurn,
      })),
    ]) {
      expect(sourced('specialization', effect)).toEqual([])
      expect(problems(gear(effect))).toContainEqual([
        'effects[0].activation[0]',
        'unknownEffectKind',
      ])
    }
  })

  it('REQ-396: item recusa os formatos do lote 6', () => {
    for (const entry of [
      ...resources,
      ...services,
      ...limited,
      ...won.activation,
    ])
      expect(
        problems(
          potion({ cost: [{ kind: 'consumeSelf' }], activation: [entry] })
        )
      ).toContainEqual(['effects[0].activation[0]', 'unknownEffectKind'])
  })

  it.each([
    [
      'rolagem fora da vitória',
      { ...whole, activation: won.activation },
      'effects[0].activation[0]',
    ],
    [
      'vitória com outra ativação',
      { ...won, activation: [flat] },
      'effects[0].activation[0]',
    ],
    [
      'vitória com duração',
      { ...won, duration: { kind: 'whileSourceActive' } },
      'effects[0].duration',
    ],
    [
      'Vasculhar sem limite',
      { ...whole, activation: [limited[1]] },
      'effects[0].activation[0]',
    ],
    [
      'Vasculhar com limite de combate',
      {
        ...whole,
        activation: [limited[1]],
        limit: { uses: 1, per: 'combat' },
      },
      'effects[0].limit',
    ],
    [
      'limite por vez em outro efeito',
      { ...growth, limit: perTurn },
      'effects[0].limit',
    ],
  ] as [string, Partial<TEffect>, string][])(
    'REQ-396: %s é recusado',
    (_, effect, path) => {
      expect(sourced('specialization', effect)).toContainEqual([
        path,
        'unknownEffectKind',
      ])
    }
  )

  it('REQ-396: a carta extra é uma por uso', () => {
    expect(
      sourced('specialization', {
        ...whole,
        activation: [{ kind: 'extraScavenge', count: 2 }],
        limit: perTurn,
      })
    ).toEqual([['effects[0].activation[0].count', 'outOfRange']])
  })

  it('REQ-352: habilidade recusa os formatos novos', () => {
    const ability = (effect: Partial<TEffect>) =>
      makeEquipmentCard({
        abilities: [
          makeLibraryAbility({
            form: 'passive',
            target: 'self',
            cost: [],
            power: null,
            effects: [makeEffect(effect)],
          }),
        ],
      })
    for (const trigger of [
      target,
      damage,
      ...onTarget,
      slotEmpty,
      lifePaid,
      using,
    ])
      expect(
        problems(ability({ ...draw, trigger, limit: undefined }))
      ).toContainEqual(['abilities[0].effects[0].trigger', 'unknownEffectKind'])
    expect(problems(ability(growth))).toEqual(
      expect.arrayContaining([
        ['abilities[0].effects[0].trigger', 'unknownEffectKind'],
        ['abilities[0].effects[0].limit', 'unknownEffectKind'],
      ])
    )
    for (const activation of [
      aura,
      enemyAura(-4),
      cheaper,
      charges,
      curse,
      ...choose.activation,
      sharedVigor,
      unharmed,
      ...resources,
      ...services,
      ...limited,
      ...won.activation,
    ])
      expect(
        problems(
          ability({ ...growth, limit: undefined, activation: [activation] })
        )
      ).toContainEqual([
        'abilities[0].effects[0].activation[0]',
        'unknownEffectKind',
      ])
  })
})
