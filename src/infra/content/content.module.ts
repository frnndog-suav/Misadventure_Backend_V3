import { Global, Module } from '@nestjs/common'

import { AssetStorage } from '@/core/ports/asset-storage'
import { ContentHasher } from '@/core/ports/content-hasher'
import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { PartiesRepository } from '@/domain/campaign/application/repositories/parties-repository'
import { AssetCatalog } from '@/domain/catalog/application/repositories/asset-catalog'
import { AssetUsage } from '@/domain/catalog/application/repositories/asset-usage'
import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { PlayerUploadsRepository } from '@/domain/catalog/application/repositories/player-uploads-repository'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { CardInputParser } from '@/domain/catalog/application/repositories/card-input-parser'
import { AbilityInputParser } from '@/domain/catalog/application/repositories/ability-input-parser'
import { ClassInputParser } from '@/domain/catalog/application/repositories/class-input-parser'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'

import { FileAssetCatalog, loadAssets } from '../assets/file-asset-catalog'
import { FileAssetStorage } from '../assets/file-asset-storage'
import { NodeContentHasher } from '../assets/node-content-hasher'
import { SharpThumbnailGenerator } from '../assets/sharp-thumbnail-generator'
import { ContentAssetUsage } from '../assets/content-asset-usage'
import { EnvService } from '../env/env.service'
import { FileAvatarCatalog, loadAvatars } from './file-avatar-catalog'
import { FileContentStore } from './file-content-store'
import { InvalidContentError, loadContent } from './load-content'
import { ZodAbilityInputParser } from './zod-ability-input-parser'
import { ZodCardInputParser } from './zod-card-input-parser'
import { ZodClassInputParser } from './zod-class-input-parser'

/**
 * Carrega `CONTENT_DIR` no boot (REQ-10, D-48). Conteúdo inválido derruba o
 * boot com o relatório de REQ-11. O mesmo `FileContentStore` serve o editor
 * (`ContentStore`) e o catálogo (`CardCatalog`, só publicadas, REQ-41).
 */
@Global()
@Module({
  providers: [
    {
      provide: FileContentStore,
      inject: [EnvService],
      useFactory: async (env: EnvService): Promise<FileContentStore> => {
        const root = env.get('CONTENT_DIR')
        const result = await loadContent(root)
        if (!result.ok) throw new InvalidContentError(result.problems)
        return new FileContentStore(root, result.content)
      },
    },
    {
      provide: AvatarCatalog,
      inject: [EnvService],
      useFactory: async (env: EnvService): Promise<FileAvatarCatalog> => {
        const result = await loadAvatars(env.get('CONTENT_DIR'))
        if (!result.ok) throw new InvalidContentError(result.problems)
        return new FileAvatarCatalog(env.get('CONTENT_DIR'), result.avatars)
      },
    },
    {
      provide: AssetCatalog,
      inject: [EnvService],
      useFactory: async (env: EnvService): Promise<FileAssetCatalog> => {
        const root = env.get('CONTENT_DIR')
        const result = await loadAssets(root)
        if (!result.ok) throw new InvalidContentError(result.problems)
        return new FileAssetCatalog(root, result.assets)
      },
    },
    {
      provide: AssetStorage,
      inject: [EnvService],
      useFactory: (env: EnvService) =>
        new FileAssetStorage(env.get('CONTENT_DIR')),
    },
    { provide: ContentHasher, useClass: NodeContentHasher },
    { provide: ThumbnailGenerator, useClass: SharpThumbnailGenerator },
    {
      provide: AssetUsage,
      inject: [
        FileContentStore,
        PartiesRepository,
        AvatarCatalog,
        PlayerUploadsRepository,
      ],
      useFactory: (
        store: FileContentStore,
        parties: PartiesRepository,
        avatars: AvatarCatalog,
        uploads: PlayerUploadsRepository
      ) => new ContentAssetUsage(store, parties, avatars, uploads),
    },
    { provide: CardCatalog, useExisting: FileContentStore },
    { provide: ContentStore, useExisting: FileContentStore },
    { provide: CardInputParser, useClass: ZodCardInputParser },
    { provide: ClassInputParser, useClass: ZodClassInputParser },
    { provide: AbilityInputParser, useClass: ZodAbilityInputParser },
  ],
  exports: [
    AssetCatalog,
    AssetStorage,
    ContentHasher,
    ThumbnailGenerator,
    AssetUsage,
    CardCatalog,
    AvatarCatalog,
    ContentStore,
    CardInputParser,
    ClassInputParser,
    AbilityInputParser,
  ],
})
export class ContentModule {}
