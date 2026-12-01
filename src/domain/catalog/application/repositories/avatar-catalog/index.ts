/** CONTRATO FEAT-34, `AvatarOption`. */
export type TAvatarOption = { id: string; name: string }

/** Galeria de avatares (D-166 a). Não é carta; a ordem é a do arquivo. */
export abstract class AvatarCatalog {
  abstract list(): Promise<TAvatarOption[]>
}
