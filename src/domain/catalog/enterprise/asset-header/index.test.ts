import { describe, expect, it } from 'vitest'

import {
  makeJpeg,
  makePng,
  makeWebp,
} from '../../../../../test/factories/make-image'

import { assetExtension, readImageHeader } from '.'

const encode = (text: string) => new TextEncoder().encode(text)

describe('readImageHeader', () => {
  it('REQ-206: PNG → tipo e dimensões', () => {
    expect(readImageHeader(makePng(4, 2))).toEqual({
      contentType: 'image/png',
      width: 4,
      height: 2,
    })
  })

  it('REQ-206: JPEG (pulando o APP0) → tipo e dimensões', () => {
    expect(readImageHeader(makeJpeg(640, 480))).toEqual({
      contentType: 'image/jpeg',
      width: 640,
      height: 480,
    })
  })

  it('REQ-206: WebP lossy, lossless e estendido → tipo e dimensões', () => {
    for (const kind of ['lossy', 'lossless', 'extended'] as const) {
      expect(readImageHeader(makeWebp(300, 200, kind))).toEqual({
        contentType: 'image/webp',
        width: 300,
        height: 200,
      })
    }
  })

  it('REQ-206: texto com extensão .png, SVG, GIF, vazio e cabeçalho truncado → null', () => {
    expect(readImageHeader(encode('isto não é uma imagem'))).toBeNull()
    expect(
      readImageHeader(encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))
    ).toBeNull()
    expect(readImageHeader(encode('GIF89a......................'))).toBeNull()
    expect(readImageHeader(new Uint8Array())).toBeNull()
    expect(readImageHeader(makePng(4, 2).slice(0, 10))).toBeNull()
    expect(readImageHeader(makeJpeg(4, 2).slice(0, 10))).toBeNull()
    expect(readImageHeader(makeWebp(4, 2).slice(0, 14))).toBeNull()
  })

  it('REQ-206: dimensão zero → null', () => {
    expect(readImageHeader(makePng(0, 2))).toBeNull()
  })
})

describe('assetExtension', () => {
  it('REQ-206: extensão do id por tipo', () => {
    expect(assetExtension('image/png')).toBe('png')
    expect(assetExtension('image/jpeg')).toBe('jpg')
    expect(assetExtension('image/webp')).toBe('webp')
  })
})
