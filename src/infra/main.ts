import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { AppModule } from './app.module'
import { EnvService } from './env/env.service'
import { useImportBodyLimit } from './http/import-body-limit'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  const env = app.get(EnvService)
  useImportBodyLimit(app, env.get('LAB_ENABLED') === 'true')
  app.enableShutdownHooks()
  app.enableCors({ origin: env.get('CORS_ORIGIN') })
  await app.listen(env.get('PORT'))
}

void bootstrap()
