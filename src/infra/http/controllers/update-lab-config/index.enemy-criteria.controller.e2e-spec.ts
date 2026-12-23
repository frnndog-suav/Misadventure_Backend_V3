import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { GameConfigRepository } from '@/domain/lab/application/repositories/game-config-repository'
import { GAME_CONFIG_DEFAULTS } from '@/domain/lab/enterprise/value-objects/game-config/defaults'
import { createApp } from '../../../../../test/lab-app'

const DEFAULTS = {
  aggressive: ['lowestDefense'],
  defensive: ['lastAttacker', 'lowestDefense'],
  support: ['lowestDefense'],
  hunter: ['lowestHealth'],
}
const TARGETS = {
  aggressive: ['knockoutChance', 'healer', 'lowestDefense'],
  defensive: ['lastAttacker', 'lowestDefense'],
  support: ['highestThreat'],
  hunter: ['lowestHealth'],
}
const ABILITIES = {
  aggressive: ['finisher', 'area', 'highestPower'],
  defensive: ['selfBuffOrContinuous', 'highestPower'],
  support: ['supportWoundedAlly', 'highestPower'],
  hunter: ['highestPower'],
}

/** CONTRATO, FEAT-46: cenários 1 a 6. */
describe('Critérios dos inimigos no laboratório (e2e)', () => {
  let app: INestApplication
  const server = () => app.getHttpServer()
  const patch = (body: object) =>
    request(server()).patch('/lab/config').send(body)
  const values = async () =>
    (await request(server()).get('/lab/config').expect(200)).body.values

  beforeAll(async () => {
    app = await createApp(true)
  })

  beforeEach(async () => {
    await app.get(GameConfigRepository).delete()
  })

  afterAll(async () => {
    await app.close()
  })

  it('REQ-288 (cenário 1): instalação limpa traz os padrões e o limite', async () => {
    const { body } = await request(server()).get('/lab/config').expect(200)
    expect(body.values.enemyTargetPriorities).toEqual(DEFAULTS)
    expect(body.defaults.enemyTargetPriorities).toEqual(DEFAULTS)
    expect(body.limits.enemyTargetPriorities).toEqual({ minEntries: 1 })
  })

  it('REQ-288 (cenário 2): PATCH grava as listas na ordem e não muda o resto', async () => {
    const response = await patch({ enemyTargetPriorities: TARGETS }).expect(200)
    const expected = {
      ...GAME_CONFIG_DEFAULTS,
      enemyTargetPriorities: TARGETS,
    }
    expect(response.body.values).toEqual(expected)
    expect(await values()).toEqual(expected)
  })

  it.each([
    ['cenário 3', { aggressive: [] }, 'aggressive', 'outOfRange'],
    [
      'cenário 3',
      { aggressive: ['healer', 'healer'] },
      'aggressive',
      'outOfRange',
    ],
    ['cenário 3', { aggressive: ['nope'] }, 'aggressive', 'outOfRange'],
    ['cenário 4', { boss: ['healer'] }, 'boss', 'unknownKey'],
  ])(
    'REQ-288 (%s): recusa %j e mantém as listas salvas',
    async (_scenario, change, profile, reason) => {
      await patch({ enemyTargetPriorities: TARGETS }).expect(200)
      const response = await patch({
        enemyTargetPriorities: { ...TARGETS, ...change },
      }).expect(400)
      expect(response.body.error).toMatchObject({
        code: 'LAB_CONFIG_INVALID',
        details: {
          fields: [{ field: `enemyTargetPriorities.${profile}`, reason }],
        },
      })
      expect((await values()).enemyTargetPriorities).toEqual(TARGETS)
    }
  )

  it('REQ-289 (cenários 5 e 6): aceita area e finisher; o reset volta as duas chaves', async () => {
    const response = await patch({
      enemyAbilityPriorities: ABILITIES,
      enemyTargetPriorities: TARGETS,
    }).expect(200)
    expect(response.body.values.enemyAbilityPriorities).toEqual(ABILITIES)

    const reset = await request(server()).post('/lab/config/reset')
    expect(reset.body.values).toEqual(GAME_CONFIG_DEFAULTS)
    expect(await values()).toEqual(GAME_CONFIG_DEFAULTS)
  })
})
