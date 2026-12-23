import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import {
  makeCombatEventCard,
  toCardInput,
} from '../../../../../test/factories/make-card'
import { makeLibraryAbility } from '../../../../../test/factories/make-library-ability'

/** CONTRATO, FEAT-47: cenários 1 a 3. */
describe('Fases e habilidade anunciada no Editor (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()

  beforeAll(async () => {
    ctx = await createContentApp()
  })
  afterAll(async () => ctx.close())

  const phases = [
    {
      healthBelowPercent: 70,
      behavior: 'hunter',
      modifiers: { attack: 2, defense: -1 },
    },
    {
      healthBelowPercent: 30,
      targetPriority: ['knockoutChance', 'lowestHealth'],
      abilityPriority: ['finisher', 'highestPower'],
      abilityIds: ['fixture.shatter'],
    },
  ]
  const input = (extra: object, slug = 'phased-pack') => {
    const card = toCardInput(makeCombatEventCard(), slug)
    const [enemy] = card.enemies as object[]
    return {
      ...card,
      title: slug,
      enemies: [{ ...enemy, abilityIds: ['fixture.shatter'], ...extra }],
    }
  }
  const saved = async (slug = 'phased-pack') =>
    (
      await request(server())
        .get(`/lab/content/cards/fixture.${slug}`)
        .expect(200)
    ).body.card.enemies[0]
  const exported = async () =>
    (
      await request(server())
        .get('/lab/content/collections/fixture/export')
        .expect(200)
    ).body

  it('REQ-292 (cenário 1): salvar, ler e exportar preservam as fases; ausente continua ausente', async () => {
    const post = (body: object) =>
      request(server())
        .post('/lab/content/collections/fixture/cards')
        .send(body)
        .expect(201)
    await post(input({ phases }))
    await post(input({}, 'plain-pack'))
    expect((await saved()).phases).toEqual(phases)
    // Lida de novo do arquivo, no boot.
    await ctx.restart()
    expect((await saved()).phases).toEqual(phases)
    expect(await saved('plain-pack')).not.toHaveProperty('phases')

    const entries: { card: { id: string; enemies: object[] } }[] = (
      await exported()
    ).cards
    const enemyOf = (slug: string) =>
      entries.find(({ card }) => card.id === `fixture.${slug}`)!.card.enemies[0]
    expect(enemyOf('phased-pack')).toMatchObject({ phases })
    expect(enemyOf('plain-pack')).not.toHaveProperty('phases')
  })

  // Todos os casos da tabela estão em zod-card-input-parser.test.ts.
  it.each([
    [[], '', 'Não pode ficar vazio.'],
    [
      [{ healthBelowPercent: 50 }, { healthBelowPercent: 50 }],
      '.1.healthBelowPercent',
      'O limite precisa ser menor que o da fase anterior.',
    ],
    [
      [{ healthBelowPercent: 50, abilityIds: ['fixture.other'] }],
      '.0.abilityIds.0',
      'A habilidade informada não existe neste bloco.',
    ],
  ])(
    'REQ-292 (cenário 2): recusa phases %j ao salvar e ao importar',
    async (bad, suffix, message) => {
      const path = `enemies.0.phases${suffix}`
      const refused = await request(server())
        .put('/lab/content/cards/fixture.phased-pack')
        .send(input({ phases: bad }))
        .expect(400)
      expect(refused.body.error.code).toBe('CONTENT_INVALID')
      expect(refused.body.error.details.fields).toEqual([{ path, message }])

      const file = await exported()
      const index = file.cards.findIndex(
        ({ card }: { card: { id: string } }) =>
          card.id === 'fixture.phased-pack'
      )
      file.cards[index].card.enemies[0].phases = bad
      const imported = await request(server())
        .post('/lab/content/import?replace=true')
        .send(file)
      expect(imported.status).toBe(400)
      expect(imported.body.error.details.fields).toContainEqual({
        path: `cards.${index}.card.${path}`,
        message,
      })
      expect((await saved()).phases).toEqual(phases)
    }
  )

  it('REQ-292 (cenário 3): telegraphed lê true, assume false e recusa holder both', async () => {
    const url = '/lab/content/abilities'
    const { telegraphed: _omitted, ...ability } = makeLibraryAbility({
      id: 'fixture.warned-blow',
      holder: 'enemy',
    })
    void _omitted
    const read = async (id: string) =>
      (await request(server()).get(`${url}/${id}`).expect(200)).body.ability
        .telegraphed
    await request(server())
      .post(url)
      .send({ ...ability, telegraphed: true })
      .expect(201)
    expect(await read('fixture.warned-blow')).toBe(true)
    await request(server())
      .post(url)
      .send({ ...ability, id: 'fixture.plain-blow' })
      .expect(201)
    expect(await read('fixture.plain-blow')).toBe(false)

    const refused = await request(server())
      .post(url)
      .send({
        ...ability,
        id: 'fixture.both-blow',
        holder: 'both',
        telegraphed: true,
      })
      .expect(400)
    expect(refused.body.error).toMatchObject({
      code: 'CONTENT_INVALID',
      details: {
        fields: [
          {
            path: 'telegraphed',
            message:
              'Só habilidades exclusivas de inimigos, que não sejam Passivas nem Canalizadas, podem ser anunciadas.',
          },
        ],
      },
    })
  })
})
