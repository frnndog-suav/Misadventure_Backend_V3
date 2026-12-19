import { Module, type Provider } from '@nestjs/common'
import { Clock } from '@/core/ports/clock'
import { AbilityInputParser } from '@/domain/catalog/application/repositories/ability-input-parser'
import { SystemClock } from '../clock/system-clock'
import { CreateAbilityUseCase } from '@/domain/catalog/application/use-cases/create-ability'
import { CreateAbilityController } from './controllers/create-ability/index.controller'
import { GetEditorAbilityUseCase } from '@/domain/catalog/application/use-cases/get-editor-ability'
import { GetEditorAbilityController } from './controllers/get-editor-ability/index.controller'
import { ReplaceAbilityUseCase } from '@/domain/catalog/application/use-cases/replace-ability'
import { ReplaceAbilityController } from './controllers/replace-ability/index.controller'
import { PublishAbilityUseCase } from '@/domain/catalog/application/use-cases/publish-ability'
import { PublishAbilityController } from './controllers/publish-ability/index.controller'
import { DuplicateAbilityUseCase } from '@/domain/catalog/application/use-cases/duplicate-ability'
import { DuplicateAbilityController } from './controllers/duplicate-ability/index.controller'
import { DeleteAbilityUseCase } from '@/domain/catalog/application/use-cases/delete-ability'
import { DeleteAbilityController } from './controllers/delete-ability/index.controller'
import { ListEditorAbilitiesUseCase } from '@/domain/catalog/application/use-cases/list-editor-abilities'
import { ListEditorAbilitiesController } from './controllers/list-editor-abilities/index.controller'
import { APP_INTERCEPTOR } from '@nestjs/core'
import { AssetStorage } from '@/core/ports/asset-storage'
import { ContentHasher } from '@/core/ports/content-hasher'
import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { AssetUsage } from '@/domain/catalog/application/repositories/asset-usage'
import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { ListAvatarsUseCase } from '@/domain/catalog/application/use-cases/list-avatars'
import { CreateAvatarUseCase } from '@/domain/catalog/application/use-cases/create-avatar'
import { DeleteAvatarUseCase } from '@/domain/catalog/application/use-cases/delete-avatar'
import { ReplaceAvatarUseCase } from '@/domain/catalog/application/use-cases/replace-avatar'
import { CreateAvatarController } from './controllers/create-avatar/index.controller'
import { DeleteAvatarController } from './controllers/delete-avatar/index.controller'
import { ListEditorAvatarsController } from './controllers/list-editor-avatars/index.controller'
import { ReplaceAvatarController } from './controllers/replace-avatar/index.controller'
import { DeleteAssetUseCase } from '@/domain/catalog/application/use-cases/delete-asset'
import { ListAssetsUseCase } from '@/domain/catalog/application/use-cases/list-assets'
import { UploadAssetUseCase } from '@/domain/catalog/application/use-cases/upload-asset'
import { UpdateAssetNicknameUseCase } from '@/domain/catalog/application/use-cases/update-asset-nickname'
import { CreateAssetController } from './controllers/create-asset/index.controller'
import { DeleteAssetController } from './controllers/delete-asset/index.controller'
import { ListAssetsController } from './controllers/list-assets/index.controller'
import { UpdateAssetNicknameController } from './controllers/update-asset-nickname/index.controller'
import { CardInputParser } from '@/domain/catalog/application/repositories/card-input-parser'
import { ClassInputParser } from '@/domain/catalog/application/repositories/class-input-parser'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import { CreateClassUseCase } from '@/domain/catalog/application/use-cases/create-class'
import { DeleteClassUseCase } from '@/domain/catalog/application/use-cases/delete-class'
import { GetEditorClassUseCase } from '@/domain/catalog/application/use-cases/get-editor-class'
import { ListEditorClassesUseCase } from '@/domain/catalog/application/use-cases/list-editor-classes'
import { PublishClassUseCase } from '@/domain/catalog/application/use-cases/publish-class'
import { ReplaceClassUseCase } from '@/domain/catalog/application/use-cases/replace-class'
import { CreateCardUseCase } from '@/domain/catalog/application/use-cases/create-card'
import { CreateCollectionUseCase } from '@/domain/catalog/application/use-cases/create-collection'
import { DeleteCardUseCase } from '@/domain/catalog/application/use-cases/delete-card'
import { DeleteCollectionUseCase } from '@/domain/catalog/application/use-cases/delete-collection'
import { DuplicateCardUseCase } from '@/domain/catalog/application/use-cases/duplicate-card'
import { ExportCollectionUseCase } from '@/domain/catalog/application/use-cases/export-collection'
import { GetEditorCardUseCase } from '@/domain/catalog/application/use-cases/get-editor-card'
import { GetEditorCollectionUseCase } from '@/domain/catalog/application/use-cases/get-editor-collection'
import { ImportCollectionUseCase } from '@/domain/catalog/application/use-cases/import-collection'
import { ImportBatchUseCase } from '@/domain/catalog/application/use-cases/import-collection/batch'
import { ListEditorCardsUseCase } from '@/domain/catalog/application/use-cases/list-editor-cards'
import { ListEditorCollectionsUseCase } from '@/domain/catalog/application/use-cases/list-editor-collections'
import { PublishCardUseCase } from '@/domain/catalog/application/use-cases/publish-card'
import { ReplaceCardUseCase } from '@/domain/catalog/application/use-cases/replace-card'
import { UpdateCollectionUseCase } from '@/domain/catalog/application/use-cases/update-collection'
import { ValidateDimensionUseCase } from '@/domain/catalog/application/use-cases/validate-dimension'
import { CreateCardController } from './controllers/create-card/index.controller'
import { CreateCollectionController } from './controllers/create-collection/index.controller'
import { DeleteCardController } from './controllers/delete-card/index.controller'
import { DeleteCollectionController } from './controllers/delete-collection/index.controller'
import { DuplicateCardController } from './controllers/duplicate-card/index.controller'
import { ExportCollectionController } from './controllers/export-collection/index.controller'
import { GetEditorCardController } from './controllers/get-editor-card/index.controller'
import { GetEditorCollectionController } from './controllers/get-editor-collection/index.controller'
import { ImportCollectionController } from './controllers/import-collection/index.controller'
import { ImportBatchController } from './controllers/import-collection/batch.controller'
import { EditorMutationInterceptor } from './editor-mutation.interceptor'
import { ListEditorCardsController } from './controllers/list-editor-cards/index.controller'
import { ListEditorCollectionsController } from './controllers/list-editor-collections/index.controller'
import { PublishCardController } from './controllers/publish-card/index.controller'
import { ReplaceCardController } from './controllers/replace-card/index.controller'
import { UpdateCollectionController } from './controllers/update-collection/index.controller'
import { ValidateDimensionController } from './controllers/validate-dimension/index.controller'
import { CreateClassController } from './controllers/create-class/index.controller'
import { DeleteClassController } from './controllers/delete-class/index.controller'
import { GetEditorClassController } from './controllers/get-editor-class/index.controller'
import { ListEditorClassesController } from './controllers/list-editor-classes/index.controller'
import { PublishClassController } from './controllers/publish-class/index.controller'
import { ReplaceClassController } from './controllers/replace-class/index.controller'

/** Caso de uso que depende só do `ContentStore`. */
function withStore<T>(useCase: new (store: ContentStore) => T): Provider {
  return {
    provide: useCase,
    inject: [ContentStore],
    useFactory: (store: ContentStore) => new useCase(store),
  }
}

/** Caso de uso que confere imagem contra o catálogo de assets (REQ-230). */
function withStoreAndAssets<T>(
  useCase: new (store: ContentStore, assets: AssetCatalog) => T
): Provider {
  return {
    provide: useCase,
    inject: [ContentStore, AssetCatalog],
    useFactory: (store: ContentStore, assets: AssetCatalog) =>
      new useCase(store, assets),
  }
}

/**
 * Caso de uso que também recebe o corpo cru de uma carta (D-46) e confere a
 * arte contra o catálogo de assets (REQ-208).
 */
function withStoreAndParser<T>(
  useCase: new (
    store: ContentStore,
    parser: CardInputParser,
    assets: AssetCatalog
  ) => T
): Provider {
  return {
    provide: useCase,
    inject: [ContentStore, CardInputParser, AssetCatalog],
    useFactory: (
      store: ContentStore,
      parser: CardInputParser,
      assets: AssetCatalog
    ) => new useCase(store, parser, assets),
  }
}

/** Caso de uso que recebe o corpo cru de uma classe (REQ-38). */
function withStoreAndClassParser<T>(
  useCase: new (
    store: ContentStore,
    parser: ClassInputParser,
    assets: AssetCatalog
  ) => T
): Provider {
  return {
    provide: useCase,
    inject: [ContentStore, ClassInputParser, AssetCatalog],
    useFactory: (
      store: ContentStore,
      parser: ClassInputParser,
      assets: AssetCatalog
    ) => new useCase(store, parser, assets),
  }
}

/** Caso de uso que consulta o conteúdo em uso pelos saves (REQ-39). */
function withStoreAndParties<T>(
  useCase: new (store: ContentStore, parties: PartiesRepository) => T
): Provider {
  return {
    provide: useCase,
    inject: [ContentStore, PartiesRepository],
    useFactory: (store: ContentStore, parties: PartiesRepository) =>
      new useCase(store, parties),
  }
}

/** Casos de uso dos assets (FEAT-35, D-168, D-174). */
const assetProviders: Provider[] = [
  {
    provide: UploadAssetUseCase,
    inject: [AssetStorage, AssetCatalog, ContentHasher, ThumbnailGenerator],
    useFactory: (
      storage: AssetStorage,
      catalog: AssetCatalog,
      hasher: ContentHasher,
      thumbnails: ThumbnailGenerator
    ) => new UploadAssetUseCase(storage, catalog, hasher, thumbnails),
  },
  {
    provide: ListAssetsUseCase,
    inject: [AssetCatalog, AssetUsage],
    useFactory: (catalog: AssetCatalog, usage: AssetUsage) =>
      new ListAssetsUseCase(catalog, usage),
  },
  {
    provide: UpdateAssetNicknameUseCase,
    inject: [AssetCatalog],
    useFactory: (catalog: AssetCatalog) =>
      new UpdateAssetNicknameUseCase(catalog),
  },
  {
    provide: DeleteAssetUseCase,
    inject: [AssetStorage, AssetCatalog, AssetUsage],
    useFactory: (
      storage: AssetStorage,
      catalog: AssetCatalog,
      usage: AssetUsage
    ) => new DeleteAssetUseCase(storage, catalog, usage),
  },
]

/** Casos de uso do editor de avatares (FEAT-35, REQ-209, D-177). */
const avatarProviders: Provider[] = [
  {
    provide: CreateAvatarUseCase,
    inject: [AvatarCatalog, AssetCatalog],
    useFactory: (avatars: AvatarCatalog, assets: AssetCatalog) =>
      new CreateAvatarUseCase(avatars, assets),
  },
  {
    provide: ReplaceAvatarUseCase,
    inject: [AvatarCatalog, AssetCatalog, PartiesRepository],
    useFactory: (
      avatars: AvatarCatalog,
      assets: AssetCatalog,
      parties: PartiesRepository
    ) => new ReplaceAvatarUseCase(avatars, assets, parties),
  },
  {
    provide: DeleteAvatarUseCase,
    inject: [AvatarCatalog, PartiesRepository],
    useFactory: (avatars: AvatarCatalog, parties: PartiesRepository) =>
      new DeleteAvatarUseCase(avatars, parties),
  },
]

// Rotas /lab/content/* (FEAT-31); importado pelo LabModule, só com
// LAB_ENABLED=true (D-51, D-14). As portas vêm do ContentModule (global).
@Module({
  controllers: [
    ListEditorCollectionsController,
    CreateCollectionController,
    GetEditorCollectionController,
    UpdateCollectionController,
    DeleteCollectionController,
    ValidateDimensionController,
    ExportCollectionController,
    ImportCollectionController,
    ImportBatchController,
    ListEditorCardsController,
    CreateCardController,
    GetEditorCardController,
    ReplaceCardController,
    PublishCardController,
    DuplicateCardController,
    DeleteCardController,
    ListEditorAbilitiesController,
    CreateAbilityController,
    GetEditorAbilityController,
    ReplaceAbilityController,
    PublishAbilityController,
    DuplicateAbilityController,
    DeleteAbilityController,
    ListEditorClassesController,
    CreateClassController,
    GetEditorClassController,
    ReplaceClassController,
    PublishClassController,
    DeleteClassController,
    CreateAssetController,
    ListAssetsController,
    UpdateAssetNicknameController,
    DeleteAssetController,
    ListEditorAvatarsController,
    CreateAvatarController,
    ReplaceAvatarController,
    DeleteAvatarController,
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: EditorMutationInterceptor },
    {
      provide: ImportBatchUseCase,
      inject: [ContentStore, CreateCardUseCase, ImportCollectionUseCase],
      useFactory: (
        store: ContentStore,
        createCard: CreateCardUseCase,
        importCollection: ImportCollectionUseCase
      ) => new ImportBatchUseCase(store, createCard, importCollection),
    },
    ...assetProviders,
    ...avatarProviders,
    {
      provide: ListAvatarsUseCase,
      inject: [AvatarCatalog],
      useFactory: (catalog: AvatarCatalog) => new ListAvatarsUseCase(catalog),
    },
    withStore(ListEditorCollectionsUseCase),
    withStoreAndAssets(CreateCollectionUseCase),
    withStore(GetEditorCollectionUseCase),
    withStoreAndAssets(UpdateCollectionUseCase),
    withStoreAndParties(DeleteCollectionUseCase),
    withStore(ValidateDimensionUseCase),
    {
      provide: ExportCollectionUseCase,
      inject: [ContentStore, AssetCatalog, AssetStorage],
      useFactory: (
        store: ContentStore,
        assets: AssetCatalog,
        storage: AssetStorage
      ) => new ExportCollectionUseCase(store, assets, storage),
    },
    {
      provide: ImportCollectionUseCase,
      inject: [
        ContentStore,
        CardInputParser,
        ClassInputParser,
        PartiesRepository,
        AssetCatalog,
        AssetStorage,
        ContentHasher,
        ThumbnailGenerator,
        AbilityInputParser,
        Clock,
      ],
      useFactory: (
        store: ContentStore,
        cardParser: CardInputParser,
        classParser: ClassInputParser,
        parties: PartiesRepository,
        assets: AssetCatalog,
        storage: AssetStorage,
        hasher: ContentHasher,
        thumbnails: ThumbnailGenerator,
        parser: AbilityInputParser,
        clock: Clock
      ) =>
        new ImportCollectionUseCase(
          store,
          cardParser,
          classParser,
          parties,
          assets,
          storage,
          hasher,
          thumbnails,
          { parser, clock }
        ),
    },
    withStore(ListEditorCardsUseCase),
    withStoreAndParser(CreateCardUseCase),
    withStore(GetEditorCardUseCase),
    withStoreAndParser(ReplaceCardUseCase),
    {
      provide: PublishCardUseCase,
      inject: [ContentStore, AssetCatalog],
      useFactory: (store: ContentStore, assets: AssetCatalog) =>
        new PublishCardUseCase(store, assets),
    },
    withStore(DuplicateCardUseCase),
    withStoreAndParties(DeleteCardUseCase),
    withStore(ListEditorClassesUseCase),
    withStoreAndClassParser(CreateClassUseCase),
    withStore(GetEditorClassUseCase),
    withStoreAndClassParser(ReplaceClassUseCase),
    {
      provide: PublishClassUseCase,
      inject: [ContentStore, AssetCatalog],
      useFactory: (store: ContentStore, assets: AssetCatalog) =>
        new PublishClassUseCase(store, assets),
    },
    withStoreAndParties(DeleteClassUseCase),
    { provide: Clock, useClass: SystemClock },
    withStore(ListEditorAbilitiesUseCase),
    withStore(GetEditorAbilityUseCase),
    withStore(DeleteAbilityUseCase),
    {
      provide: CreateAbilityUseCase,
      inject: [ContentStore, AbilityInputParser, Clock],
      useFactory: (
        store: ContentStore,
        parser: AbilityInputParser,
        clock: Clock
      ) => new CreateAbilityUseCase(store, parser, clock),
    },
    {
      provide: ReplaceAbilityUseCase,
      inject: [ContentStore, AbilityInputParser, Clock],
      useFactory: (
        store: ContentStore,
        parser: AbilityInputParser,
        clock: Clock
      ) => new ReplaceAbilityUseCase(store, parser, clock),
    },
    {
      provide: PublishAbilityUseCase,
      inject: [ContentStore, Clock],
      useFactory: (store: ContentStore, clock: Clock) =>
        new PublishAbilityUseCase(store, clock),
    },
    {
      provide: DuplicateAbilityUseCase,
      inject: [ContentStore, Clock],
      useFactory: (store: ContentStore, clock: Clock) =>
        new DuplicateAbilityUseCase(store, clock),
    },
  ],
})
export class ContentEditorModule {}
