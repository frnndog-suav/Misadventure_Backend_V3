import { describe, expect, it } from 'vitest'

import { decodeBase64 } from '.'

const bytesOf = (text: string) => [...new TextEncoder().encode(text)]

describe('decodeBase64', () => {
  it('REQ-210: decodifica base64 padrão, com e sem preenchimento', () => {
    expect(decodeBase64('TWFu')).toEqual(new Uint8Array(bytesOf('Man')))
    expect(decodeBase64('TWE=')).toEqual(new Uint8Array(bytesOf('Ma')))
    expect(decodeBase64('TQ==')).toEqual(new Uint8Array(bytesOf('M')))
    expect(decodeBase64('')).toEqual(new Uint8Array())
  })

  it('REQ-210: usa o alfabeto padrão (+ e /), todos os 256 bytes', () => {
    expect(decodeBase64('+/8=')).toEqual(new Uint8Array([0xfb, 0xff]))
  })

  it('REQ-210: recusa o que não é base64 estrito', () => {
    expect(decodeBase64('TWF')).toBeNull() // tamanho
    expect(decodeBase64('TW Fu')).toBeNull() // espaço
    expect(decodeBase64('TWF\n')).toBeNull() // quebra de linha
    expect(decodeBase64('TW-_')).toBeNull() // base64url
    expect(decodeBase64('T===')).toBeNull() // preenchimento demais
    expect(decodeBase64('TQ=A')).toBeNull() // `=` no meio
    expect(decodeBase64('data:image/png;base64,TWFu')).toBeNull()
  })
})
