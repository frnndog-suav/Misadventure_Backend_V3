import type { TContentReader } from '@/domain/catalog/application/repositories/content-store'
import type { TEditorCard } from '@/domain/catalog/enterprise/value-objects/content'
import type { TCollectionImportPlan } from '.'

/** Sobrepõe apenas unidades aceitas ao estado protegido pela fila do editor. */
export class ImportPreview implements TContentReader {
  private readonly collections = new Map<string, TCollectionImportPlan>()
  private readonly cards = new Map<string, TEditorCard>()
  readonly assetIds = new Set<string>()

  constructor(private readonly current: TContentReader) {}

  acceptCard(entry: TEditorCard): void {
    this.cards.set(entry.card.id, entry)
  }

  acceptCollection(plan: TCollectionImportPlan): void {
    this.collections.set(plan.collection.id, plan)
    for (const entry of plan.cards) this.acceptCard(entry)
    for (const { asset } of plan.fileAssets) this.assetIds.add(asset.id)
  }

  async listCollections() {
    return [
      ...(await this.current.listCollections()),
      ...Array.from(this.collections.values(), ({ collection }) => collection),
    ]
  }

  async findCollection(id: string) {
    return (
      this.collections.get(id)?.collection ?? this.current.findCollection(id)
    )
  }

  async listEditorCards(collectionId: string) {
    return [
      ...(await this.current.listEditorCards(collectionId)),
      ...Array.from(this.cards.values()).filter(
        ({ card }) => card.collectionId === collectionId
      ),
    ]
  }

  async findEditorCard(id: string) {
    return this.cards.get(id) ?? this.current.findEditorCard(id)
  }

  async listAbilities() {
    return [
      ...(await this.current.listAbilities()),
      ...Array.from(this.collections.values()).flatMap(
        (plan) => plan.abilities
      ),
    ]
  }

  async listEditorClasses() {
    return [
      ...(await this.current.listEditorClasses()),
      ...Array.from(this.collections.values()).flatMap(
        ({ classes }) => classes
      ),
    ]
  }
}
