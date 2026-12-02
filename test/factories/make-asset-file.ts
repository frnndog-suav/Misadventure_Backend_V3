import { Sha256Hasher } from '../fakes/sha256-hasher'
import { makePng } from './make-image'

/** PNG de 4×2; `seed` muda o conteúdo e, portanto, o hash. */
export const makeSeededPng = (seed: number): Uint8Array => makePng(4, 2, seed)

export const base64Of = (bytes: Uint8Array): string =>
  Buffer.from(bytes).toString('base64')

/** `id` do asset (SHA-256 + extensão, D-168) de um PNG. */
export const pngAssetId = (bytes: Uint8Array): string =>
  `${new Sha256Hasher().sha256Hex(bytes)}.png`
