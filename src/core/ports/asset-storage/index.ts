/** Porta de armazenamento de arquivos de imagem (D-168). O adaptador de disco fica em `src/infra/`. */
export abstract class AssetStorage {
  abstract put(id: string, bytes: Uint8Array): Promise<void>
  abstract get(id: string): Promise<Uint8Array | null>
  abstract delete(id: string): Promise<void>
  abstract exists(id: string): Promise<boolean>
}

/** Pasta das miniaturas dentro do armazenamento de imagens (D-188 b). */
export const THUMBNAILS_PREFIX = 'thumbs/'

/** Id da miniatura de um asset no `AssetStorage`: `thumbs/<id>.webp` (REQ-236). */
export const thumbnailId = (assetId: string): string =>
  `${THUMBNAILS_PREFIX}${assetId}.webp`
