import {
  ContentStore,
  type TContentReader,
} from '@/domain/catalog/application/repositories/content-store'
import {
  specializationCitationIssues,
  validateClassCandidate,
} from '@/domain/catalog/enterprise/class-validation'
import type {
  TCard,
  TClassDefinition,
} from '@/domain/catalog/enterprise/value-objects/card'
import type {
  TContentIssue,
  TContentStatus,
  TEditorCard,
} from '@/domain/catalog/enterprise/value-objects/content'
import { loadAllCards } from './all-cards'

/**
 * Problemas da classe candidata (REQ-38) contra o conteúdo do `store`.
 * `replacedPlayerClass` = o `playerClass` que ela já tinha (fica fora das
 * outras classes). Com o `playerClass` já usado por outra classe, o nome
 * repetido não é problema à parte: a repetição vira 409 no caso de uso.
 * `assetIds` = assets existentes, para conferir `artAssetId` (REQ-229).
 */
export async function checkClassCandidate(
  contentStore: ContentStore,
  candidate: TClassDefinition,
  status: TContentStatus,
  replacedPlayerClass?: string,
  assetIds?: ReadonlySet<string>
): Promise<TContentIssue[]> {
  const others = (await contentStore.listEditorClasses()).filter(
    ({ classDefinition }) =>
      classDefinition.playerClass !== replacedPlayerClass &&
      classDefinition.playerClass !== candidate.playerClass
  )

  const cards: TEditorCard[] = []
  for (const { cardId } of candidate.starterDeck) {
    const entry = await contentStore.findEditorCard(cardId)
    if (entry) cards.push(entry)
  }

  const issues = validateClassCandidate({
    candidate,
    status,
    others,
    cards,
    assetIds,
  })
  if (candidate.specializations?.some((option) => option.effects.length > 0)) {
    issues.push(
      ...specializationCitationIssues(
        candidate,
        status,
        await loadAllCards(contentStore)
      )
    )
  }
  return issues
}

/** `playerClass` já usado por outra classe do conteúdo todo (rascunho ou publicada). */
export async function isPlayerClassTaken(
  contentStore: ContentStore,
  playerClass: string
): Promise<boolean> {
  return (await contentStore.findEditorClass(playerClass)) !== null
}

export async function loadRestrictionClasses(
  store: TContentReader,
  card: TCard
): Promise<TClassDefinition[]> {
  if (card.type !== 'equipment' || !card.specializationRestriction?.length)
    return []
  return (await store.listEditorClasses()).map(
    ({ classDefinition }) => classDefinition
  )
}
