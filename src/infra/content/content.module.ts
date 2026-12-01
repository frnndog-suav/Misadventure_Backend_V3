import { Global, Module } from '@nestjs/common'

import { AvatarCatalog } from '@/domain/catalog/application/repositories/avatar-catalog'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { CardInputParser } from '@/domain/catalog/application/repositories/card-input-parser'
import { ClassInputParser } from '@/domain/catalog/application/repositories/class-input-parser'
import { ContentStore } from '@/domain/catalog/application/repositories/content-store'

import { EnvService } from '../env/env.service'
import { FileAvatarCatalog, loadAvatars } from './file-avatar-catalog'
import { FileContentStore } from './file-content-store'
import { InvalidContentError, loadContent } from './load-content'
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
        return new FileAvatarCatalog(result.avatars)
      },
    },
    { provide: CardCatalog, useExisting: FileContentStore },
    { provide: ContentStore, useExisting: FileContentStore },
    { provide: CardInputParser, useClass: ZodCardInputParser },
    { provide: ClassInputParser, useClass: ZodClassInputParser },
  ],
  exports: [
    CardCatalog,
    AvatarCatalog,
    ContentStore,
    CardInputParser,
    ClassInputParser,
  ],
})
export class ContentModule {}
