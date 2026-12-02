export type TAssetReferences = {
  /** Usado por algum save (avatar de membro, arte de carta em uso): `CONTENT_IN_USE`. */
  inSave: boolean
  /** Citado por carta (qualquer situação) ou avatar da galeria: `CONTENT_REFERENCED`. */
  inContent: boolean
}

/** Onde um asset é citado (REQ-207). O infra compõe cartas, galeria de avatares e saves (T-147, T-148). */
export abstract class AssetUsage {
  abstract findReferences(assetId: string): Promise<TAssetReferences>
}
