import type { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import type {
  TAttributeCard,
  TClassDefinition,
} from '@/domain/catalog/enterprise/value-objects/card'

/** Cartas de atributo do `starterDeck` da classe (REQ-179). */
export async function findStarterCards(
  catalog: CardCatalog,
  classDefinition: TClassDefinition | null
): Promise<TAttributeCard[]> {
  const cards: TAttributeCard[] = []
  for (const { cardId } of classDefinition?.starterDeck ?? []) {
    const card = await catalog.findCard(cardId)
    if (card?.type === 'attribute') cards.push(card)
  }
  return cards
}

/** Classes publicadas em ordem de `playerClass`, com o deck pré-pronto (REQ-179). */
export async function listHelperClasses(catalog: CardCatalog) {
  return Promise.all(
    (await catalog.listClasses())
      .sort((a, b) =>
        a.playerClass < b.playerClass
          ? -1
          : Number(a.playerClass > b.playerClass)
      )
      .map(async (definition) => ({
        classDefinition: definition,
        attributeCards: await findStarterCards(catalog, definition),
      }))
  )
}
