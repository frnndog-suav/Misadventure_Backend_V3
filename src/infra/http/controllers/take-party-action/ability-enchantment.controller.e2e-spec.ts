import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import request from 'supertest'
import { it, expect } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { postParty, resetCampaign } from '../../../../../test/parties-e2e'

const W = 'fixture.short-sword'
const E = 'fixture.ember-shard'
const visit = (...operations: unknown[]) => ({
  type: 'visitBlacksmith',
  operations,
})
it('REQ-264: Slot de habilidade no ferreiro, restrição e releitura do save', async () => {
  const ctx = await createContentApp(async (root) => {
    const file = join(root, 'abilities.json')
    const list = JSON.parse(await readFile(file, 'utf8'))
    const rest = list.find(
      (x: { ability: { id: string } }) => x.ability.id === 'pony-rest'
    )
    list.push({
      ...rest,
      ability: {
        ...rest.ability,
        id: 'sword-rest',
        equipmentRestriction: {
          ...rest.ability.equipmentRestriction,
          tags: ['Espada'],
        },
      },
    })
    await writeFile(file, JSON.stringify(list))
    const equipment = join(root, 'fixture/equipment.json')
    const cards = JSON.parse(await readFile(equipment, 'utf8'))
    const sword = cards.find((x: { id: string }) => x.id === W)
    sword.tags = []
    sword.enchantment.slots = [{ kind: 'ability', minRefinement: 0 }]
    await writeFile(equipment, JSON.stringify(cards))
    const zone = join(root, 'fixture/zone.json')
    const zones = JSON.parse(await readFile(zone, 'utf8'))
    const smith = zones.find(
      (x: { id: string }) => x.id === 'fixture.gray-harbor'
    ).blacksmith
    const { materials } = smith.enchantments[0]
    smith.enchantments = [
      {
        id: 'heal',
        name: 'Heal',
        kind: 'effect',
        effects: rest.ability.effects,
        materials,
      },
      ...['pony-rest', 'sword-rest'].map((abilityId) => ({
        id: abilityId,
        name: abilityId,
        kind: 'ability',
        abilityId,
        materials,
      })),
    ]
    await writeFile(zone, JSON.stringify(zones))
  })
  try {
    await resetCampaign(ctx.app)
    const api = request(ctx.app.getHttpServer())
    await api
      .patch('/lab/config')
      .send({ initialGold: 100, enchantEffectThreshold: 0 })
      .expect(200)
    const { id } = await postParty(ctx.app)
    const {
      body: { members },
    } = await api.post('/parties/' + id + '/session').expect(200)
    for (const cardId of [W, E])
      await api
        .post('/lab/parties/' + id + '/members/' + members[0].id + '/grants')
        .send({ type: 'card', cardId, quantity: 1 })
        .expect(200)
    const act = (body: object) =>
      api.post('/parties/' + id + '/actions').send(body)
    const equipped = await act({
      type: 'prepare',
      operation: 'equip',
      cardId: W,
    }).expect(200)
    expect(
      equipped.body.members[0].player.blacksmith.blacksmith.equipment[0]
        .enchantOptions
    ).toEqual([expect.objectContaining({ enchantmentId: 'pony-rest' })])
    const apply = (enchantmentId: string) =>
      act(
        visit({
          operation: 'enchant',
          target: { location: 'equipment', slot: 'weapon' },
          enchantmentId,
        })
      )
    for (const [key, reason] of [
      ['heal', 'enchantSlotUnavailable'],
      ['sword-rest', 'enchantmentNotOffered'],
    ]) {
      const denied = await apply(key).expect(409)
      expect(denied.body.error.details.reason).toBe(reason)
    }
    await apply('pony-rest').expect(200)
    const saved = await api.get('/parties/' + id).expect(200)
    expect(saved.body.members[0].player.usableAbilities).toContainEqual(
      expect.objectContaining({ abilityId: 'pony-rest' })
    )
  } finally {
    await ctx.close()
  }
})
