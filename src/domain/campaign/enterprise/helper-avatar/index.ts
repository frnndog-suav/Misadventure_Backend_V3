import type { TPlayerClass } from '@/domain/catalog/enterprise/value-objects/card'

/** Avatar da galeria padrão de cada classe (CONTRATO FEAT-50; REQ-309, D-236). */
const AVATAR_BY_CLASS: Readonly<Record<TPlayerClass, string>> = {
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

/** O avatar do ajudante pela classe; `null` se o id não está na galeria. */
export function helperAvatarId(
  playerClass: TPlayerClass,
  galleryAvatarIds: readonly string[]
): string | null {
  const id = AVATAR_BY_CLASS[playerClass]
  return galleryAvatarIds.includes(id) ? id : null
}
