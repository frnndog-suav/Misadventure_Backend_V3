/** Porta de armazenamento de arquivos de imagem (D-168). O adaptador de disco fica em `src/infra/`. */
export abstract class AssetStorage {
  abstract put(id: string, bytes: Uint8Array): Promise<void>
  abstract get(id: string): Promise<Uint8Array | null>
  abstract delete(id: string): Promise<void>
  abstract exists(id: string): Promise<boolean>
}
