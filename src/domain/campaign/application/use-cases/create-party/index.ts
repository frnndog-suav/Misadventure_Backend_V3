import { type Either, left, right } from '@/core/error/either'
import type { Clock } from '@/core/ports/clock'
import type { IdGenerator } from '@/core/ports/id-generator'
import type { SeedGenerator } from '@/core/ports/seed-generator'
import { SeededRng } from '@/core/rng/seeded-rng'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { Party } from '@/domain/campaign/enterprise/entities/party'
import { marketCandidatesOf } from '@/domain/campaign/enterprise/markets'
import { listMarketCards } from '@/domain/campaign/application/market-catalog'
import { commercialCollectionsOf } from '@/domain/catalog/enterprise/commercial-collections'
import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { PlayerUploadsRepository } from '@/domain/catalog/application/repositories/player-uploads-repository'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import type {
  TCard,
  TDimensionCard,
  TZoneCard,
} from '@/domain/catalog/enterprise/value-objects/card'
import type { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'

import { DimensionInvalidError } from '../_errors/dimension-invalid-error'
import { PartyInvalidError } from '../_errors/party-invalid-error'
import { findStarterCards, listHelperClasses } from '../list-helper-classes'

export interface TCreatePartyUseCaseRequest {
  /** Corpo do POST, ainda não validado (REQ-17 inclui `invalidBody`). */
  body: unknown
}

export type TCreatePartyUseCaseResponse = Either<
  PartyInvalidError | DimensionInvalidError,
  { party: Party }
>

/**
 * Criar grupo já preparado (REQ-16, REQ-17, REQ-23, REQ-31 a REQ-36);
 * grava ao terminar com sucesso (REQ-25). Só o conteúdo publicado entra
 * (`CardCatalog`, REQ-41).
 */
export class CreatePartyUseCase {
  constructor(
    private readonly partiesRepository: PartiesRepository,
    private readonly getGameConfig: GetGameConfigUseCase,
    private readonly cardCatalog: CardCatalog,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly seeds: SeedGenerator,
    private readonly avatarCatalog: AvatarCatalog,
    private readonly playerUploads: PlayerUploadsRepository
  ) {}

  async execute({
    body,
  }: TCreatePartyUseCaseRequest): Promise<TCreatePartyUseCaseResponse> {
    if (!isPlainObject(body)) {
      return left(
        new PartyInvalidError([{ field: null, reason: 'invalidBody' }])
      )
    }

    const configResult = await this.getGameConfig.execute()
    const { config } = configResult.value

    const classDefinition =
      typeof body.playerClass === 'string'
        ? await this.cardCatalog.findClass(body.playerClass)
        : null
    const { dimension, zones, cards } = await this.findFirstDimension()

    const count = body.aiHelperCount
    const helperClasses =
      typeof count === 'number' &&
      Number.isInteger(count) &&
      count > 0 &&
      count + 1 <= config.values.maxPlayers
        ? await listHelperClasses(this.cardCatalog)
        : undefined

    const gallery = await this.avatarCatalog.list()
    const result = Party.create(
      {
        name: body.name,
        characterName: body.characterName,
        playerClass: body.playerClass,
        techniqueAttribute: body.techniqueAttribute,
        avatarId: body.avatarId,
        build: body.build,
        buildCards:
          body.build === undefined ? undefined : await this.listAllCards(),
        avatarIds:
          typeof body.avatarId === 'string'
            ? [...gallery, ...(await this.playerUploads.list('avatar'))].map(
                ({ id }) => id
              )
            : [],
        galleryAvatarIds: gallery.map(({ id }) => id),
        aiHelperCount: count,
        helperClasses,
        classDefinition,
        attributeCards: await findStarterCards(
          this.cardCatalog,
          classDefinition
        ),
        dimension,
        zones,
        dimensionCards: cards,
        marketCandidates: marketCandidatesOf(
          dimension
            ? await listMarketCards(
                this.cardCatalog,
                commercialCollectionsOf(dimension)
              )
            : []
        ),
        config: config.values,
        rngState: SeededRng.fromSeed(this.seeds.next()).state(),
        now: this.clock.now(),
      },
      this.ids
    )
    if (result.isLeft()) {
      const failure = result.value
      switch (failure.type) {
        case 'invalid':
          return left(new PartyInvalidError(failure.issues))
        case 'dimensionInvalid':
          return left(
            new DimensionInvalidError(failure.dimensionCardId, failure.problems)
          )
        default: {
          const _exhaustive: never = failure
          return _exhaustive
        }
      }
    }

    await this.partiesRepository.create(result.value)

    return right({ party: result.value })
  }

  private async listAllCards(): Promise<TCard[]> {
    const cards: TCard[] = []
    for (const collection of await this.cardCatalog.listCollections()) {
      cards.push(...(await this.cardCatalog.listCards(collection.id)))
    }
    return cards
  }

  /** A dimensão de menor `releaseOrder` (README 28.1) e as zonas da sua coleção (README 27). */
  private async findFirstDimension(): Promise<{
    dimension: TDimensionCard | null
    zones: TZoneCard[]
    cards: TCard[]
  }> {
    let first: { dimension: TDimensionCard; cards: TCard[] } | null = null
    for (const collection of await this.cardCatalog.listCollections()) {
      const cards = await this.cardCatalog.listCards(collection.id)
      for (const card of cards) {
        if (card.type !== 'dimension') continue
        if (!first || card.releaseOrder < first.dimension.releaseOrder) {
          first = { dimension: card, cards }
        }
      }
    }
    if (!first) return { dimension: null, zones: [], cards: [] }

    return {
      dimension: first.dimension,
      cards: first.cards,
      zones: first.cards.filter(
        (card): card is TZoneCard => card.type === 'zone'
      ),
    }
  }
}

function isPlainObject(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input)
}
