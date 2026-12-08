import type { INestApplication } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'
import { useImportBodyLimit } from '@/infra/http/import-body-limit'
import { FixedThumbnailGenerator } from './fakes/fixed-thumbnail-generator'

/**
 * Sobe o app completo com o laboratório ligado ou desligado (D-14).
 * O `ConditionalModule` lê `LAB_ENABLED` quando o `app.module` é importado,
 * por isso a flag é definida antes do import dinâmico. Use um valor só por
 * arquivo de teste (o Vitest isola os módulos por arquivo). As imagens dos
 * testes têm só o cabeçalho (não decodificam), então a miniatura é o fake
 * (D-188 a); `realThumbnails` usa o `sharp` de verdade (REQ-236).
 */
export async function createApp(
  labEnabled: boolean,
  options: { realThumbnails?: boolean } = {}
): Promise<INestApplication> {
  process.env.LAB_ENABLED = labEnabled ? 'true' : 'false'
  const { AppModule } = await import('@/infra/app.module')
  const builder = Test.createTestingModule({ imports: [AppModule] })
  if (!options.realThumbnails) {
    builder
      .overrideProvider(ThumbnailGenerator)
      .useValue(new FixedThumbnailGenerator())
  }
  const moduleRef = await builder.compile()
  const app = moduleRef.createNestApplication<NestExpressApplication>()
  useImportBodyLimit(app, labEnabled)
  await app.init()
  return app
}
