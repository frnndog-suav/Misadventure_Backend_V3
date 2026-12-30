import { makeEffect } from '../../../../../test/factories/make-card'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  CONTENT_INVALID,
  createContentApp,
} from '../../../../../test/content-app'
import { makeLibraryAbility } from '../../../../../test/factories/make-library-ability'

const NEW_ABILITY = makeLibraryAbility({
  id: 'fixture.ember',
  name: 'Brasa',
  text: 'Queima o alvo.',
})

describe('/lab/content/abilities (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  const server = () => ctx.app.getHttpServer()

  it('REQ-267: grava, substitui e publica duração relativa e recusa carta desconhecida', async () => {
    const url = '/lab/content/abilities'
    const effect = makeEffect({
      text: 'Ataque +2',
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
      ],
      mark: 'buff',
      duration: { kind: 'whileAbilityActive', cardId: null },
    })
    const ability = makeLibraryAbility({
      id: 'fixture.relative',
      target: 'self',
      power: null,
      effects: [effect],
    })
    const path = url + '/' + ability.id
    await request(server()).post(url).send(ability).expect(201)
    await request(server()).put(path).send(ability).expect(200)
    await request(server())
      .post(path + '/publish')
      .expect(200)
    expect(
      (await request(server()).get(path).expect(200)).body.ability
    ).toEqual(ability)
    const enemy = { ...ability, id: 'fixture.relative-enemy', holder: 'enemy' }
    await request(server()).post(url).send(enemy).expect(201)
    const bad = await request(server())
      .put(path)
      .send({
        ...ability,
        effects: [
          {
            ...effect,
            duration: { kind: 'whileAbilityActive', cardId: 'nao-existe' },
          },
        ],
      })
      .expect(400)
    expect(bad.body.error).toMatchObject({
      code: 'CONTENT_INVALID',
      details: { fields: [{ path: 'effects.0.duration.cardId' }] },
    })
  })

  it('REQ-259 (cenário "Criar"): POST → 201 EditorAbility em rascunho; GET devolve o mesmo', async () => {
    const created = await request(server())
      .post('/lab/content/abilities')
      .send(NEW_ABILITY)

    expect(created.status).toBe(201)
    expect(created.body).toEqual({
      ability: NEW_ABILITY,
      status: 'draft',
      usedBy: [],
      updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    })
    const read = await request(server()).get(
      '/lab/content/abilities/fixture.ember'
    )
    expect(read.status).toBe(200)
    expect(read.body).toEqual(created.body)
  })

  it('REQ-259: id já usado → 409 CONTENT_ID_TAKEN', async () => {
    const response = await request(server())
      .post('/lab/content/abilities')
      .send({ ...NEW_ABILITY, id: 'fixture.flame-cut' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONTENT_ID_TAKEN')
  })

  it('REQ-315: só jogador pode revelar', async () => {
    const result = await request(server())
      .post('/lab/content/abilities')
      .send({
        ...NEW_ABILITY,
        id: 'fixture.reveal',
        holder: 'both',
        effects: [
          {
            text: 'Revele.',
            trigger: null,
            cost: [],
            activation: [
              {
                kind: 'revealEnemyInfo',
                info: ['abilities'],
                target: 'allEnemies',
              },
            ],
            duration: { kind: 'immediate' },
            mark: null,
          },
        ],
      })
      .expect(400)
    expect(result.body.error.code).toBe('CONTENT_INVALID')
    expect(result.body.error.details.fields).toContainEqual({
      path: 'holder',
      message: 'O campo é incompatível com a habilidade.',
    })
  })
  it('REQ-337 — FEAT-59 6: só passiva de inimigo impede o Reforço', async () => {
    const send = (id: string, override: object) =>
      request(server())
        .post('/lab/content/abilities')
        .send({
          ...NEW_ABILITY,
          id,
          holder: 'enemy',
          form: 'passive',
          target: 'self',
          cost: [],
          power: null,
          effects: [
            {
              text: 'Sem Reforço contra ele.',
              trigger: null,
              cost: [],
              activation: [{ kind: 'forbidAttackBoost' }],
              duration: { kind: 'infinite' },
              mark: 'buff',
            },
          ],
          ...override,
        })
    const created = await send('fixture.presence', {}).expect(201)
    expect(created.body.ability.effects[0].activation).toEqual([
      { kind: 'forbidAttackBoost' },
    ])
    const refused = await send('fixture.presence-2', {
      holder: 'player',
    }).expect(400)
    expect(refused.body.error).toMatchObject(CONTENT_INVALID)
    expect(refused.body.error.details.fields).toEqual([
      { path: 'holder', message: 'O campo é incompatível com a habilidade.' },
    ])
  })
  it('REQ-259: holder inválido e inimigo com restrição → 400 CONTENT_INVALID por campo, em pt-BR', async () => {
    const holder = await request(server())
      .post('/lab/content/abilities')
      .send({ ...NEW_ABILITY, id: 'fixture.bad-1', holder: 'monster' })
    const enemy = await request(server())
      .post('/lab/content/abilities')
      .send({
        ...NEW_ABILITY,
        id: 'fixture.bad-2',
        holder: 'enemy',
        classRestriction: ['mage'],
      })
    const slot = await request(server())
      .post('/lab/content/abilities')
      .send({
        ...NEW_ABILITY,
        id: 'fixture.bad-3',
        equipmentRestriction: {
          ...NEW_ABILITY.equipmentRestriction,
          slots: ['weapon', 'armor'],
        },
      })

    for (const response of [holder, enemy, slot]) {
      expect(response.status).toBe(400)
      expect(response.body.error).toMatchObject(CONTENT_INVALID)
    }
    expect(holder.body.error.details.fields[0].path).toBe('holder')
    expect(enemy.body.error.details.fields).toEqual([
      {
        path: 'classRestriction',
        message:
          'Habilidade exclusiva de inimigo não tem restrição de classe nem de especialização.',
      },
    ])
    expect(slot.body.error.details.fields[0].path).toBe(
      'equipmentRestriction.slots.1'
    )
  })

  it('REQ-259: PUT substitui e mantém o status; PUT em inexistente → 404 ABILITY_NOT_FOUND', async () => {
    const replaced = await request(server())
      .put('/lab/content/abilities/fixture.flame-cut')
      .send(makeLibraryAbility({ power: 9 }))
    const missing = await request(server())
      .put('/lab/content/abilities/fixture.nope')
      .send(NEW_ABILITY)

    expect(replaced.status).toBe(200)
    expect(replaced.body.status).toBe('published')
    expect(replaced.body.ability.power).toBe(9)
    expect(missing.status).toBe(404)
    expect(missing.body.error).toEqual({
      code: 'ABILITY_NOT_FOUND',
      message: 'Habilidade não encontrada.',
    })
  })

  it('REQ-259: PUT com id novo em habilidade publicada → 409 CONTENT_LOCKED', async () => {
    const response = await request(server())
      .put('/lab/content/abilities/fixture.shatter')
      .send({ ...NEW_ABILITY, id: 'fixture.other' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('CONTENT_LOCKED')
  })

  it('REQ-259: publish → 200 published; duplicate → 201 draft com id novo', async () => {
    const published = await request(server()).post(
      '/lab/content/abilities/fixture.ember/publish'
    )
    const copy = await request(server()).post(
      '/lab/content/abilities/fixture.ember/duplicate'
    )
    const missing = await request(server()).post(
      '/lab/content/abilities/fixture.nope/publish'
    )

    expect(published.status).toBe(200)
    expect(published.body.status).toBe('published')
    expect(copy.status).toBe(201)
    expect(copy.body.status).toBe('draft')
    expect(copy.body.ability.id).toBe('fixture.ember-copia')
    expect(missing.status).toBe(404)
  })

  it('REQ-259: o rascunho que sai pelo PUT e a lista em disco sobrevivem ao reinício do app', async () => {
    await ctx.restart()

    const response = await request(server()).get(
      '/lab/content/abilities/fixture.ember-copia'
    )

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('draft')
  })

  it('REQ-259: DELETE → 204 e depois 404; inexistente → 404', async () => {
    const deleted = await request(server()).delete(
      '/lab/content/abilities/fixture.ember-copia'
    )
    const again = await request(server()).delete(
      '/lab/content/abilities/fixture.ember-copia'
    )
    const gone = await request(server()).get(
      '/lab/content/abilities/fixture.ember-copia'
    )

    expect(deleted.status).toBe(204)
    expect(again.status).toBe(404)
    expect(gone.status).toBe(404)
  })
})
