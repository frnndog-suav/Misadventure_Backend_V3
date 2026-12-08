export type TPlayerUploadKind = 'avatar' | 'mapBackground'

/** Registro de uma imagem enviada pelo jogador (D-186 a). O arquivo é um asset comum (FEAT-35). */
export type TPlayerUpload = {
  /** `upload-<uuid>` (D-186 c). */
  id: string
  kind: TPlayerUploadKind
  assetId: string
  /** Reservado para a FEAT-25; `null` até lá (D-186 d). */
  ownerId: string | null
  createdAt: Date
}

/** Imagens enviadas pelo jogador, em ordem de envio (REQ-233, REQ-234). */
export abstract class PlayerUploadsRepository {
  abstract add(upload: TPlayerUpload): Promise<void>
  /** Sem `kind`, todas. Ordem de envio. */
  abstract list(kind?: TPlayerUploadKind): Promise<TPlayerUpload[]>
}
