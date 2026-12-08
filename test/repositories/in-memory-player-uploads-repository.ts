import {
  PlayerUploadsRepository,
  type TPlayerUpload,
  type TPlayerUploadKind,
} from '@/domain/catalog/application/repositories/player-uploads-repository'

export class InMemoryPlayerUploadsRepository extends PlayerUploadsRepository {
  public items: TPlayerUpload[] = []

  async add(upload: TPlayerUpload): Promise<void> {
    this.items.push({ ...upload })
  }

  async list(kind?: TPlayerUploadKind): Promise<TPlayerUpload[]> {
    return this.items
      .filter((item) => kind === undefined || item.kind === kind)
      .map((item) => ({ ...item }))
  }
}
