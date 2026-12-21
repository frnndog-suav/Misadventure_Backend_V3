import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  BOSQUE_INPUT,
  CONTENT_INVALID,
  createContentApp,
  MAGE_INPUT,
} from '../../../../../test/content-app'

// Pontos fortes e fracos da classe (REQ-271, REQ-272; CONTRATO "Aditivo
// FEAT-39 — Pontos fortes e fracos da classe"). Os `it` seguem em ordem.
describe('Pontos fortes e fracos da classe no editor (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const put = (body: object) =>
    request(ctx.app.getHttpServer()).put('/lab/content/classes/mage').send(body)
  const fieldsOf = (response: { body: { error: { details: unknown } } }) =>
    (response.body.error.details as { fields: unknown[] }).fields

  beforeAll(async () => {
    ctx = await createContentApp()
    const server = ctx.app.getHttpServer()
    await request(server)
      .post('/lab/content/collections')
      .send(BOSQUE_INPUT)
      .expect(201)
    await request(server)
      .post('/lab/content/collections/bosque/classes')
      .send(MAGE_INPUT)
      .expect(201)
  })

  afterAll(async () => {
    await ctx.close()
  })

  it('REQ-271: classe criada sem os campos → strengths e weaknesses `[]`', async () => {
    const response = await request(ctx.app.getHttpServer()).get(
      '/lab/content/classes/mage'
    )

    expect(response.status).toBe(200)
    expect(response.body.classDefinition).toMatchObject({
      strengths: [],
      weaknesses: [],
    })
  })

  it('REQ-272: PUT com espaços nas pontas → 200 com os textos aparados, e o GET traz o mesmo', async () => {
    const response = await put({
      ...MAGE_INPUT,
      strengths: ['  Resistente.  '],
      weaknesses: [],
    })

    expect(response.status).toBe(200)
    expect(response.body.classDefinition).toMatchObject({
      strengths: ['Resistente.'],
      weaknesses: [],
    })
    const read = await request(ctx.app.getHttpServer()).get(
      '/lab/content/classes/mage'
    )
    expect(read.body.classDefinition).toMatchObject({
      strengths: ['Resistente.'],
      weaknesses: [],
    })
  })

  it('REQ-272: item com 160 caracteres e espaços nas pontas → aceito', async () => {
    const response = await put({
      ...MAGE_INPUT,
      strengths: [`  ${'a'.repeat(160)}  `],
    })

    expect(response.status).toBe(200)
    expect(response.body.classDefinition.strengths).toEqual(['a'.repeat(160)])
  })

  it('REQ-272: PUT sem strengths nem weaknesses → 200 com os dois `[]`', async () => {
    const response = await put(MAGE_INPUT)

    expect(response.status).toBe(200)
    expect(response.body.classDefinition).toMatchObject({
      strengths: [],
      weaknesses: [],
    })
  })

  it('REQ-272: strengths que não é lista → 400 CONTENT_INVALID em strengths', async () => {
    const response = await put({ ...MAGE_INPUT, strengths: 'forte' })

    expect(response.status).toBe(400)
    expect(response.body.error).toMatchObject(CONTENT_INVALID)
    expect(fieldsOf(response)).toEqual([
      { path: 'strengths', message: 'Informe uma lista de textos.' },
    ])
  })

  it('REQ-272: item em branco → 400 em weaknesses.1 "Preencha o texto."', async () => {
    const response = await put({ ...MAGE_INPUT, weaknesses: ['a', '   '] })

    expect(response.status).toBe(400)
    expect(fieldsOf(response)).toEqual([
      { path: 'weaknesses.1', message: 'Preencha o texto.' },
    ])
  })

  it('REQ-272: item que não é texto → 400 no índice "Preencha o texto."', async () => {
    const response = await put({ ...MAGE_INPUT, strengths: ['a', 'b', 3] })

    expect(response.status).toBe(400)
    expect(fieldsOf(response)).toEqual([
      { path: 'strengths.2', message: 'Preencha o texto.' },
    ])
  })

  it('REQ-272: 7 itens → 400 em strengths "Use no máximo 6 itens."', async () => {
    const response = await put({
      ...MAGE_INPUT,
      strengths: Array(7).fill('a'),
    })

    expect(response.status).toBe(400)
    expect(fieldsOf(response)).toEqual([
      { path: 'strengths', message: 'Use no máximo 6 itens.' },
    ])
  })

  it('REQ-272: item com 161 caracteres → 400 em strengths.0 "Use no máximo 160 caracteres."', async () => {
    const response = await put({
      ...MAGE_INPUT,
      strengths: ['a'.repeat(161)],
    })

    expect(response.status).toBe(400)
    expect(fieldsOf(response)).toEqual([
      { path: 'strengths.0', message: 'Use no máximo 160 caracteres.' },
    ])
  })

  it('REQ-272: lista longa com item inválido → os dois problemas, o da lista primeiro', async () => {
    const response = await put({
      ...MAGE_INPUT,
      strengths: ['a', 'b', 'c', 'd', 'e', 'f', ' '],
    })

    expect(response.status).toBe(400)
    expect(fieldsOf(response)).toEqual([
      { path: 'strengths', message: 'Use no máximo 6 itens.' },
      { path: 'strengths.6', message: 'Preencha o texto.' },
    ])
  })

  it('REQ-272: recusa não altera a classe gravada', async () => {
    await put({ ...MAGE_INPUT, strengths: ['Mantida.'] }).expect(200)
    await put({ ...MAGE_INPUT, strengths: 'forte' }).expect(400)

    const read = await request(ctx.app.getHttpServer()).get(
      '/lab/content/classes/mage'
    )
    expect(read.body.classDefinition.strengths).toEqual(['Mantida.'])
  })

  it('REQ-272: o class.json só leva os campos quando não vazios (D-217 d)', async () => {
    const file = join(ctx.root, 'bosque', 'class.json')
    const withTexts = JSON.parse(await readFile(file, 'utf8')) as object[]
    expect(withTexts[0]).toMatchObject({ strengths: ['Mantida.'] })
    expect(withTexts[0]).not.toHaveProperty('weaknesses')

    await put(MAGE_INPUT).expect(200)
    const empty = JSON.parse(await readFile(file, 'utf8')) as object[]
    expect(empty[0]).not.toHaveProperty('strengths')
    expect(empty[0]).not.toHaveProperty('weaknesses')
  })

  it('REQ-272: exportar e importar de novo → os dois campos chegam iguais', async () => {
    const server = ctx.app.getHttpServer()
    await put({
      ...MAGE_INPUT,
      strengths: ['Dano à distância.', 'Rápido.'],
      weaknesses: ['Frágil.'],
    }).expect(200)

    const exported = await request(server).get(
      '/lab/content/collections/bosque/export'
    )
    expect(exported.body.classes[0].classDefinition).toMatchObject({
      strengths: ['Dano à distância.', 'Rápido.'],
      weaknesses: ['Frágil.'],
    })

    await request(server)
      .post('/lab/content/import?replace=true')
      .send(exported.body)
      .expect(201)
    const read = await request(server).get('/lab/content/classes/mage')
    expect(read.body.classDefinition).toMatchObject({
      strengths: ['Dano à distância.', 'Rápido.'],
      weaknesses: ['Frágil.'],
    })
  })

  it('REQ-272: arquivo exportado antes desta versão importa com `[]`', async () => {
    const server = ctx.app.getHttpServer()
    const exported = (
      await request(server).get('/lab/content/collections/bosque/export')
    ).body as {
      classes: { classDefinition: Record<string, unknown> }[]
    }
    for (const entry of exported.classes) {
      delete entry.classDefinition.strengths
      delete entry.classDefinition.weaknesses
    }

    await request(server)
      .post('/lab/content/import?replace=true')
      .send(exported)
      .expect(201)
    const read = await request(server).get('/lab/content/classes/mage')
    expect(read.body.classDefinition).toMatchObject({
      strengths: [],
      weaknesses: [],
    })
  })

  it('REQ-272: import com item inválido → 400 em classes.0.classDefinition.strengths.1; nada muda', async () => {
    const server = ctx.app.getHttpServer()
    const exported = (
      await request(server).get('/lab/content/collections/bosque/export')
    ).body as {
      classes: { classDefinition: Record<string, unknown> }[]
    }
    exported.classes[0].classDefinition.strengths = ['ok', '  ']

    const response = await request(server)
      .post('/lab/content/import?replace=true')
      .send(exported)

    expect(response.status).toBe(400)
    expect(fieldsOf(response)).toEqual([
      {
        path: 'classes.0.classDefinition.strengths.1',
        message: 'Preencha o texto.',
      },
    ])
  })
})
