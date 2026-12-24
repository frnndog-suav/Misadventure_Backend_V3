import { abilityDurationIssues } from '../_shared/editor-ability'
import {
  readAbilities,
  planAbilities,
  type AbilityImportPorts,
} from './abilities'
import type { TStoredAbility } from '@/domain/catalog/enterprise/value-objects/library-ability'
import { type Either, left, right } from '@/core/error/either'
import {
  abilityPublicationIssues,
  abilityReferenceIssues,
  resolveCardAbilities,
  toAbilityLibrary,
  withoutResolvedAbilities,
  type TAbilityLibrary,
} from '@/domain/catalog/enterprise/ability-references'
import { AssetStorage, thumbnailId } from '@/core/ports/asset-storage'
import { ContentHasher } from '@/core/ports/content-hasher'
import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { breaksCommercialCollectionReferences } from '@/domain/catalog/enterprise/commercial-collections'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { CardInputParser } from '@/domain/catalog/application/repositories/card-input-parser'
import {
  parseAssetFile,
  type TParsedAssetFile,
} from '@/domain/catalog/application/use-cases/_shared/asset-file'
import { loadAssetIds } from '@/domain/catalog/application/use-cases/_shared/asset-ids'
import { ClassInputParser } from '@/domain/catalog/application/repositories/class-input-parser'
import {
  ContentStore,
  type TContentReader,
} from '@/domain/catalog/application/repositories/content-store'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInUseError } from '@/domain/catalog/application/use-cases/_errors/content-in-use-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { ContentReferencedError } from '@/domain/catalog/application/use-cases/_errors/content-referenced-error'
import { commercialCollectionPublicationIssues } from '@/domain/catalog/enterprise/commercial-collections'
import {
  checkCatalogIntegrity,
  isEventDeckCard,
  isRewardCard,
} from '@/domain/catalog/enterprise/catalog-integrity'
import {
  loadAllCards,
  statusById,
} from '@/domain/catalog/application/use-cases/_shared/all-cards'
import {
  buildCard,
  isCitedInBlacksmith,
  isCitedInMarketStock,
  isCitedInStable,
  isCitedInRewardDeck,
  effectCitationPublicationIssues,
  combatDeckPublicationIssues,
  refinementPublicationIssues,
  rewardDeckPublicationIssues,
  questPublicationIssues,
  sortByCardId,
  toContentPath,
} from '@/domain/catalog/enterprise/card-validation'
import {
  breaksSpecializationReferences,
  specializationCitationIssues,
  validateClassCandidate,
} from '@/domain/catalog/enterprise/class-validation'
import { parseCollectionInput } from '@/domain/catalog/enterprise/collection-input'
import { inputEnemyPaths } from '@/domain/catalog/enterprise/enemy-blocks'
import type {
  TCard,
  TClassDefinition,
} from '@/domain/catalog/enterprise/value-objects/card'
import {
  isContentStatus,
  isRecord,
  SLUG_PATTERN,
  type TClassInput,
  type TCollectionInput,
  type TContentIssue,
  type TContentStatus,
  type TEditorCard,
  type TEditorClass,
} from '@/domain/catalog/enterprise/value-objects/content'

export type TImportCollectionUseCaseRequest = {
  /** Arquivo cru (`CollectionExport`). */
  body: unknown
  /** Parâmetro `replace` cru: ausente, `'true'` ou `'false'`. */
  replace?: unknown
}

export type TImportCollectionUseCaseResponse = Either<
  | ContentInvalidError
  | ContentIdTakenError
  | ContentInUseError
  | ContentReferencedError,
  { collectionId: string; cardCount: number; classCount: number }
>

type TParsedCard = {
  index: number
  card: TCard
  status: TContentStatus | null
  /** O corpo enviado, para localizar os problemas (REQ-296). */
  input: object
}

type TParsedClass = {
  index: number
  definition: TClassDefinition
  status: TContentStatus
}

export type TCollectionImportPlan = {
  collection: TCollectionInput
  cards: TEditorCard[]
  classes: TEditorClass[]
  abilities: TStoredAbility[]
  fileAssets: TParsedAssetFile[]
  replaceExisting: boolean
}

/**
 * REQ-48. Valida o arquivo inteiro antes de gravar (todos os problemas
 * juntos, 400); depois confere os ids já usados (409), o conteúdo da coleção
 * substituída usado por save (409 `CONTENT_IN_USE`, REQ-39) ou por classe de
 * outra coleção (409 `CONTENT_REFERENCED`, D-60) e grava. Os problemas das
 * cartas dependem da coleção do arquivo e só aparecem quando ela é válida; as
 * regras das classes (REQ-38) só são conferidas quando o resto do arquivo está
 * sem problemas, porque dependem das cartas do arquivo. REQ-210 (D-178): os
 * `assets` do arquivo entram na mesma validação e só são gravados, antes da
 * coleção, depois de tudo conferido.
 */
export class ImportCollectionUseCase {
  constructor(
    private readonly contentStore: ContentStore,
    private readonly cardInputParser: CardInputParser,
    private readonly classInputParser: ClassInputParser,
    private readonly partiesRepository: PartiesRepository,
    private readonly assetCatalog?: AssetCatalog,
    private readonly assetStorage?: AssetStorage,
    private readonly contentHasher?: ContentHasher,
    private readonly thumbnailGenerator?: ThumbnailGenerator,
    private readonly abilityPorts?: AbilityImportPorts
  ) {}

  async execute(
    request: TImportCollectionUseCaseRequest
  ): Promise<TImportCollectionUseCaseResponse> {
    const result = await this.evaluate(request)
    if (result.isLeft()) return left(result.value)
    const plan = result.value
    const { collection, cards, classes, fileAssets, replaceExisting } = plan
    if (
      replaceExisting &&
      (await this.contentStore.findCollection(collection.id))
    ) {
      const blocked = await this.checkReplacement(
        collection.id,
        cards,
        await this.classesOutside(this.contentStore, collection.id),
        (await loadAllCards(this.contentStore)).filter(
          ({ card }) => card.collectionId !== collection.id
        )
      )
      if (blocked) return left(blocked)
    }
    await this.saveMissingAssets(fileAssets)
    await this.contentStore.importCollection(plan, replaceExisting)
    return right({
      collectionId: collection.id,
      cardCount: cards.length,
      classCount: classes.length,
    })
  }

  async evaluate(
    { body, replace }: TImportCollectionUseCaseRequest,
    contentStore: TContentReader = this.contentStore,
    simulatedAssets: ReadonlySet<string> = new Set()
  ): Promise<
    Either<ContentInvalidError | ContentIdTakenError, TCollectionImportPlan>
  > {
    if (!isRecord(body)) {
      return left(
        new ContentInvalidError([{ path: '', reason: 'notAnObject' }])
      )
    }

    const issues: TContentIssue[] = []

    if (body.formatVersion !== 1 && body.formatVersion !== 2) {
      issues.push({ path: 'formatVersion', reason: 'unsupportedFormatVersion' })
    }

    const collection = this.readCollection(body.collection, issues)
    const fileAssets = await this.readAssets(body.assets, issues)

    // REQ-82 (D-91): cartas das outras coleções citadas em `rewardDecks`.
    const outside = collection
      ? (await loadAllCards(contentStore)).filter(
          ({ card }) => card.collectionId !== collection.id
        )
      : []

    const assetIds = withFileAssets(
      await loadAssetIds(this.assetCatalog),
      fileAssets,
      simulatedAssets
    )

    if (
      collection?.coverAssetId &&
      assetIds &&
      !assetIds.has(collection.coverAssetId)
    ) {
      issues.push({
        path: 'collection.coverAssetId',
        reason: 'assetNotFound',
      })
    }

    const otherClasses = collection
      ? await this.classesOutside(contentStore, collection.id)
      : []
    const classIssues: TContentIssue[] = []
    let parsedClasses: TParsedClass[] = []
    if (body.classes !== undefined) {
      if (!Array.isArray(body.classes)) {
        classIssues.push({ path: 'classes', reason: 'invalidFormat' })
      } else {
        parsedClasses = this.readClasses(body.classes, collection, classIssues)
      }
    }

    const taken: TContentIssue[] = []
    const definitions = [
      ...parsedClasses.map(({ definition }) => definition),
      ...otherClasses.map(({ classDefinition }) => classDefinition),
    ]
    const current = toAbilityLibrary(await contentStore.listAbilities())
    const changes = readAbilities(
      body.abilities,
      this.abilityPorts,
      current,
      definitions,
      replace === 'true',
      issues,
      taken
    )
    const library = new Map(current)
    for (const [id, { entry }] of changes) library.set(id, entry)
    let parsedCards: TParsedCard[] = []
    if (!Array.isArray(body.cards)) {
      issues.push({ path: 'cards', reason: 'invalidFormat' })
    } else {
      parsedCards = this.readCards(
        body.cards,
        collection,
        issues,
        outside.map(({ card }) => card),
        (await contentStore.listCollections()).map(({ id }) => id),
        assetIds,
        library,
        definitions
      )
      const editorCards = [
        ...outside,
        ...parsedCards.flatMap(({ card, status }) =>
          status ? [{ status, card }] : []
        ),
      ]
      const statuses = statusById(editorCards)
      const knownCards = [
        ...outside.map(({ card }) => card),
        ...parsedCards.map(({ card }) => card),
      ]
      const knownIds = new Set(knownCards.map((card) => card.id))
      for (const { index, entry } of changes.values()) {
        const problems = await abilityDurationIssues(entry.ability, (id) =>
          Promise.resolve(knownIds.has(id))
        )
        for (const issue of problems)
          issues.push({
            ...issue,
            path: 'abilities.' + index + '.' + issue.path,
          })
      }
      for (const { index, card, status } of parsedCards) {
        if (status !== 'published') continue
        for (const issue of [
          ...commercialCollectionPublicationIssues(card, editorCards),
          ...rewardDeckPublicationIssues(card, statuses),
          ...questPublicationIssues(card, editorCards),
          ...refinementPublicationIssues(card),
          ...combatDeckPublicationIssues(card, knownCards),
          ...effectCitationPublicationIssues(card, knownCards),
        ]) {
          issues.push({ ...issue, path: `cards.${index}.card.${issue.path}` })
        }
      }
    }

    issues.push(...classIssues)

    if (replace !== undefined && replace !== 'true' && replace !== 'false') {
      issues.push({ path: 'replace', reason: 'invalidReplace' })
    }

    if (issues.length === 0 && collection) {
      issues.push(
        ...(await this.checkClassRules(
          contentStore,
          collection,
          parsedCards,
          parsedClasses,
          assetIds
        ))
      )
    }

    if (issues.length > 0 || !collection) {
      return left(new ContentInvalidError(issues))
    }

    const replaceExisting = replace === 'true'

    if (
      !replaceExisting &&
      (await contentStore.findCollection(collection.id))
    ) {
      taken.push({ path: 'collection.id', reason: 'idTaken' })
    }
    for (const { index, card } of parsedCards) {
      const other = await contentStore.findEditorCard(card.id)
      if (other && other.card.collectionId !== collection.id) {
        taken.push({ path: `cards.${index}.card.id`, reason: 'idTaken' })
      }
    }

    const seenClasses = new Set<string>()
    for (const { index, definition } of parsedClasses) {
      if (
        seenClasses.has(definition.playerClass) ||
        otherClasses.some(
          (entry) =>
            entry.classDefinition.playerClass === definition.playerClass
        )
      ) {
        taken.push({
          path: `classes.${index}.classDefinition.playerClass`,
          reason: 'idTaken',
        })
      }
      seenClasses.add(definition.playerClass)
    }
    if (taken.length > 0) return left(new ContentIdTakenError(taken))

    const cards: TEditorCard[] = parsedCards.flatMap(({ card, status }) =>
      status ? [{ status, card }] : []
    )
    const classes: TEditorClass[] = parsedClasses.map(
      ({ definition, status }) => ({ status, classDefinition: definition })
    )
    const abilities = planAbilities(changes, current, cards, outside)
    if (abilities instanceof ContentInvalidError) return left(abilities)
    return right({
      collection,
      cards,
      classes,
      abilities,
      fileAssets,
      replaceExisting,
    })
  }

  async saveBatchUnit(plan: TCollectionImportPlan): Promise<boolean> {
    const undo: (() => Promise<void>)[] = []
    try {
      await this.saveMissingAssets(plan.fileAssets, undo)
      // A inclusão da coleção só fica visível após a troca atômica da pasta.
      await this.contentStore.importCollection(plan, false)
      return true
    } catch (writeError) {
      const rollbackErrors: unknown[] = []
      for (const restore of undo.reverse()) {
        try {
          await restore()
        } catch (error) {
          rollbackErrors.push(error)
        }
      }
      if (rollbackErrors.length > 0) {
        throw new AggregateError(
          [writeError, ...rollbackErrors],
          'Falha ao reverter a unidade de importação.'
        )
      }
      return false
    }
  }

  /**
   * `assets` do arquivo (`assets.N`, REQ-210): só os válidos, sem repetir
   * `id`. Ausente = []. Sem as portas de armazenamento e hash, ignorados.
   * REQ-236: o asset que ainda falta no servidor gera a miniatura aqui; se ela
   * não sai, o item é `invalidAsset` (nada é gravado).
   */
  private async readAssets(
    raw: unknown,
    issues: TContentIssue[]
  ): Promise<TParsedAssetFile[]> {
    if (raw === undefined || !this.assetStorage || !this.contentHasher) {
      return []
    }
    if (!Array.isArray(raw)) {
      issues.push({ path: 'assets', reason: 'invalidFormat' })
      return []
    }

    const hasher = this.contentHasher
    const parsed = new Map<string, TParsedAssetFile>()
    for (const [index, entry] of (raw as unknown[]).entries()) {
      const path = `assets.${index}`
      if (!isRecord(entry)) {
        issues.push({ path, reason: 'notAnObject' })
        continue
      }
      const file = parseAssetFile(entry, (bytes) => hasher.sha256Hex(bytes))
      if (!file) {
        issues.push({ path, reason: 'invalidAsset' })
        continue
      }
      if (parsed.has(file.asset.id)) continue
      if (await this.isMissing(file.asset.id)) {
        const thumbnail = await this.thumbnailGenerator?.generate(file.bytes)
        if (thumbnail === null) {
          issues.push({ path, reason: 'invalidAsset' })
          continue
        }
        file.thumbnail = thumbnail
      }
      parsed.set(file.asset.id, file)
    }
    return [...parsed.values()]
  }

  /** Falta o registro ou o arquivo do asset no servidor (precisa ser gravado). */
  private async isMissing(id: string): Promise<boolean> {
    return (
      !(await this.assetCatalog?.find(id)) ||
      !(await this.assetStorage?.exists(id))
    )
  }

  /** Grava o arquivo e o registro dos que faltam; regrava o arquivo que sumiu do armazenamento. */
  private async saveMissingAssets(
    files: readonly TParsedAssetFile[],
    undo?: (() => Promise<void>)[]
  ): Promise<void> {
    const catalog = this.assetCatalog
    const storage = this.assetStorage
    if (!catalog || !storage) return
    for (const { asset, bytes, thumbnail } of files) {
      const existing = await catalog.find(asset.id)
      if (!existing || !(await storage.exists(asset.id))) {
        if (undo) {
          const previous = await storage.get(asset.id)
          undo.push(() =>
            previous
              ? storage.put(asset.id, previous)
              : storage.delete(asset.id)
          )
        }
        await storage.put(asset.id, bytes)
        if (thumbnail) {
          const thumbId = thumbnailId(asset.id)
          const previousThumb = undo ? await storage.get(thumbId) : null
          undo?.push(() =>
            previousThumb
              ? storage.put(thumbId, previousThumb)
              : storage.delete(thumbId)
          )
          await storage.put(thumbId, thumbnail)
        }
      }
      if (!existing) {
        await catalog.save(asset)
        undo?.push(() => catalog.delete(asset.id))
      }
    }
  }

  /** As classes das outras coleções (as da coleção do arquivo são trocadas junto). */
  private async classesOutside(
    contentStore: TContentReader,
    collectionId: string
  ): Promise<TEditorClass[]> {
    return (await contentStore.listEditorClasses()).filter(
      ({ classDefinition }) => classDefinition.collectionId !== collectionId
    )
  }

  /**
   * A coleção que o `replace` troca: carta ou classe dela usada por save →
   * `CONTENT_IN_USE`; carta que some e está no `starterDeck` de classe de
   * outra coleção → `CONTENT_REFERENCED`.
   */
  private async checkReplacement(
    collectionId: string,
    replacement: readonly TEditorCard[],
    otherClasses: readonly TEditorClass[],
    outside: readonly TEditorCard[]
  ): Promise<ContentInUseError | ContentReferencedError | null> {
    const oldCards = await this.contentStore.listEditorCards(collectionId)
    const oldCardIds = oldCards.map(({ card }) => card.id)
    const keptCards = replacement.map(({ card }) => card)
    const outsideCards = outside.map(({ card }) => card)
    const oldClasses = (await this.contentStore.listEditorClasses()).filter(
      ({ classDefinition }) => classDefinition.collectionId === collectionId
    )
    const inUse = await this.partiesRepository.findContentInUse()
    if (
      inUse.collectionIds.has(collectionId) ||
      oldCardIds.some((id) => inUse.cardIds.has(id)) ||
      oldClasses.some(({ classDefinition }) =>
        inUse.playerClasses.has(classDefinition.playerClass)
      )
    ) {
      return new ContentInUseError()
    }

    if (
      breaksCommercialCollectionReferences(
        collectionId,
        [...outside, ...oldCards],
        replacement
      )
    ) {
      return new ContentReferencedError('commercialCollection')
    }

    const kept = new Set(keptCards.map((card) => card.id))
    const removed = new Set(oldCardIds.filter((id) => !kept.has(id)))
    if (
      otherClasses.some(({ classDefinition }) =>
        classDefinition.starterDeck.some((entry) => removed.has(entry.cardId))
      )
    ) {
      return new ContentReferencedError()
    }
    // REQ-82, D-91: carta que some, ou que fica com tipo fora do deck de
    // recompensas, e é citada por dimensão de outra coleção.
    const leaving = new Set([
      ...removed,
      ...keptCards.filter((card) => !isRewardCard(card)).map((card) => card.id),
    ])
    const leavingEvents = new Set([
      ...removed,
      ...keptCards
        .filter((card) => !isEventDeckCard(card))
        .map((card) => card.id),
    ])
    if (
      isCitedInRewardDeck(outsideCards, leaving, 'reward') ||
      isCitedInRewardDeck(outsideCards, leavingEvents, 'event')
    ) {
      return new ContentReferencedError('rewardDeck')
    }
    // REQ-136: carta que some, ou deixa de ser item com `stockPrice`, e está
    // no estoque do mercado de zona de outra coleção.
    const leavingStock = new Set([
      ...removed,
      ...keptCards
        .filter((card) => card.type !== 'item' || card.stockPrice === null)
        .map((card) => card.id),
    ])
    if (isCitedInMarketStock(outsideCards, leavingStock)) {
      return new ContentReferencedError('marketStock')
    }
    // REQ-155: montaria que some, ou deixa de ser montaria, e está no
    // Estábulo de zona de outra coleção.
    const leavingStable = new Set([
      ...removed,
      ...keptCards
        .filter((card) => card.type !== 'mount')
        .map((card) => card.id),
    ])
    if (isCitedInStable(outsideCards, leavingStable)) {
      return new ContentReferencedError('stable')
    }
    // REQ-145: carta que some ou deixa de ser material/equipamento e é usada por conteúdo de outra coleção.
    const leavingBlacksmith = new Set([
      ...removed,
      ...keptCards
        .filter((card) =>
          card.type === 'item'
            ? card.itemCategory !== 'material'
            : card.type !== 'equipment'
        )
        .map((card) => card.id),
    ])
    if (isCitedInBlacksmith(outsideCards, leavingBlacksmith)) {
      return new ContentReferencedError('blacksmith')
    }
    if (
      breaksSpecializationReferences(
        otherClasses,
        [...outside, ...oldCards],
        [...outside, ...replacement]
      )
    ) {
      return new ContentReferencedError('specialization')
    }
    return null
  }

  private readCollection(
    raw: unknown,
    issues: TContentIssue[]
  ): TCollectionInput | null {
    if (!isRecord(raw)) {
      issues.push({ path: 'collection', reason: 'notAnObject' })
      return null
    }
    const parsed = parseCollectionInput(raw)
    if (parsed.isLeft()) {
      issues.push(
        ...parsed.value.map((issue) => ({
          ...issue,
          path: `collection.${issue.path}`,
        }))
      )
      return null
    }
    return parsed.value
  }

  private readClasses(
    entries: readonly unknown[],
    collection: TCollectionInput | null,
    issues: TContentIssue[]
  ): TParsedClass[] {
    const parsedClasses: TParsedClass[] = []

    entries.forEach((entry, index) => {
      const base = `classes.${index}`
      if (!isRecord(entry)) {
        issues.push({ path: base, reason: 'notAnObject' })
        return
      }

      const status = isContentStatus(entry.status) ? entry.status : null
      if (!status) {
        issues.push({ path: `${base}.status`, reason: 'unknownStatus' })
      }
      const definitionPath = `${base}.classDefinition`
      if (!isRecord(entry.classDefinition)) {
        issues.push({ path: definitionPath, reason: 'notAnObject' })
        return
      }
      if (!collection) return

      const raw = entry.classDefinition
      const sameCollection = raw.collectionId === collection.id
      if (!sameCollection) {
        issues.push({
          path: `${definitionPath}.collectionId`,
          reason: 'collectionMismatch',
        })
      }

      const parsed = this.classInputParser.parse(
        Object.fromEntries(
          Object.entries(raw).filter(
            // `imageUrl` e `thumbnailUrl` só existem na resposta (REQ-229, REQ-237): o export as traz e o import as ignora.
            ([key]) =>
              key !== 'collectionId' &&
              key !== 'imageUrl' &&
              key !== 'thumbnailUrl'
          )
        )
      )
      if (parsed.isLeft()) {
        issues.push(
          ...parsed.value.map((issue) => ({
            ...issue,
            path:
              issue.path === ''
                ? definitionPath
                : `${definitionPath}.${issue.path}`,
          }))
        )
        return
      }

      if (status && sameCollection) {
        parsedClasses.push({
          index,
          definition: classOf(parsed.value, collection.id),
          status,
        })
      }
    })

    return parsedClasses
  }

  /**
   * Regras de REQ-38 de cada classe contra as cartas do arquivo e as das
   * outras coleções, e contra as classes de outras coleções e as anteriores do
   * arquivo (a repetição recai sobre a que vem depois).
   */
  private async checkClassRules(
    contentStore: TContentReader,
    collection: TCollectionInput,
    parsedCards: readonly TParsedCard[],
    parsedClasses: readonly TParsedClass[],
    assetIds: ReadonlySet<string> | undefined
  ): Promise<TContentIssue[]> {
    const issues: TContentIssue[] = []
    const fileCards = new Map<string, TEditorCard>(
      parsedCards.flatMap(({ card, status }) =>
        status ? [[card.id, { status, card }] as const] : []
      )
    )
    const outside = await this.classesOutside(contentStore, collection.id)
    const prefix = `${collection.id}.`
    const specializationCards = parsedClasses.some(({ definition }) =>
      definition.specializations?.some(({ effects }) => effects.length > 0)
    )
      ? [
          ...(await loadAllCards(contentStore)).filter(
            ({ card }) => card.collectionId !== collection.id
          ),
          ...fileCards.values(),
        ]
      : []

    for (const [
      position,
      { index, definition, status },
    ] of parsedClasses.entries()) {
      const cards: TEditorCard[] = []
      for (const { cardId } of definition.starterDeck) {
        const entry =
          fileCards.get(cardId) ??
          (cardId.startsWith(prefix)
            ? null
            : await contentStore.findEditorCard(cardId))
        if (entry) cards.push(entry)
      }
      const before: TEditorClass[] = parsedClasses
        .slice(0, position)
        .map((previous) => ({
          status: previous.status,
          classDefinition: previous.definition,
        }))
      const others = [...outside, ...before].filter(
        ({ classDefinition }) =>
          classDefinition.playerClass !== definition.playerClass
      )

      for (const issue of [
        ...validateClassCandidate({
          candidate: definition,
          status,
          others,
          cards,
          assetIds,
        }),
        ...specializationCitationIssues(
          definition,
          status,
          specializationCards
        ),
      ]) {
        issues.push({
          ...issue,
          path: `classes.${index}.classDefinition.${issue.path}`,
        })
      }
    }

    return issues
  }

  private readCards(
    entries: readonly unknown[],
    collection: TCollectionInput | null,
    issues: TContentIssue[],
    referenceCards: readonly TCard[],
    referenceCollectionIds: readonly string[],
    assetIds: ReadonlySet<string> | undefined,
    abilityLibrary: TAbilityLibrary,
    classes: readonly TClassDefinition[]
  ): TParsedCard[] {
    const parsedCards: TParsedCard[] = []
    const seenIds = new Set<string>()

    entries.forEach((entry, index) => {
      const base = `cards.${index}`
      if (!isRecord(entry)) {
        issues.push({ path: base, reason: 'notAnObject' })
        return
      }

      const status = isContentStatus(entry.status) ? entry.status : null
      if (!status) {
        issues.push({ path: `${base}.status`, reason: 'unknownStatus' })
      }
      if (!isRecord(entry.card)) {
        issues.push({ path: `${base}.card`, reason: 'notAnObject' })
        return
      }
      if (!collection) return

      const raw = entry.card
      const idPath = `${base}.card.id`
      if (raw.collectionId !== collection.id) {
        issues.push({
          path: `${base}.card.collectionId`,
          reason: 'collectionMismatch',
        })
      }

      const prefix = `${collection.id}.`
      const id = raw.id
      if (
        typeof id !== 'string' ||
        !id.startsWith(prefix) ||
        !SLUG_PATTERN.test(id.slice(prefix.length))
      ) {
        issues.push({ path: idPath, reason: 'invalidIdFormat' })
        return
      }
      if (seenIds.has(id)) {
        issues.push({ path: idPath, reason: 'duplicateId' })
        return
      }
      seenIds.add(id)

      const parsed = this.cardInputParser.parse(
        {
          ...Object.fromEntries(
            Object.entries(withoutResolvedAbilities(raw)).filter(
              // `imageUrl` e `thumbnailUrl` só existem na resposta (REQ-208, REQ-237): o export as traz e o import as ignora.
              ([key]) =>
                key !== 'id' &&
                key !== 'collectionId' &&
                key !== 'imageUrl' &&
                key !== 'thumbnailUrl'
            )
          ),
          slug: id.slice(prefix.length),
        },
        { legacyArrowSides: true }
      )
      if (parsed.isLeft()) {
        issues.push(
          ...parsed.value.map((issue) => ({
            ...issue,
            path:
              issue.path === ''
                ? `${base}.card`
                : issue.path === 'slug'
                  ? idPath
                  : `${base}.card.${issue.path}`,
          }))
        )
        return
      }

      const card = resolveCardAbilities(
        buildCard(parsed.value, collection.id),
        abilityLibrary
      )
      for (const issue of inputEnemyPaths(
        () => parsed.value,
        [
          ...abilityReferenceIssues(card, abilityLibrary),
          ...(status === 'published'
            ? abilityPublicationIssues(card, abilityLibrary)
            : []),
        ],
        'path'
      )) {
        issues.push({ ...issue, path: `${base}.card.${issue.path}` })
      }
      parsedCards.push({ index, card, status, input: parsed.value })
    })

    if (collection) {
      const byId = new Map(parsedCards.map((entry) => [entry.card.id, entry]))
      const integrity = checkCatalogIntegrity({
        classes,
        collections: [collection],
        cards: sortByCardId(parsedCards.map(({ card }) => card)),
        referenceCards,
        referenceCollectionIds,
        assetIds,
      })
      for (const issue of inputEnemyPaths(
        ({ cardId }) => byId.get(cardId ?? '')?.input ?? {},
        integrity,
        'field'
      )) {
        if (issue.cardId === null) continue
        // `id` e `collectionId` já foram conferidos acima.
        if (issue.field === 'id' || issue.field === 'collectionId') continue
        issues.push({
          path: `cards.${byId.get(issue.cardId)?.index}.card.${toContentPath(issue.field)}`,
          reason: issue.reason,
        })
      }
    }

    return parsedCards
  }
}

/** Assets do servidor mais os válidos do arquivo; `undefined` = não confere (REQ-208). */
function withFileAssets(
  serverIds: ReadonlySet<string> | undefined,
  files: readonly TParsedAssetFile[],
  simulatedAssets: ReadonlySet<string>
): ReadonlySet<string> | undefined {
  if (!serverIds) return undefined
  return new Set([
    ...serverIds,
    ...simulatedAssets,
    ...files.map(({ asset }) => asset.id),
  ])
}

function classOf(input: TClassInput, collectionId: string): TClassDefinition {
  return { ...input, collectionId }
}
