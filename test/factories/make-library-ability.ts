import type { TStoredAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'
import type { TLibraryAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'

/** Habilidade da lista válida por padrão (jogador, Direcionada, sem restrições). */
export function makeLibraryAbility(
  override: Partial<TLibraryAbility> = {}
): TLibraryAbility {
  return {
    id: 'fixture.flame-cut',
    name: 'Corte Flamejante',
    text: 'Corta com fogo.',
    form: 'targeted',
    element: 'fire',
    cost: [],
    power: 6,
    effects: [],
    cooldown: 0,
    timing: 'combat',
    classRestriction: [],
    usesPerTurn: 1,
    target: 'opponent',
    duration: null,
    channel: null,
    amplify: null,
    specializationRestriction: [],
    telegraphed: false,
    holder: 'player',
    equipmentRestriction: {
      slots: [],
      tags: [],
      classes: [],
      specializations: [],
      rarities: [],
    },
    ...override,
  }
}

export function makeStoredAbility(
  override: Partial<TLibraryAbility> = {},
  status: TStoredAbility['status'] = 'draft',
  updatedAt = '2026-11-14T12:00:00.000Z'
): TStoredAbility {
  return { ability: makeLibraryAbility(override), status, updatedAt }
}
