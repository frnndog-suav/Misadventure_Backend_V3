import { satisfiesEquipmentRestriction } from '@/domain/catalog/enterprise/library-ability'
import type {
  TCard,
  TEnemy,
  TExecutableAbility,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { TContentIssue } from '@/domain/catalog/enterprise/value-objects/content'
import type {
  TLibraryAbility,
  TStoredAbility,
} from '@/domain/catalog/enterprise/value-objects/library-ability'

/**
 * REQ-261 (FEAT-43): as cartas guardam só os ids da lista global; a leitura
 * traz as habilidades resolvidas na ordem dos ids (D-208). Funções puras: a
 * lista entra por parâmetro, quem carrega é o infra ou o caso de uso.
 */

export type TAbilityLibrary = ReadonlyMap<string, TStoredAbility>

export function toAbilityLibrary(
  entries: readonly TStoredAbility[]
): TAbilityLibrary {
  return new Map(entries.map((entry) => [entry.ability.id, entry]))
}

/** A habilidade como a carta a recebe: sem `holder` nem `equipmentRestriction`. */
export function toExecutableAbility(
  ability: TLibraryAbility
): TExecutableAbility {
  const {
    holder: _holder,
    equipmentRestriction: _restriction,
    ...rest
  } = ability
  void _holder
  void _restriction
  return rest
}

type TOwner = Extract<TCard, { type: 'equipment' | 'mount' }> | TEnemy
type TEnchantment = NonNullable<
  Extract<TCard, { type: 'zone' }>['blacksmith']
>['enchantments'][number]

/**
 * Percorre onde a carta guarda habilidades da lista: equipamento, montaria,
 * inimigos (evento de combate, etapa de missão, chefe final) e encantamento
 * `ability` do ferreiro. `owner` e `enchantment` devolvem o item trocado.
 */
function transformCard(
  card: TCard,
  owner: (value: TOwner) => TOwner,
  enchantment: (value: TEnchantment) => TEnchantment
): TCard {
  const enemies = (list: readonly TEnemy[]) =>
    list.map((enemy) => owner(enemy) as TEnemy)
  switch (card.type) {
    case 'equipment':
    case 'mount':
      return owner(card) as TCard
    case 'combatEvent':
      return { ...card, enemies: enemies(card.enemies) }
    case 'zoneQuest':
      return {
        ...card,
        stages: card.stages.map((stage) =>
          stage.type === 'combatEvent'
            ? {
                ...stage,
                combat: {
                  ...stage.combat,
                  enemies: enemies(stage.combat.enemies),
                },
              }
            : stage
        ),
      }
    case 'dimension': {
      const finalBoss = card.completion?.finalBoss
      return card.completion && finalBoss
        ? {
            ...card,
            completion: {
              ...card.completion,
              finalBoss: { ...finalBoss, enemies: enemies(finalBoss.enemies) },
            },
          }
        : card
    }
    case 'zone':
      return card.blacksmith
        ? {
            ...card,
            blacksmith: {
              ...card.blacksmith,
              enchantments: card.blacksmith.enchantments.map(enchantment),
            },
          }
        : card
    case 'attribute':
    case 'item':
    case 'randomEvent':
      return card
    default: {
      const _exhaustive: never = card
      return _exhaustive
    }
  }
}

function resolveIds(
  ids: readonly string[],
  library: TAbilityLibrary
): TExecutableAbility[] {
  // Id repetido é problema de `abilityReferenceIssues`; a leitura traz cada um uma vez.
  return [...new Set(ids)].flatMap((id) => {
    const entry = library.get(id)
    return entry ? [toExecutableAbility(entry.ability)] : []
  })
}

const libraryKey = Symbol('abilityLibrary')
type Equipment = Extract<TCard, { type: 'equipment' }>
export function equipmentAbility(card: Equipment, id: string) {
  return (card as Equipment & { [libraryKey]?: TAbilityLibrary })[
    libraryKey
  ]?.get(id)?.ability
}

/**
 * Preenche `abilities` com as habilidades de `abilityIds` e `ability` do
 * encantamento `ability`. Carta sem `abilityIds` (conteúdo em memória de antes
 * da FEAT-43) fica como está; id que a lista não tem não entra (a referência
 * quebrada é problema de `abilityReferenceIssues`). Idempotente.
 */
export function resolveCardAbilities<T extends TCard>(
  card: T,
  library: TAbilityLibrary
): T {
  // A lista acompanha a leitura do equipamento sem entrar no JSON da carta ou do save.
  if (card.type === 'equipment') {
    if (card.abilityIds === undefined) return card
    const resolved = {
      ...card,
      abilities: resolveIds(card.abilityIds, library),
    }
    return Object.defineProperty(resolved, libraryKey, { value: library }) as T
  }
  return transformCard(
    card,
    (value) =>
      value.abilityIds === undefined
        ? value
        : { ...value, abilities: resolveIds(value.abilityIds, library) },
    (value) => {
      if (value.kind !== 'ability') return value
      const entry = library.get(value.abilityId)
      return entry
        ? { ...value, ability: toExecutableAbility(entry.ability) }
        : value
    }
  ) as T
}

/** O arquivo guarda só `abilityIds`/`abilityId`; `abilities` e `ability` são derivadas. */
export function stripResolvedAbilities<T extends TCard>(card: T): T {
  return transformCard(
    card,
    (value) => {
      if (value.abilityIds === undefined) return value
      const { abilities: _abilities, ...rest } = value
      void _abilities
      return rest as unknown as TOwner
    },
    (value) => {
      if (value.kind !== 'ability') return value
      const { ability: _ability, ...rest } = value
      void _ability
      return rest
    }
  ) as T
}

/**
 * O export traz as habilidades resolvidas (\`abilities\`, \`ability\`) ao lado dos
 * ids, como a leitura; a importação as ignora, como \`imageUrl\`: a verdade é a
 * lista global.
 */
export function withoutResolvedAbilities<T extends Record<string, unknown>>(
  value: T
): T {
  const clean = (node: unknown, parentKey?: string): unknown => {
    if (Array.isArray(node)) return node.map((item) => clean(item, parentKey))
    if (typeof node !== 'object' || node === null) return node
    const record = node as Record<string, unknown>
    const hasIds = Array.isArray(record.abilityIds)
    const isAbilityEnchantment = record.kind === 'ability'
    return Object.fromEntries(
      Object.entries(record)
        .filter(
          ([key]) =>
            !(hasIds && key === 'abilities') &&
            !(isAbilityEnchantment && key === 'ability')
        )
        .map(([key, child]) => [key, clean(child, key)])
    )
  }
  return clean(value) as T
}

/** Um lugar da carta que referencia a lista. */
type TReference = {
  /** Caminho (com pontos) até o campo com os ids ou o id. */
  path: string
  ids: readonly string[]
  /** Quem recebe: o equipamento, a montaria, o inimigo ou o encantamento. */
  target: 'equipment' | 'mount' | 'enemy' | 'enchantment'
  /** Só no equipamento. */
  card?: Extract<TCard, { type: 'equipment' }>
  /** `true` quando é um único `abilityId`. */
  single?: boolean
  /** Só no encantamento `ability` do ferreiro (REQ-262, `usedBy`). */
  enchantment?: { id: string; name: string }
}

function enemyReferences(
  enemies: readonly TEnemy[],
  prefix: string
): TReference[] {
  return enemies.flatMap((enemy, index) =>
    enemy.abilityIds === undefined
      ? []
      : [
          {
            path: `${prefix}.${index}.abilityIds`,
            ids: enemy.abilityIds,
            target: 'enemy' as const,
          },
        ]
  )
}

function referencesOf(card: TCard): TReference[] {
  switch (card.type) {
    case 'equipment':
      return card.abilityIds === undefined
        ? []
        : [
            {
              path: 'abilityIds',
              ids: card.abilityIds,
              target: 'equipment',
              card,
            },
          ]
    case 'mount':
      return card.abilityIds === undefined
        ? []
        : [{ path: 'abilityIds', ids: card.abilityIds, target: 'mount' }]
    case 'combatEvent':
      return enemyReferences(card.enemies, 'enemies')
    case 'zoneQuest':
      return card.stages.flatMap((stage, index) =>
        stage.type === 'combatEvent'
          ? enemyReferences(
              stage.combat.enemies,
              `stages.${index}.combat.enemies`
            )
          : []
      )
    case 'dimension':
      return enemyReferences(
        card.completion?.finalBoss?.enemies ?? [],
        'completion.finalBoss.enemies'
      )
    case 'zone':
      return (card.blacksmith?.enchantments ?? []).flatMap(
        (enchantment, index): TReference[] =>
          enchantment.kind === 'ability'
            ? [
                {
                  path: `blacksmith.enchantments.${index}.abilityId`,
                  ids: [enchantment.abilityId],
                  target: 'enchantment',
                  single: true,
                  enchantment: { id: enchantment.id, name: enchantment.name },
                },
              ]
            : []
      )
    case 'attribute':
    case 'item':
    case 'randomEvent':
      return []
    default: {
      const _exhaustive: never = card
      return _exhaustive
    }
  }
}

/**
 * O que impede a habilidade de ficar neste lugar da carta: `holder` que não
 * serve (README 17.5) ou equipamento fora da `equipmentRestriction` (montaria
 * e inimigo não conferem). `null` = serve.
 */
function incompatibility(
  reference: TReference,
  ability: TLibraryAbility
): 'abilityHolderMismatch' | 'abilityRestricted' | null {
  if (
    reference.target === 'enemy'
      ? ability.holder === 'player'
      : ability.holder === 'enemy'
  ) {
    return 'abilityHolderMismatch'
  }
  if (
    reference.target === 'equipment' &&
    reference.card &&
    !satisfiesEquipmentRestriction(ability.equipmentRestriction, {
      slot: reference.card.slot,
      tags: reference.card.tags,
      rarity: reference.card.rarity,
      classes: reference.card.classRestriction,
      specializations: reference.card.specializationRestriction ?? [],
    })
  ) {
    return 'abilityRestricted'
  }
  return null
}

/**
 * REQ-261: id inexistente ou repetido; `holder: enemy` em equipamento,
 * montaria ou encantamento; `holder: player` em inimigo; equipamento fora da
 * `equipmentRestriction` (montaria e inimigo não conferem). Também
 * `preferredAbilityIds` precisa estar em `abilityIds` (a integridade confere
 * pelas habilidades resolvidas, então aqui só o que a lista decide).
 */
export function abilityReferenceIssues(
  card: TCard,
  library: TAbilityLibrary
): TContentIssue[] {
  const issues: TContentIssue[] = []
  for (const reference of referencesOf(card)) {
    const seen = new Set<string>()
    reference.ids.forEach((id, index) => {
      const path = reference.single
        ? reference.path
        : `${reference.path}.${index}`
      const entry = library.get(id)
      if (!entry) {
        issues.push({ path, reason: 'abilityNotFound' })
        return
      }
      if (seen.has(id)) {
        issues.push({ path, reason: 'duplicateValue' })
        return
      }
      seen.add(id)
      const reason = incompatibility(reference, entry.ability)
      if (reason !== null) issues.push({ path, reason })
    })
  }
  return issues
}

/** Carta publicada só referencia habilidade publicada; rascunho pode referenciar rascunho. */
export function abilityPublicationIssues(
  card: TCard,
  library: TAbilityLibrary
): TContentIssue[] {
  return referencesOf(card).flatMap((reference) =>
    reference.ids.flatMap((id, index): TContentIssue[] =>
      library.get(id)?.status === 'draft'
        ? [
            {
              path: reference.single
                ? reference.path
                : `${reference.path}.${index}`,
              reason: 'abilityNotPublished',
            },
          ]
        : []
    )
  )
}

/** Onde a carta cita uma habilidade da lista (REQ-262, `usedBy`). */
export type TAbilityUse = Readonly<{
  abilityId: string
  /** Só no encantamento `ability` do ferreiro. */
  enchantment?: Readonly<{ id: string; name: string }>
}>

/** Cada citação da carta à lista, sem repetir o mesmo par (habilidade, encantamento). */
export function abilityUses(card: TCard): TAbilityUse[] {
  const seen = new Set<string>()
  return referencesOf(card).flatMap(({ ids, enchantment }) =>
    ids.flatMap((abilityId): TAbilityUse[] => {
      const key = `${abilityId}|${enchantment?.id ?? ''}`
      if (seen.has(key)) return []
      seen.add(key)
      return [enchantment ? { abilityId, enchantment } : { abilityId }]
    })
  )
}

/** Campos do corpo da habilidade que a edição viva pode quebrar (REQ-262). */
const EDIT_FIELD = {
  abilityHolderMismatch: 'holder',
  abilityRestricted: 'equipmentRestriction',
} as const

/**
 * REQ-262: a carta usa a habilidade `ability` (versão nova do `PUT`); devolve
 * os campos da **habilidade** que a deixariam inválida ali (`holder`,
 * `equipmentRestriction`, `amplify` em inimigo, README 17.2 regra 8), vazio =
 * a carta continua válida. Só olha as citações a `ability.id`.
 */
export function abilityEditFields(
  card: TCard,
  ability: TLibraryAbility
): ('holder' | 'equipmentRestriction' | 'amplify')[] {
  const fields = new Set<'holder' | 'equipmentRestriction' | 'amplify'>()
  for (const reference of referencesOf(card)) {
    if (!reference.ids.includes(ability.id)) continue
    const reason = incompatibility(reference, ability)
    if (reason !== null) fields.add(EDIT_FIELD[reason])
    if (reference.target === 'enemy' && ability.amplify) fields.add('amplify')
  }
  return [...fields]
}
