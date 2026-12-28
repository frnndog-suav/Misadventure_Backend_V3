import { describe, expect, it } from 'vitest'

import { PLAYER_CLASSES } from '@/domain/catalog/enterprise/value-objects/card'

import { helperAvatarId } from '.'

const TABLE = {
  alchemist: 'alquimista',
  artificer: 'artifice',
  bard: 'bardo',
  cleric: 'clerigo',
  druid: 'druida',
  mage: 'mago',
  monk: 'monge',
  ranger: 'patrulheiro',
  rogue: 'ladino',
  sorcerer: 'feiticeira',
  warlock: 'bruxo',
  warrior: 'guerreiro',
}

describe('helperAvatarId', () => {
  it.each(PLAYER_CLASSES)(
    'REQ-309: %s usa o avatar da tabela do contrato',
    (playerClass) => {
      expect(helperAvatarId(playerClass, Object.values(TABLE))).toBe(
        TABLE[playerClass]
      )
    }
  )

  it('REQ-309: id fora da galeria → null', () => {
    expect(helperAvatarId('mage', ['guerreiro'])).toBeNull()
    expect(helperAvatarId('mage', [])).toBeNull()
  })
})
