import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import {
  makeCombatEventCard,
  toCardInput,
} from '../../../../../test/factories/make-card'

/** CONTRATO, FEAT-46: cenários 7 e 8. */
describe('Critérios dos inimigos no Editor (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()

  beforeAll(async () => {
    ctx = await createContentApp()
  })

  afterAll(async () => {
    await ctx.close()
  })

  const rules = {
    targetPriority: ['healer', 'lowestHealth'],
    abilityPriority: ['finisher', 'highestPower'],
  }
  const input = (combatRules: object, slug = 'hunting-pack') => {
    const card = toCardInput(makeCombatEventCard(), slug)
    const [enemy] = card.enemies as object[]
    return { ...card, title: slug, enemies: [{ ...enemy, combatRules }] }
  }
  const savedRules = async () => {
    const { body } = await request(server())
      .get('/lab/content/cards/fixture.hunting-pack')
      .expect(200)
    return body.card.enemies[0].combatRules
  }
  const exported = async () => {
    const { body } = await request(server())
      .get('/lab/content/collections/fixture/export')
      .expect(200)
    return body
  }

  it('REQ-288 (cenário 7): salvar, ler e exportar preservam as listas', async () => {
    await request(server())
      .post('/lab/content/collections/fixture/cards')
      .send(input(rules))
      .expect(201)
    expect(await savedRules()).toEqual(rules)
    // Lida de novo do arquivo, no boot.
    await ctx.restart()
    expect(await savedRules()).toEqual(rules)

    const entry = (await exported()).cards.find(
      ({ card }: { card: { id: string } }) => card.id === 'fixture.hunting-pack'
    )
    expect(entry.card.enemies[0].combatRules).toEqual(rules)
  })

  it.each([
    [[], '', 'Não pode ficar vazio.'],
    [['healer', 'healer'], '.1', 'Valor repetido.'],
    [['nope'], '.0', 'Formato inválido.'],
  ])(
    'REQ-288 (cenário 8): recusa targetPriority %j ao salvar e ao importar',
    async (targetPriority, suffix, message) => {
      const path = `enemies.0.combatRules.targetPriority${suffix}`
      const saved = await request(server())
        .put('/lab/content/cards/fixture.hunting-pack')
        .send(input({ ...rules, targetPriority }))
        .expect(400)
      expect(saved.body.error.code).toBe('CONTENT_INVALID')
      expect(saved.body.error.details.fields).toEqual([{ path, message }])
      expect(await savedRules()).toEqual(rules)

      const file = await exported()
      const index = file.cards.findIndex(
        ({ card }: { card: { id: string } }) =>
          card.id === 'fixture.hunting-pack'
      )
      file.cards[index].card.enemies[0].combatRules = { targetPriority }
      const imported = await request(server())
        .post('/lab/content/import?replace=true')
        .send(file)
      expect(imported.status).toBe(400)
      // A fixture exportada tem outras recusas próprias no import.
      expect(imported.body.error.details.fields).toContainEqual({
        path: `cards.${index}.card.${path}`,
        message,
      })
      expect(await savedRules()).toEqual(rules)
    }
  )
})
