import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import { resetCampaign, WARRIOR_BODY } from '../../../../../test/parties-e2e'

describe('Equipamento com specializationRestriction (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()

  beforeAll(async () => {
    ctx = await createContentApp(async (root) => {
      const classes = join(root, 'fixture/class.json')
      const definitions = JSON.parse(await readFile(classes, 'utf8'))
      definitions.find(
        (entry: { playerClass: string }) => entry.playerClass === 'warrior'
      ).specializations = ['knight', 'guard', 'duelist', 'champion'].map(
        (id) => ({
          id,
          name: id === 'knight' ? 'Cavaleiro' : id,
          additionalAttributes: ['dexterity'],
          reinforcedAttributes: [],
          effects: [],
        })
      )
      await writeFile(classes, JSON.stringify(definitions))
      const restriction = [{ classId: 'warrior', specializationId: 'knight' }]
      const abilities = join(root, 'abilities.json')
      const list = JSON.parse(await readFile(abilities, 'utf8'))
      const rest = list.find(
        (entry: { ability: { id: string } }) => entry.ability.id === 'pony-rest'
      )
      list.push({
        ...rest,
        ability: {
          ...rest.ability,
          id: 'knight-rest',
          specializationRestriction: restriction,
        },
      })
      await writeFile(abilities, JSON.stringify(list))
      const equipment = join(root, 'fixture/equipment.json')
      const cards = JSON.parse(await readFile(equipment, 'utf8'))
      cards.push({
        ...cards.find(
          (card: { id: string }) => card.id === 'fixture.arcane-wand'
        ),
        id: 'fixture.knight-staff',
        classRestriction: [],
        specializationRestriction: restriction,
        abilityIds: ['knight-rest'],
      })
      await writeFile(equipment, JSON.stringify(cards))
    })
  })

  afterAll(async () => {
    await ctx?.close()
  })

  it('REQ-263: equipar exige Cavaleiro e usar exige a trava cumprida', async () => {
    await resetCampaign(ctx.app)
    const {
      body: { id, members },
    } = await request(server()).post('/parties').send(WARRIOR_BODY).expect(201)
    await request(server()).post(`/parties/${id}/session`).expect(200)
    const cardId = 'fixture.knight-staff'
    await request(server())
      .post(`/lab/parties/${id}/members/${members[0].id}/grants`)
      .send({ type: 'card', cardId, quantity: 1 })
      .expect(200)
    const equip = () =>
      request(server())
        .post(`/parties/${id}/actions`)
        .send({ type: 'prepare', operation: 'equip', cardId })
    const denied = await equip().expect(409)
    expect(denied.body.error.details.reason).toBe('classRestricted')
    const db = ctx.app.get<Database>(DRIZZLE)
    async function setKnight(deckLockMet: boolean) {
      const [row] = await db.select().from(parties).where(eq(parties.id, id))
      const state = row.state as { members: { player: object }[] }
      Object.assign(state.members[0].player, {
        specializations: [
          { playerClass: 'warrior', specializationId: 'knight', deckLockMet },
        ],
      })
      await db.update(parties).set({ state }).where(eq(parties.id, id))
    }
    await setKnight(false)
    const equipped = await equip().expect(200)
    const ability = expect.objectContaining({ abilityId: 'knight-rest' })
    expect(equipped.body.members[0].player.usableAbilities).not.toContainEqual(
      ability
    )
    await setKnight(true)
    const active = await request(server()).get(`/parties/${id}`).expect(200)
    expect(active.body.members[0].player.usableAbilities).toContainEqual(
      ability
    )
  })

  const baseOf = async (id: string) => {
    const response = await request(server())
      .get(`/lab/content/cards/${id}`)
      .expect(200)
    const {
      id: cardId,
      collectionId,
      ...rest
    } = response.body.card as Record<string, unknown> & {
      id: string
      collectionId: string
    }
    delete rest.imageUrl
    delete rest.thumbnailUrl
    delete rest.abilities
    return { ...rest, slug: cardId.slice(collectionId.length + 1) }
  }

  it('REQ-263 (cenário "Especialização"): o editor grava e devolve specializationRestriction; conteúdo existente sai com []', async () => {
    const base = await baseOf('fixture.arcane-wand')
    const existing = await request(server())
      .get('/lab/content/cards/fixture.arcane-wand')
      .expect(200)
    expect(existing.body.card.specializationRestriction).toEqual([])

    const created = await request(server())
      .post('/lab/content/collections/fixture/cards')
      .send({
        ...base,
        slug: 'knight-wand',
        classRestriction: [],
        specializationRestriction: [
          { classId: 'warrior', specializationId: 'knight' },
        ],
      })
    expect(created.status, JSON.stringify(created.body)).toBe(201)
    expect(created.body.card.specializationRestriction).toEqual([
      { classId: 'warrior', specializationId: 'knight' },
    ])
    const read = await request(server())
      .get('/lab/content/cards/fixture.knight-wand')
      .expect(200)
    expect(read.body.card.specializationRestriction).toEqual([
      { classId: 'warrior', specializationId: 'knight' },
    ])
  })

  it('REQ-263: classe fora dos valores → 400 CONTENT_INVALID em specializationRestriction.0.classId', async () => {
    const base = await baseOf('fixture.arcane-wand')
    const response = await request(server())
      .post('/lab/content/collections/fixture/cards')
      .send({
        ...base,
        slug: 'wand-bad',
        specializationRestriction: [
          { classId: 'nao-existe', specializationId: 'knight' },
        ],
      })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('CONTENT_INVALID')
    expect(response.body.error.details.fields[0].path).toBe(
      'specializationRestriction.0.classId'
    )
  })
})
