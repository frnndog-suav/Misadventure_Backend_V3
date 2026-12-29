import { Module } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { GetCardUseCase } from '@/domain/catalog/application/use-cases/get-card'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { PlayerPreferencesRepository } from '@/domain/catalog/application/repositories/player-preferences-repository'
import { PlayerUploadsRepository } from '@/domain/catalog/application/repositories/player-uploads-repository'
import { Clock } from '@/core/ports/clock'
import { IdGenerator } from '@/core/ports/id-generator'
import { AssetStorage } from '@/core/ports/asset-storage'
import { ContentHasher } from '@/core/ports/content-hasher'
import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { ListCatalogAvatarsUseCase } from '@/domain/catalog/application/use-cases/list-catalog-avatars'
import { GetPlayerPreferencesUseCase } from '@/domain/catalog/application/use-cases/get-player-preferences'
import { ListMapBackgroundsUseCase } from '@/domain/catalog/application/use-cases/list-map-backgrounds'
import { UpdatePlayerPreferencesUseCase } from '@/domain/catalog/application/use-cases/update-player-preferences'
import { UploadAssetUseCase } from '@/domain/catalog/application/use-cases/upload-asset'
import { UploadPlayerImageUseCase } from '@/domain/catalog/application/use-cases/upload-player-image'
import { ListCatalogDimensionsUseCase } from '@/domain/catalog/application/use-cases/list-catalog-dimensions'
import { ListClassesUseCase } from '@/domain/catalog/application/use-cases/list-classes'
import { ListCollectionCardsUseCase } from '@/domain/catalog/application/use-cases/list-collection-cards'
import { ListCollectionsUseCase } from '@/domain/catalog/application/use-cases/list-collections'
import { GameConfigRepository } from '@/domain/lab/application/repositories/game-config-repository'
import { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'
import { SystemClock } from '../clock/system-clock'
import { UuidIdGenerator } from '../ids/uuid-id-generator'
import { CreateMapBackgroundController } from './controllers/create-map-background/index.controller'
import { CreatePlayerAvatarController } from './controllers/create-player-avatar/index.controller'
import { GetPlayerPreferencesController } from './controllers/get-player-preferences/index.controller'
import { UpdatePlayerPreferencesController } from './controllers/update-player-preferences/index.controller'
import { ListMapBackgroundsController } from './controllers/list-map-backgrounds/index.controller'
import { GetCardController } from './controllers/get-card/index.controller'
import { HealthController } from './controllers/health/index.controller'
import { ListAvatarsController } from './controllers/list-avatars/index.controller'
import { ListCatalogDimensionsController } from './controllers/list-catalog-dimensions/index.controller'
import { ListClassesController } from './controllers/list-classes/index.controller'
import { ListCollectionCardsController } from './controllers/list-collection-cards/index.controller'
import { ListCollectionsController } from './controllers/list-collections/index.controller'
import { AllExceptionsFilter } from './errors/all-exceptions-filter'

@Module({
  controllers: [
    HealthController,
    ListCollectionsController,
    ListCollectionCardsController,
    GetCardController,
    ListClassesController,
    ListCatalogDimensionsController,
    ListAvatarsController,
    CreatePlayerAvatarController,
    CreateMapBackgroundController,
    ListMapBackgroundsController,
    GetPlayerPreferencesController,
    UpdatePlayerPreferencesController,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    {
      provide: ListCollectionsUseCase,
      inject: [CardCatalog],
      useFactory: (catalog: CardCatalog) => new ListCollectionsUseCase(catalog),
    },
    {
      provide: ListCollectionCardsUseCase,
      inject: [CardCatalog],
      useFactory: (catalog: CardCatalog) =>
        new ListCollectionCardsUseCase(catalog),
    },
    {
      provide: GetCardUseCase,
      inject: [CardCatalog],
      useFactory: (catalog: CardCatalog) => new GetCardUseCase(catalog),
    },
    {
      provide: ListCatalogDimensionsUseCase,
      inject: [CardCatalog],
      useFactory: (catalog: CardCatalog) =>
        new ListCatalogDimensionsUseCase(catalog),
    },
    {
      provide: ListClassesUseCase,
      inject: [CardCatalog],
      useFactory: (catalog: CardCatalog) => new ListClassesUseCase(catalog),
    },
    {
      // As Técnicas do catálogo usam a config (FEAT-53).
      provide: GetGameConfigUseCase,
      inject: [GameConfigRepository],
      useFactory: (repo: GameConfigRepository) =>
        new GetGameConfigUseCase(repo),
    },
    {
      provide: GetPlayerPreferencesUseCase,
      inject: [ListMapBackgroundsUseCase, PlayerPreferencesRepository],
      useFactory: (
        backgrounds: ListMapBackgroundsUseCase,
        preferences: PlayerPreferencesRepository
      ) => new GetPlayerPreferencesUseCase(backgrounds, preferences),
    },
    {
      provide: UpdatePlayerPreferencesUseCase,
      inject: [ListMapBackgroundsUseCase, PlayerPreferencesRepository],
      useFactory: (
        backgrounds: ListMapBackgroundsUseCase,
        preferences: PlayerPreferencesRepository
      ) => new UpdatePlayerPreferencesUseCase(backgrounds, preferences),
    },
    { provide: Clock, useClass: SystemClock },
    { provide: IdGenerator, useClass: UuidIdGenerator },
    {
      provide: ListCatalogAvatarsUseCase,
      inject: [AvatarCatalog, PlayerUploadsRepository],
      useFactory: (catalog: AvatarCatalog, uploads: PlayerUploadsRepository) =>
        new ListCatalogAvatarsUseCase(catalog, uploads),
    },
    {
      provide: ListMapBackgroundsUseCase,
      inject: [CardCatalog, PlayerUploadsRepository],
      useFactory: (catalog: CardCatalog, uploads: PlayerUploadsRepository) =>
        new ListMapBackgroundsUseCase(catalog, uploads),
    },
    {
      // Rotas /player/* não dependem do laboratório (REQ-233): o upload é montado aqui.
      provide: UploadPlayerImageUseCase,
      inject: [
        AssetStorage,
        AssetCatalog,
        ContentHasher,
        ThumbnailGenerator,
        PlayerUploadsRepository,
        IdGenerator,
        Clock,
      ],
      useFactory: (
        storage: AssetStorage,
        assets: AssetCatalog,
        hasher: ContentHasher,
        thumbnails: ThumbnailGenerator,
        uploads: PlayerUploadsRepository,
        ids: IdGenerator,
        clock: Clock
      ) =>
        new UploadPlayerImageUseCase(
          new UploadAssetUseCase(storage, assets, hasher, thumbnails),
          uploads,
          ids,
          clock
        ),
    },
  ],
})
export class HttpModule {}
