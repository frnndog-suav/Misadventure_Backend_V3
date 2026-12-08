import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AssetUrls } from '../assets/asset-urls'
import { Env } from './env'

@Injectable()
export class EnvService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get(key, { infer: true })
  }

  /** URLs públicas das imagens e das miniaturas (REQ-208, REQ-237; D-195 b). */
  assetUrls(): AssetUrls {
    return new AssetUrls(this.get('PUBLIC_ASSETS_URL'), this.get('CONTENT_DIR'))
  }
}
