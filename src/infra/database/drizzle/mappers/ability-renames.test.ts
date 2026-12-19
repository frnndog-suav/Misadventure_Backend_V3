import { describe, expect, it } from 'vitest'

import { applyAbilityRenames } from './ability-renames'

const renames = [
  { cardId: 'col.sword', oldId: 'corte', newId: 'corte-2' },
  { cardId: 'col.wolves', oldId: 'uivo', newId: 'uivo-2' },
]

describe('applyAbilityRenames (REQ-266, D-209 b)', () => {
  it('REQ-266: sem renomeações devolve o save como está', () => {
    const state = { members: [{ player: { abilityUsage: { x: 1 } } }] }

    expect(applyAbilityRenames(state, [])).toBe(state)
  })

  it('REQ-266: troca o id na chave de abilityUsage do jogador só na carta renomeada', () => {
    const usage = { uses: 1, cooldown: 2 }
    const state = {
      members: [
        {
          player: {
            abilityUsage: {
              [JSON.stringify(['weapon', 'col.sword', 'corte'])]: usage,
              [JSON.stringify(['weapon', 'col.axe', 'corte'])]: usage,
            },
          },
        },
      ],
    }

    expect(applyAbilityRenames(state, renames)).toEqual({
      members: [
        {
          player: {
            abilityUsage: {
              [JSON.stringify(['weapon', 'col.sword', 'corte-2'])]: usage,
              [JSON.stringify(['weapon', 'col.axe', 'corte'])]: usage,
            },
          },
        },
      ],
    })
  })

  it('REQ-266: troca o id no uso de habilidade do combate em andamento (carta de origem + habilidade)', () => {
    const state = {
      combat: {
        abilityUsage: [
          { actorId: 'm1', abilityId: 'corte', sourceCardId: 'col.sword' },
          { actorId: 'm1', abilityId: 'corte', sourceCardId: 'col.axe' },
        ],
      },
    }

    expect(applyAbilityRenames(state, renames)).toEqual({
      combat: {
        abilityUsage: [
          { actorId: 'm1', abilityId: 'corte-2', sourceCardId: 'col.sword' },
          { actorId: 'm1', abilityId: 'corte', sourceCardId: 'col.axe' },
        ],
      },
    })
  })

  it('REQ-266: troca os ids das habilidades e de preferredAbilityIds dos inimigos da cópia do combate', () => {
    const state = {
      combat: {
        card: {
          type: 'combatEvent',
          id: 'col.wolves',
          enemies: [
            {
              name: 'Lobo',
              abilities: [{ id: 'uivo' }, { id: 'mordida' }],
              combatRules: { preferredAbilityIds: ['uivo'] },
            },
          ],
        },
      },
    }

    expect(applyAbilityRenames(state, renames)).toEqual({
      combat: {
        card: {
          type: 'combatEvent',
          id: 'col.wolves',
          enemies: [
            {
              name: 'Lobo',
              abilities: [{ id: 'uivo-2' }, { id: 'mordida' }],
              combatRules: { preferredAbilityIds: ['uivo-2'] },
            },
          ],
        },
      },
    })
  })

  it('REQ-266: troca o id na origem de um efeito de habilidade e no efeito disparado pendente', () => {
    const state = {
      pendingTriggeredEffects: {
        effects: [
          {
            sourceKey: 'weapon:col.sword:corte',
            effectId: 'status-1:trigger:weapon:col.sword:corte:0',
            usedAbility: { slot: 'weapon', abilityId: 'corte' },
          },
        ],
        choice: {
          effects: [
            {
              origin: {
                type: 'equipmentAbility',
                cardId: 'col.sword',
                abilityId: 'corte',
              },
            },
            {
              origin: {
                type: 'equipmentAbility',
                cardId: 'col.axe',
                abilityId: 'corte',
              },
            },
          ],
        },
      },
    }

    expect(applyAbilityRenames(state, renames)).toEqual({
      pendingTriggeredEffects: {
        effects: [
          {
            sourceKey: 'weapon:col.sword:corte-2',
            effectId: 'status-1:trigger:weapon:col.sword:corte-2:0',
            usedAbility: { slot: 'weapon', abilityId: 'corte-2' },
          },
        ],
        choice: {
          effects: [
            {
              origin: {
                type: 'equipmentAbility',
                cardId: 'col.sword',
                abilityId: 'corte-2',
              },
            },
            {
              origin: {
                type: 'equipmentAbility',
                cardId: 'col.axe',
                abilityId: 'corte',
              },
            },
          ],
        },
      },
    })
  })
})
