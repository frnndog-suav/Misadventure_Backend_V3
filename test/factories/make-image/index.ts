/** Cabeçalhos mínimos de PNG, JPEG e WebP (só o que a leitura de tipo e dimensões precisa). */

const ascii = (text: string): number[] =>
  [...text].map((char) => char.charCodeAt(0))
const u32be = (value: number): number[] => [
  (value >>> 24) & 0xff,
  (value >>> 16) & 0xff,
  (value >>> 8) & 0xff,
  value & 0xff,
]
const u16be = (value: number): number[] => [(value >>> 8) & 0xff, value & 0xff]
const u32le = (value: number): number[] => [
  value & 0xff,
  (value >>> 8) & 0xff,
  (value >>> 16) & 0xff,
  (value >>> 24) & 0xff,
]
const u24le = (value: number): number[] => u32le(value).slice(0, 3)

export const makePng = (
  width: number,
  height: number,
  padding = 0
): Uint8Array =>
  Uint8Array.from([
    0x89,
    ...ascii('PNG'),
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...u32be(13),
    ...ascii('IHDR'),
    ...u32be(width),
    ...u32be(height),
    8,
    6,
    0,
    0,
    0,
    ...u32be(0),
    ...new Array<number>(padding).fill(0),
  ])

export const makeJpeg = (width: number, height: number): Uint8Array =>
  Uint8Array.from([
    0xff,
    0xd8,
    // APP0 (JFIF) de 16 bytes, para o leitor pular segmentos.
    0xff,
    0xe0,
    ...u16be(16),
    ...ascii('JFIF'),
    0,
    1,
    1,
    0,
    0,
    1,
    0,
    1,
    0,
    0,
    // SOF0
    0xff,
    0xc0,
    ...u16be(17),
    8,
    ...u16be(height),
    ...u16be(width),
    3,
    1,
    0x22,
    0,
    2,
    0x11,
    1,
    3,
    0x11,
    1,
  ])

export type TWebpKind = 'lossy' | 'lossless' | 'extended'

export const makeWebp = (
  width: number,
  height: number,
  kind: TWebpKind = 'lossy'
): Uint8Array => {
  let chunk: number[]
  if (kind === 'lossy') {
    chunk = [
      ...ascii('VP8 '),
      ...u32le(10),
      0,
      0,
      0,
      0x9d,
      0x01,
      0x2a,
      width & 0xff,
      (width >>> 8) & 0x3f,
      height & 0xff,
      (height >>> 8) & 0x3f,
    ]
  } else if (kind === 'lossless') {
    const bits = ((width - 1) | ((height - 1) << 14)) >>> 0
    chunk = [...ascii('VP8L'), ...u32le(5), 0x2f, ...u32le(bits)]
  } else {
    chunk = [
      ...ascii('VP8X'),
      ...u32le(10),
      0,
      0,
      0,
      0,
      ...u24le(width - 1),
      ...u24le(height - 1),
    ]
  }
  return Uint8Array.from([
    ...ascii('RIFF'),
    ...u32le(4 + chunk.length),
    ...ascii('WEBP'),
    ...chunk,
  ])
}
