/** CONTRATO FEAT-34/35, `AvatarOption` sem a URL (o infra monta `imageUrl`). `assetId` é `null` só em galeria legada. */
export type TAvatarOption = {
  id: string
  name: string
  assetId: string | null
}

/** Galeria de avatares (D-166 a). Não é carta; a ordem é a do arquivo; o editor a muda (REQ-209, D-177). */
export abstract class AvatarCatalog {
  abstract list(): Promise<TAvatarOption[]>
  abstract find(id: string): Promise<TAvatarOption | null>
  /** Entra no fim da galeria. */
  abstract add(avatar: TAvatarOption): Promise<void>
  /** Troca o avatar `currentId` pelo novo, na mesma posição (o `id` pode mudar). */
  abstract replace(currentId: string, avatar: TAvatarOption): Promise<void>
  abstract delete(id: string): Promise<void>
}
