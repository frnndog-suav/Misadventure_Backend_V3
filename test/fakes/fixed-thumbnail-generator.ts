import { ThumbnailGenerator } from '@/core/ports/thumbnail-generator'

/** Bytes fixos devolvidos como miniatura pelo fake. */
export const FAKE_THUMBNAIL = Uint8Array.from([0x57, 0x45, 0x42, 0x50])

/**
 * Fake determinístico (D-188 a): devolve sempre os mesmos bytes, ou `null`
 * quando `failing` (imagem que o gerador não consegue ler).
 */
export class FixedThumbnailGenerator extends ThumbnailGenerator {
  public calls = 0

  constructor(private failing = false) {
    super()
  }

  fail(failing = true): void {
    this.failing = failing
  }

  async generate(): Promise<Uint8Array | null> {
    this.calls += 1
    return this.failing ? null : FAKE_THUMBNAIL
  }
}
