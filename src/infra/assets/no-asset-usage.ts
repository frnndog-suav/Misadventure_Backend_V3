import {
  AssetUsage,
  type TAssetReferences,
} from '@/domain/catalog/application/repositories/asset-usage'

/**
 * Nenhuma carta, avatar ou save cita imagem ainda (D-174 b). As T-147 e T-148
 * trocam este adaptador por um que consulta cartas, galeria e saves.
 */
export class NoAssetUsage extends AssetUsage {
  async findReferences(): Promise<TAssetReferences> {
    return { inSave: false, inContent: false }
  }
}
