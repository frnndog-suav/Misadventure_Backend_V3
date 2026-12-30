import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../../../../../test/lab-app'

describe('GET /catalog/classes (e2e)', () => {
  let app: INestApplication

  beforeAll(async () => {
    app = await createApp(false)
  })

  afterAll(async () => {
    await app.close()
  })

  it('REQ-27: responde 200 com as classes publicadas em ordem de playerClass', async () => {
    const response = await request(app.getHttpServer()).get('/catalog/classes')

    expect(response.status).toBe(200)
    expect(
      response.body.map((c: { playerClass: string }) => c.playerClass)
    ).toEqual(['rogue', 'warrior'])
    expect(response.body[1]).toEqual({
      playerClass: 'warrior',
      collectionId: 'fixture',
      name: 'Guerreiro',
      essentialAttributes: ['strength', 'endurance'],
      description: 'Linha de frente que vence pelo desgaste e pela força.',
      flavorText: 'Cada cicatriz é uma lição aprendida.',
      attributeAffinity: {
        strength: 'essential',
        dexterity: 'medium',
        endurance: 'essential',
        intelligence: 'low',
        wisdom: 'low',
        charisma: 'medium',
        spirit: 'high',
        sanity: 'medium',
        luck: 'low',
      },
      artAssetId: null,
      imageUrl: null,
      thumbnailUrl: null,
      lockMinimums: { strength: 10, endurance: 10 },
      specializations: [],
      strengths: ['Aguenta a linha de frente.', 'Dano alto corpo a corpo.'],
      weaknesses: ['Pouca defesa contra magia.'],
      baseModifiers: {
        attack: 6,
        defense: 5,
        accuracy: 45,
        evasion: 15,
        celerity: 8,
        piercing: 0,
        reflection: 0,
      },
      starterDeck: [
        { cardId: 'fixture.endurance-basic', copies: 30 },
        { cardId: 'fixture.strength-basic', copies: 30 },
      ],
      // REQ-320: os valores têm teste próprio em take-party-action (FEAT-53).
      techniques: [
        expect.objectContaining({ attribute: 'strength' }),
        expect.objectContaining({ attribute: 'endurance' }),
      ],
    })
  })
  it('REQ-271: classe sem os campos gravados (rogue) traz `[]` nos dois', async () => {
    const response = await request(app.getHttpServer()).get('/catalog/classes')

    expect(response.body[0]).toMatchObject({
      playerClass: 'rogue',
      strengths: [],
      weaknesses: [],
    })
  })

  it('REQ-228: cada classe traz os 9 atributos, com essential só nos essenciais', async () => {
    const response = await request(app.getHttpServer()).get('/catalog/classes')

    for (const entry of response.body as {
      essentialAttributes: string[]
      attributeAffinity: Record<string, string>
    }[]) {
      expect(Object.keys(entry.attributeAffinity)).toHaveLength(9)
      const essential = Object.entries(entry.attributeAffinity)
        .filter(([, level]) => level === 'essential')
        .map(([attribute]) => attribute)
      expect(essential.sort()).toEqual([...entry.essentialAttributes].sort())
    }
  })
})
