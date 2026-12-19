import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { makeLibraryAbility } from '../../../../../test/factories/make-library-ability'

const H = 'fixture.flame-cut'
const R = 'fixture.sword-only'
const SWORD = 'fixture.blade-of-dusk'

/** A espada da fixture passa a citar `R` e `H` (cenários do contrato, FEAT-43). */
async function citeAbilities(root: string): Promise<void> {
  const path = join(root, 'fixture', 'equipment.json')
  const cards = JSON.parse(await readFile(path, 'utf8')) as {
    id: string
    abilityIds: string[]
  }[]
  const sword = cards.find(({ id }) => id === SWORD)
  if (!sword) throw new Error('espada fora da fixture')
  sword.abilityIds = [R, H]
  await writeFile(path, JSON.stringify(cards))
}

// Os casos compartilham o conteúdo: o `power` do 2º persiste nos seguintes.
describe('Habilidade em uso, edição viva e remoção (e2e)', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>
  const server = () => ctx.app.getHttpServer()

  beforeAll(async () => {
    ctx = await createContentApp(citeAbilities)
  })

  afterAll(async () => {
    await ctx.close()
  })

  const ability = async (id: string) =>
    (await request(server()).get(`/lab/content/abilities/${id}`).expect(200))
      .body

  it('REQ-262: GET da habilidade em uso traz usedBy, e a lista traz usedByCount e o filtro inUse', async () => {
    const swordUse = {
      kind: 'card',
      collectionId: 'fixture',
      cardId: SWORD,
      name: 'Lâmina do Crepúsculo',
    }

    expect((await ability(R)).usedBy).toEqual([swordUse])
    const used = await request(server())
      .get('/lab/content/abilities?inUse=true')
      .expect(200)
    expect(used.body.items.map(({ id }: { id: string }) => id)).toEqual(
      expect.arrayContaining([H, R])
    )
    expect(
      used.body.items.find(({ id }: { id: string }) => id === R).usedByCount
    ).toBe(1)
    const free = await request(server())
      .get('/lab/content/abilities?inUse=false')
      .expect(200)
    expect(
      free.body.items.every(
        ({ usedByCount }: { usedByCount: number }) => usedByCount === 0
      )
    ).toBe(true)
  })

  it('REQ-262 (cenário "Edição viva"): PUT em H com power novo → 200 e a carta que a usa traz o power novo', async () => {
    const current = (await ability(H)).ability
    const response = await request(server())
      .put(`/lab/content/abilities/${H}`)
      .send({ ...current, power: 11 })

    expect(response.status).toBe(200)
    expect(response.body.ability.power).toBe(11)
    const card = await request(server())
      .get(`/lab/content/cards/${SWORD}`)
      .expect(200)
    const resolved = card.body.card.abilities.find(
      ({ id }: { id: string }) => id === H
    )
    expect(resolved.power).toBe(11)
  })

  it('REQ-262 (cenário "Edição viva"): PUT em R com slots ["torso"] usado pela espada → 400 com details.usedBy, nada muda', async () => {
    const current = (await ability(R)).ability
    const response = await request(server())
      .put(`/lab/content/abilities/${R}`)
      .send({
        ...current,
        equipmentRestriction: {
          ...current.equipmentRestriction,
          slots: ['torso'],
        },
      })

    expect(response.status).toBe(400)
    expect(response.body.error).toEqual({
      code: 'CONTENT_INVALID',
      message: 'Conteúdo inválido.',
      details: {
        fields: [{ path: 'equipmentRestriction', message: expect.any(String) }],
        usedBy: [
          {
            kind: 'card',
            collectionId: 'fixture',
            cardId: SWORD,
            name: 'Lâmina do Crepúsculo',
          },
        ],
      },
    })
    expect((await ability(R)).ability).toEqual(current)
  })

  it('REQ-262 (cenário "Remover"): DELETE de H em uso → 409 CONTENT_IN_USE com usedBy; sem uso → 204', async () => {
    const blocked = await request(server()).delete(
      `/lab/content/abilities/${H}`
    )

    expect(blocked.status).toBe(409)
    expect(blocked.body.error.code).toBe('CONTENT_IN_USE')
    expect(blocked.body.error.message).toBe(
      'Esta habilidade é usada por cartas ou encantamentos e não pode ser apagada.'
    )
    expect(blocked.body.error.details.usedBy).toEqual([
      {
        kind: 'card',
        collectionId: 'fixture',
        cardId: SWORD,
        name: 'Lâmina do Crepúsculo',
      },
    ])
    await request(server()).get(`/lab/content/abilities/${H}`).expect(200)

    await request(server())
      .post('/lab/content/abilities')
      .send(makeLibraryAbility({ id: 'fixture.ember', name: 'Brasa' }))
      .expect(201)
    await request(server())
      .delete('/lab/content/abilities/fixture.ember')
      .expect(204)
    await request(server())
      .get('/lab/content/abilities/fixture.ember')
      .expect(404)
  })

  it('REQ-262 (cenário "Criar e publicar"): carta publicada com habilidade em rascunho → 400 em abilityIds.0; publicada a habilidade, 200 e a carta traz abilities[0] resolvida', async () => {
    await request(server())
      .post('/lab/content/abilities')
      .send(makeLibraryAbility({ id: 'fixture.spark', name: 'Faísca' }))
      .expect(201)
    const edit = (
      await request(server()).get(`/lab/content/cards/${SWORD}`).expect(200)
    ).body.card as Record<string, unknown> & { id: string }
    const { id, collectionId, abilities, imageUrl, thumbnailUrl, ...rest } =
      edit as Record<string, unknown> & { id: string; collectionId: string }
    void abilities
    void imageUrl
    void thumbnailUrl
    const body = {
      ...rest,
      slug: id.slice(collectionId.length + 1),
      abilityIds: ['fixture.spark'],
    }

    const draft = await request(server())
      .put(`/lab/content/cards/${SWORD}`)
      .send(body)
    expect(draft.status).toBe(400)
    expect(draft.body.error.details.fields).toEqual([
      { path: 'abilityIds.0', message: expect.any(String) },
    ])

    await request(server())
      .post('/lab/content/abilities/fixture.spark/publish')
      .expect(200)
    const published = await request(server())
      .put(`/lab/content/cards/${SWORD}`)
      .send(body)
    expect(published.status).toBe(200)
    expect(published.body.card.abilities[0].id).toBe('fixture.spark')
  })
})
