import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import { type Either, left, right } from '@/core/error/either'
import type { Clock } from '@/core/ports/clock'
import { IdGenerator } from '@/core/ports/id-generator'
import { SeededRng } from '@/core/rng/seeded-rng'
import { listMarketCards } from '@/domain/campaign/application/market-catalog'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import {
  aiSimulationReport,
  aiSimulationRun,
  type TAiSimulationReport,
  type TAiSimulationRequest,
  type TAiSimulationSettings,
} from '@/domain/campaign/enterprise/ai-simulation'
import { Party } from '@/domain/campaign/enterprise/entities/party'
import { marketCandidatesOf } from '@/domain/campaign/enterprise/markets'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { CardNotFoundError } from '@/domain/catalog/application/use-cases/_errors/card-not-found-error'
import { commercialCollectionsOf } from '@/domain/catalog/enterprise/commercial-collections'
import type {
  TCard,
  TClassDefinition,
  TCollection,
  TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'

import { DimensionInvalidError } from '../_errors/dimension-invalid-error'
import { listHelperClasses } from '../list-helper-classes'
import { TakePartyActionUseCase } from '../take-party-action'

export type TSimulateAiCampaignsUseCaseRequest = TAiSimulationRequest & {
  /** Teto e metas vigentes (D-159); a validação do pedido é do parser (REQ-200). */
  settings: TAiSimulationSettings
}

export type TSimulateAiCampaignsUseCaseResponse = Either<
  CardNotFoundError | DimensionInvalidError,
  { report: TAiSimulationReport }
>

/** IDs determinísticos por execução (D-161). */
class RunIds extends IdGenerator {
  private count = 0

  constructor(private readonly run: number) {
    super()
  }

  next(): UniqueEntityID {
    this.count += 1
    return new UniqueEntityID(`simulation-${this.run}-${this.count}`)
  }
}

/**
 * Leituras do catálogo guardadas durante uma simulação (D-165): o conteúdo não
 * muda no meio do pedido e a IA consulta as mesmas cartas a cada vez. Cada
 * chamada recebe a mesma carta de sempre; só as listas são cópias.
 */
class MemoizedCardCatalog extends CardCatalog {
  private readonly collections = new Map<string, Promise<TCollection | null>>()
  private readonly cardsByCollection = new Map<string, Promise<TCard[]>>()
  private readonly cards = new Map<string, Promise<TCard | null>>()
  private readonly classesByName = new Map<
    string,
    Promise<TClassDefinition | null>
  >()
  private allCollections?: Promise<TCollection[]>
  private allClasses?: Promise<TClassDefinition[]>

  constructor(private readonly source: CardCatalog) {
    super()
  }

  private remember<T>(
    store: Map<string, Promise<T>>,
    key: string,
    load: () => Promise<T>
  ): Promise<T> {
    let found = store.get(key)
    if (!found) {
      found = load()
      store.set(key, found)
    }
    return found
  }

  async listCollections(): Promise<TCollection[]> {
    this.allCollections ??= this.source.listCollections()
    return [...(await this.allCollections)]
  }

  findCollection(id: string): Promise<TCollection | null> {
    return this.remember(this.collections, id, () =>
      this.source.findCollection(id)
    )
  }

  async listCards(collectionId: string): Promise<TCard[]> {
    return [
      ...(await this.remember(this.cardsByCollection, collectionId, () =>
        this.source.listCards(collectionId)
      )),
    ]
  }

  findCard(id: string): Promise<TCard | null> {
    return this.remember(this.cards, id, () => this.source.findCard(id))
  }

  async listClasses(): Promise<TClassDefinition[]> {
    this.allClasses ??= this.source.listClasses()
    return [...(await this.allClasses)]
  }

  findClass(playerClass: string): Promise<TClassDefinition | null> {
    return this.remember(this.classesByName, playerClass, () =>
      this.source.findClass(playerClass)
    )
  }
}

/** A simulação roda em memória e nada grava (REQ-197, D-161). */
class NoPersistence extends PartiesRepository {
  private refuse(): never {
    throw new Error('A simulação do laboratório não grava campanhas.')
  }

  create(): Promise<void> {
    return this.refuse()
  }
  save(): Promise<void> {
    return this.refuse()
  }
  findById(): Promise<Party | null> {
    return this.refuse()
  }
  withLockedParty<T>(): Promise<T> {
    return this.refuse()
  }
  findAll(): Promise<Party[]> {
    return this.refuse()
  }
  delete(): Promise<void> {
    return this.refuse()
  }
  findContentInUse(): Promise<{
    collectionIds: ReadonlySet<string>
    cardIds: ReadonlySet<string>
    playerClasses: ReadonlySet<string>
    avatarIds: ReadonlySet<string>
  }> {
    return this.refuse()
  }
}

/**
 * Simular campanhas só de IA (REQ-197 a REQ-199; D-160, D-161): `runs`
 * execuções independentes, a `i` com a semente `seed + i`, preparadas como
 * na criação de grupo e avançadas vez a vez pela política da IA até a
 * primeira conclusão da dimensão ou até `maxRounds` rodadas. Síncrona e em
 * memória; nocautes contados pelos eventos `MemberKnockedOut`.
 */
export class SimulateAiCampaignsUseCase {
  constructor(
    private readonly getGameConfig: GetGameConfigUseCase,
    private readonly source: CardCatalog,
    private readonly clock: Clock
  ) {}

  async execute({
    settings,
    ...request
  }: TSimulateAiCampaignsUseCaseRequest): Promise<TSimulateAiCampaignsUseCaseResponse> {
    const cardCatalog = new MemoizedCardCatalog(this.source)
    const dimension = await cardCatalog.findCard(request.dimensionCardId)
    if (dimension?.type !== 'dimension') return left(new CardNotFoundError())

    const { config } = (await this.getGameConfig.execute()).value
    const cards = await cardCatalog.listCards(dimension.collectionId)
    const simulationCards = new Map(cards.map((card) => [card.id, card]))
    const zones = cards.filter(
      (card): card is TZoneCard => card.type === 'zone'
    )
    const helperClasses = await listHelperClasses(cardCatalog)
    const marketCandidates = marketCandidatesOf(
      await listMarketCards(cardCatalog, commercialCollectionsOf(dimension))
    )

    const runs = []
    for (let index = 0; index < request.runs; index++) {
      const seed = request.seed + index
      const ids = new RunIds(index)
      const created = Party.createAiSimulation(
        {
          aiCount: request.aiCount,
          helperClasses,
          dimension,
          zones,
          dimensionCards: cards,
          marketCandidates,
          config: config.values,
          rngState: SeededRng.fromSeed(seed).state(),
          now: this.clock.now(),
        },
        ids
      )
      if (created.isLeft()) {
        const { dimensionCardId, problems } = created.value
        return left(new DimensionInvalidError(dimensionCardId, problems))
      }
      const party = created.value
      party.provideMarketCandidates(marketCandidates)
      party.startSession(this.clock.now())
      party.pullDomainEvents()

      const actions = new TakePartyActionUseCase(
        new NoPersistence(),
        this.clock,
        cardCatalog,
        ids,
        true,
        true,
        false,
        true,
        simulationCards
      )
      let completed = false
      let rounds = settings.maxRounds
      let knockouts = 0
      while (party.turn.round <= settings.maxRounds) {
        const { round, memberId } = party.turn
        const result = await actions.executeAiTurn(party)
        knockouts += party
          .pullDomainEvents()
          .filter(({ type }) => type === 'MemberKnockedOut').length
        if (result.isLeft()) {
          if (result.value instanceof DimensionInvalidError)
            return left(result.value)
          // A política só escolhe intenções legais (REQ-182): recusa aqui é defeito.
          throw new Error(
            `Simulação: a IA não conseguiu agir (${result.value.code}).`
          )
        }
        if (party.lastDimensionCompletion) {
          completed = true
          rounds = round
          break
        }
        if (party.turn.round === round && party.turn.memberId.equals(memberId))
          throw new Error('Simulação: a vez da IA não avançou.')
      }

      runs.push(
        aiSimulationRun({
          index,
          seed,
          aiCount: request.aiCount,
          completed,
          rounds,
          knockouts,
        })
      )
    }

    return right({ report: aiSimulationReport(request, settings, runs) })
  }
}
