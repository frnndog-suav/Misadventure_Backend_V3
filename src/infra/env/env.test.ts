import { describe, expect, it } from 'vitest'
import { validateEnv } from './env'

describe('validateEnv', () => {
  const DATABASE_URL = 'postgresql://docker:docker@localhost:5432/misadventures'

  it('aceita env válido e converte PORT para número', () => {
    expect(
      validateEnv({
        PORT: '4000',
        DATABASE_URL,
        CORS_ORIGIN: 'http://localhost:4000',
      })
    ).toEqual({
      PORT: 4000,
      DATABASE_URL,
      CORS_ORIGIN: 'http://localhost:4000',
      LAB_ENABLED: 'false',
      CONTENT_DIR: 'content',
      PUBLIC_ASSETS_URL: 'http://localhost:8080/assets',
    })
  })

  it('REQ-211: PUBLIC_ASSETS_URL ausente vale http://localhost:8080/assets', () => {
    expect(validateEnv({ DATABASE_URL }).PUBLIC_ASSETS_URL).toBe(
      'http://localhost:8080/assets'
    )
  })

  it('REQ-211: PUBLIC_ASSETS_URL aceita outra URL http(s) e tira a barra final', () => {
    expect(
      validateEnv({
        DATABASE_URL,
        PUBLIC_ASSETS_URL: 'https://cdn.example.com/assets/',
      }).PUBLIC_ASSETS_URL
    ).toBe('https://cdn.example.com/assets')
  })

  it('REQ-211: rejeita PUBLIC_ASSETS_URL que não é URL http(s)', () => {
    expect(() =>
      validateEnv({ DATABASE_URL, PUBLIC_ASSETS_URL: 'assets' })
    ).toThrow(/PUBLIC_ASSETS_URL/)
  })

  it('REQ-10: CONTENT_DIR ausente vale content; aceita outro caminho', () => {
    expect(validateEnv({ DATABASE_URL }).CONTENT_DIR).toBe('content')
    expect(
      validateEnv({ DATABASE_URL, CONTENT_DIR: 'test/fixtures/content' })
        .CONTENT_DIR
    ).toBe('test/fixtures/content')
  })

  it('REQ-08: LAB_ENABLED ausente vale false', () => {
    expect(validateEnv({ DATABASE_URL }).LAB_ENABLED).toBe('false')
  })

  it('aceita LAB_ENABLED=true', () => {
    expect(validateEnv({ DATABASE_URL, LAB_ENABLED: 'true' }).LAB_ENABLED).toBe(
      'true'
    )
  })

  it('rejeita LAB_ENABLED fora de true/false', () => {
    expect(() => validateEnv({ DATABASE_URL, LAB_ENABLED: 'sim' })).toThrow(
      /LAB_ENABLED/
    )
  })

  it('usa http://localhost:5173 quando CORS_ORIGIN falta', () => {
    expect(validateEnv({ DATABASE_URL }).CORS_ORIGIN).toBe(
      'http://localhost:5173'
    )
  })

  it('rejeita CORS_ORIGIN que não é URL http(s)', () => {
    expect(() =>
      validateEnv({ DATABASE_URL, CORS_ORIGIN: 'localhost' })
    ).toThrow(/CORS_ORIGIN/)
  })

  it('usa a porta 3333 quando PORT falta', () => {
    expect(validateEnv({ DATABASE_URL }).PORT).toBe(3333)
  })

  it('rejeita DATABASE_URL ausente com mensagem que cita a variável', () => {
    expect(() => validateEnv({ PORT: '3333' })).toThrow(/DATABASE_URL/)
  })

  it('rejeita DATABASE_URL que não é postgres', () => {
    expect(() =>
      validateEnv({ DATABASE_URL: 'mysql://x@localhost/db' })
    ).toThrow(/DATABASE_URL/)
  })

  it('rejeita PORT não numérica', () => {
    expect(() => validateEnv({ PORT: 'abc', DATABASE_URL })).toThrow(/PORT/)
  })
})
