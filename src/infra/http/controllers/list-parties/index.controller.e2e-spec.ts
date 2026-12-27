import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'
import {
  ISO_UTC,
  postParty,
  resetCampaign,
} from '../../../../../test/parties-e2e'

describe('GET /parties (e2e)', () => {
  let app: INestApplication

  beforeAll(async () => {
    app = await createApp(false)
  })

  beforeEach(async () => {
    await resetCampaign(app)
  })

  afterAll(async () => {
    await app.close()
  })

  it('REQ-178: publica opções de criação com o laboratório desligado', async () => {
    await request(app.getHttpServer())
      .get('/parties/creation-options')
      .expect(200, { minPlayers: 1, maxPlayers: 6 })
  })

  it('REQ-268: sem saves → página vazia', async () => {
    const response = await request(app.getHttpServer()).get('/parties')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
    })
  })

  it('REQ-18: resumo de cada save, do savedAt mais recente para o mais antigo', async () => {
    const first = await postParty(app)
    const second = await postParty(app, {
      name: 'Outro',
      characterName: 'Bo',
      playerClass: 'rogue',
    })
    // Continuar o primeiro atualiza o savedAt: ele passa para o topo.
    // A espera garante um instante diferente do relógio real.
    await new Promise((resolve) => setTimeout(resolve, 5))
    await request(app.getHttpServer())
      .post(`/parties/${first.id}/session`)
      .expect(200)

    const response = await request(app.getHttpServer()).get('/parties')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      items: [
        {
          id: first.id,
          name: 'Os Teimosos',
          status: 'inSession',
          characterNames: ['Lia'],
          createdAt: first.createdAt,
          savedAt: expect.stringMatching(ISO_UTC),
          currentDimension: {
            dimensionCardId: 'fixture.test-dimension',
            name: 'Dimensão de Teste',
            collectionId: 'fixture',
            collectionName: 'Coleção de Teste',
            round: 1,
            playTimeSeconds: 0,
          },
          completedDimensionCount: 0,
        },
        {
          id: second.id,
          name: 'Outro',
          status: 'idle',
          characterNames: ['Bo'],
          createdAt: second.createdAt,
          savedAt: second.savedAt,
          currentDimension: {
            dimensionCardId: 'fixture.test-dimension',
            name: 'Dimensão de Teste',
            collectionId: 'fixture',
            collectionName: 'Coleção de Teste',
            round: 1,
            playTimeSeconds: 0,
          },
          completedDimensionCount: 0,
        },
      ],
      total: 2,
      page: 1,
      pageSize: 10,
    })
  })

  describe('REQ-268 a REQ-270: cenários do aditivo de saves paginados', () => {
    let a: { id: string; createdAt: string }
    let b: { id: string; createdAt: string }
    let c: { id: string; createdAt: string }

    const pause = () => new Promise((resolve) => setTimeout(resolve, 20))
    const names = async (query: string) => {
      const response = await request(app.getHttpServer()).get(
        `/parties${query}`
      )
      expect(response.status).toBe(200)
      return response.body.items.map((item: { name: string }) => item.name)
    }

    beforeEach(async () => {
      a = (await postParty(app)) as unknown as typeof a
      await pause()
      b = (await postParty(app, {
        name: 'Ávidos',
        characterName: 'João',
        playerClass: 'warrior',
      })) as unknown as typeof b
      await pause()
      c = (await postParty(app, {
        name: 'os errantes',
        characterName: 'Bia',
        playerClass: 'warrior',
      })) as unknown as typeof c
      await pause()
      await request(app.getHttpServer())
        .post(`/parties/${b.id}/session`)
        .expect(200)
    })

    it('sem query: três itens em savedAt decrescente', async () => {
      const response = await request(app.getHttpServer()).get('/parties')

      expect(response.body).toMatchObject({ total: 3, page: 1, pageSize: 10 })
      expect(
        response.body.items.map((item: { id: string }) => item.id)
      ).toEqual([b.id, c.id, a.id])
    })

    it('página além do fim → items vazio com o total real', async () => {
      const response = await request(app.getHttpServer()).get(
        '/parties?pageSize=10&page=2'
      )

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        items: [],
        total: 3,
        page: 2,
        pageSize: 10,
      })
    })

    it('filtros q, character e status', async () => {
      expect(await names('?q=TEIM')).toEqual(['Os Teimosos'])
      expect(await names('?q=avidos')).toEqual(['Ávidos'])
      expect(await names('?character=joao')).toEqual(['Ávidos'])
      const inSession = await request(app.getHttpServer()).get(
        '/parties?status=inSession'
      )
      expect(inSession.body.total).toBe(1)
      expect(inSession.body.items[0].id).toBe(b.id)
    })

    it('ordenação por name, status e createdAt', async () => {
      expect(await names('?sort=name')).toEqual([
        'Ávidos',
        'os errantes',
        'Os Teimosos',
      ])
      expect(await names('?sort=status')).toEqual([
        'Ávidos',
        'os errantes',
        'Os Teimosos',
      ])
      expect(await names('?sort=createdAt&order=asc')).toEqual([
        'Os Teimosos',
        'Ávidos',
        'os errantes',
      ])
    })

    it('intervalo de savedAt: savedTo é exclusivo', async () => {
      const from = encodeURIComponent(c.createdAt)
      expect(await names(`?savedFrom=${from}`)).toEqual([
        'Ávidos',
        'os errantes',
      ])
      expect(await names(`?savedTo=${from}`)).toEqual(['Os Teimosos'])
    })

    it('pageSize=11 → 400 PARTY_QUERY_INVALID', async () => {
      const response = await request(app.getHttpServer()).get(
        '/parties?pageSize=11'
      )

      expect(response.status).toBe(400)
      expect(response.body).toEqual({
        error: {
          code: 'PARTY_QUERY_INVALID',
          message: 'Filtro de jogos inválido.',
          details: {
            fields: [{ field: 'pageSize', reason: 'invalidValue' }],
          },
        },
      })
    })

    it('savedFrom > savedTo → rangeInverted em savedTo', async () => {
      const response = await request(app.getHttpServer()).get(
        '/parties?savedFrom=2026-12-02T00:00:00Z&savedTo=2026-12-01T00:00:00Z'
      )

      expect(response.status).toBe(400)
      expect(response.body.error.details.fields).toEqual([
        { field: 'savedTo', reason: 'rangeInverted' },
      ])
    })

    it('status=x&page=0 → dois motivos na ordem do contrato', async () => {
      const response = await request(app.getHttpServer()).get(
        '/parties?status=x&page=0'
      )

      expect(response.status).toBe(400)
      expect(response.body.error.details.fields).toEqual([
        { field: 'status', reason: 'invalidValue' },
        { field: 'page', reason: 'invalidValue' },
      ])
    })

    it('parâmetro repetido → invalidValue; q repetido usa o primeiro', async () => {
      const repeated = await request(app.getHttpServer()).get(
        '/parties?status=idle&status=frozen'
      )
      expect(repeated.status).toBe(400)
      expect(repeated.body.error.details.fields).toEqual([
        { field: 'status', reason: 'invalidValue' },
      ])
      expect(await names('?q=teim&q=avidos&x=1')).toEqual(['Os Teimosos'])
    })
  })
})
