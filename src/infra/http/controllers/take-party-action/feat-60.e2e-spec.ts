import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { TCard } from '@/domain/catalog/enterprise/value-objects/card'
import type { TEffect } from '@/domain/catalog/enterprise/value-objects/effect'
import { DRIZZLE, type Database } from '@/infra/database/database.tokens'
import { parties } from '@/infra/database/drizzle/schema'
import { createContentApp } from '../../../../../test/content-app'
import {
  makeEffect,
  makeEquipmentCard,
  makeItemCard,
  toCardInput,
} from '../../../../../test/factories/make-card'
import { resetCampaign } from '../../../../../test/parties-e2e'
import {
  createCampaign,
  SCENARIOS,
} from '../../../../../test/prepare-feat-60.cjs'

const IDS = {
  combat: 'fixture.howling-wolves',
  event: 'fixture.wounded-traveler',
  dagger: 'fixture.adaga-serrilhada-de-latao',
  lute: 'fixture.alaude-de-cordas-prateadas',
  needle: 'fixture.agulha-da-arvore-mae',
  sword: 'fixture.short-sword',
  potion: 'fixture.healing-potion',
  enchantmentMaterial: 'fixture.ember-shard',
  city: 'fixture.gray-harbor',
  forest: 'fixture.whispering-grove',
  harmful: 'fixture.old-mine',
  // Lote 6: a cidade de teste também tem o Vasculhar.
  mine: 'fixture.gray-harbor',
  tool: 'fixture.fishing-rod',
  herb: 'fixture.herb',
  bomb: 'fixture.bomb',
  recipe: 'fixture.sword-blueprint',
  straw: 'fixture.iron-ore',
  feather: 'fixture.silver-fish',
  armor: 'fixture.guardian-armor',
  shield: 'fixture.oak-shield',
  // Lote 4: a mesma arma de teste, com uma habilidade por especialização.
  ...Object.fromEntries(
    ['bow', 'claws', 'dragon', 'shadow', 'channel', 'curse', 'spirit'].map(
      (key) => [key, 'fixture.lot-4-claws']
    )
  ),
}

const LOT_FOUR_ABILITIES = {
  shot: { form: 'projectile', element: null },
  claw: { element: 'fire' },
  breath: { element: 'draconic' },
  gloom: { element: 'dark' },
  prayer: { element: 'spiritual' },
  ritual: {
    form: 'channeled',
    channel: { chargesRequired: 3, releaseForm: 'targeted' },
  },
  hex: {
    power: null,
    effects: [
      {
        text: 'O alvo perde 3 de Defesa por 2 ciclos.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'enemyModifierFlat',
            changes: [{ modifier: 'defense', amount: -3 }],
          },
        ],
        duration: { kind: 'forCombatCycles', cycles: 2 },
        mark: 'debuff',
      },
    ],
  },
}

const DESCRIPTIONS = {
  knight: 'Em combate, você e seus aliados ganham +2 de Defesa.',
  barbarian:
    'Com metade da vida ou menos, ganhe +3 de Ataque. Com um quarto ou menos, o bônus passa a ser +5.',
  swordsman:
    'Com uma espada em uso, ganhe +10 de Precisão. No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.',
  gladiator: 'Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4.',
}

// Cada cenário cria várias campanhas: 5 s não bastam com a máquina ocupada.
vi.setConfig({ testTimeout: 20_000 })

describe('FEAT-60: efeitos das especializações, com o conteúdo de fábrica', () => {
  let ctx: Awaited<ReturnType<typeof createContentApp>>

  beforeAll(async () => {
    // As classes de fábrica, com as cartas básicas do deck delas na fixture.
    ctx = await createContentApp(async (root) => {
      const attributesPath = join(root, 'fixture', 'attribute.json')
      const attributes: { id: string }[] = JSON.parse(
        await readFile(attributesPath, 'utf8')
      )
      const basics: { id: string; attributeKind: string }[] = JSON.parse(
        await readFile('content/base/attribute.json', 'utf8')
      ).filter(
        (card: { attributeKind: string }) => card.attributeKind === 'basic'
      )
      for (const card of basics) {
        const id = card.id.replace('base.', 'fixture.')
        if (!attributes.some((entry) => entry.id === id))
          attributes.push({ ...card, id })
      }
      await writeFile(attributesPath, JSON.stringify(attributes))
      const classes: { specializations: { id: string }[] }[] = JSON.parse(
        (await readFile('content/base/class.json', 'utf8')).replaceAll(
          '"base.',
          '"fixture.'
        )
      )
      await writeFile(
        join(root, 'fixture', 'class.json'),
        JSON.stringify(classes)
      )
      // Combate sem desfecho e espada sem slot de elemento, para o extra.
      const edit = async (name: string, id: string, change: object) => {
        const file = join(root, 'fixture', name)
        const cards: { id: string }[] = JSON.parse(await readFile(file, 'utf8'))
        await writeFile(
          file,
          JSON.stringify(
            cards.map((card) =>
              card.id === id ? { ...card, ...change } : card
            )
          )
        )
      }
      // Mesmo equipamento e habilidades das campanhas reais, na cópia isolada.
      const abilitiesPath = join(root, 'abilities.json')
      const equipmentPath = join(root, 'fixture', 'equipment.json')
      const library = JSON.parse(await readFile(abilitiesPath, 'utf8'))
      const equipment = JSON.parse(await readFile(equipmentPath, 'utf8'))
      const weapons = JSON.parse(
        await readFile('content/123-123-123/equipment.json', 'utf8')
      ) as { id: string; abilityIds: string[] }[]
      const added = weapons.filter((w) =>
        [IDS.dagger, IDS.lute, IDS.needle].includes(
          w.id.replace('123-123-123.', 'fixture.')
        )
      )
      const ids = added.flatMap((w) => w.abilityIds)
      const source = JSON.parse(
        await readFile('content/abilities.json', 'utf8')
      ) as { ability: { id: string } }[]
      await writeFile(
        abilitiesPath,
        JSON.stringify([
          ...library,
          ...source.filter((x) => ids.includes(x.ability.id)),
        ])
      )
      await writeFile(
        equipmentPath,
        JSON.stringify([
          ...equipment,
          ...added.map((w) => ({
            ...w,
            id: w.id.replace('123-123-123.', 'fixture.'),
            refinement: null,
            artAssetId: null,
            enchantment: null,
          })),
        ])
      )
      const strike = source.find(
        ({ ability }) => ability.id === 'golpe-rapido'
      )!
      const dagger = weapons.find(
        (w) => w.id === IDS.dagger.replace('fixture.', '123-123-123.')
      )!
      await writeFile(
        abilitiesPath,
        JSON.stringify([
          ...JSON.parse(await readFile(abilitiesPath, 'utf8')),
          ...Object.entries(LOT_FOUR_ABILITIES).map(([id, change]) => ({
            ...strike,
            ability: {
              ...strike.ability,
              name: id,
              id: 'lot-4-' + id,
              cost: [{ kind: 'spendVigor', amount: 20 }],
              power: 10,
              amplify: null,
              cooldown: 0,
              ...change,
            },
          })),
        ])
      )
      await writeFile(
        equipmentPath,
        JSON.stringify([
          ...JSON.parse(await readFile(equipmentPath, 'utf8')),
          {
            ...dagger,
            id: 'fixture.lot-4-claws',
            tags: ['Garra'],
            modifiers: [],
            effects: [],
            abilityIds: Object.keys(LOT_FOUR_ABILITIES).map(
              (id) => 'lot-4-' + id
            ),
            refinement: null,
            artAssetId: null,
            enchantment: null,
          },
        ])
      )
      const quiet = { text: '', steps: [] }
      await edit('combatEvent.json', IDS.combat, {
        goodOutcome: quiet,
        badOutcome: quiet,
      })
      // Lote 5: nenhuma zona de fábrica fere quem entra.
      await edit('zone.json', IDS.harmful, {
        effects: [
          {
            text: 'Ao entrar, perca 3 de vida.',
            trigger: { kind: 'onEnterThisZone' },
            cost: [],
            activation: [{ kind: 'loseLife', amount: 3 }],
            duration: { kind: 'immediate' },
            polarity: 'negative',
          },
          {
            text: 'Ao entrar, ganhe 1 de ouro.',
            trigger: { kind: 'onEnterThisZone' },
            cost: [],
            activation: [{ kind: 'gainGold', amount: 1 }],
            duration: { kind: 'immediate' },
            polarity: 'positive',
          },
        ],
      })
      // Lote 6: erva e bomba, e uma receita de 3 e 2 materiais.
      await edit('item.json', IDS.recipe, {
        recipe: {
          equipmentId: IDS.sword,
          materials: [
            { cardId: IDS.straw, quantity: 3 },
            { cardId: IDS.feather, quantity: 2 },
          ],
          gold: 15,
          consumed: false,
        },
      })
      const itemPath = join(root, 'fixture', 'item.json')
      const items = JSON.parse(await readFile(itemPath, 'utf8'))
      const potion = items.find(({ id }: { id: string }) => id === IDS.potion)
      const variant = (id: string, tags: string[], activation: object) => ({
        ...potion,
        id,
        tags,
        stockPrice: null,
        effects: [{ ...potion.effects[0], activation: [activation] }],
      })
      await writeFile(
        itemPath,
        JSON.stringify([
          ...items,
          variant(IDS.herb, ['Erva'], { kind: 'heal', amount: 3 }),
          variant(IDS.bomb, ['Bomba'], { kind: 'effectDamage', amount: 10 }),
        ])
      )
      await edit('equipment.json', IDS.sword, {
        enchantment: { slots: [{ kind: 'effect', minRefinement: 3 }] },
      })
    })
  })
  beforeEach(() => resetCampaign(ctx.app))
  afterAll(() => ctx?.close())

  const server = () => ctx.app.getHttpServer()
  const db = () => ctx.app.get<Database>(DRIZZLE)

  async function api(path: string, body?: object) {
    const response = body
      ? await request(server())
          .post(path)
          .set('Idempotency-Key', randomUUID())
          .send(body)
      : await request(server()).get(path)
    if (response.status >= 400)
      throw new Error(`${path} ${JSON.stringify(response.body)}`)
    return response.body
  }

  async function change(id: string, edit: (state: unknown) => unknown) {
    const [row] = await db().select().from(parties).where(eq(parties.id, id))
    await db()
      .update(parties)
      .set({ state: edit(row.state) as typeof row.state })
      .where(eq(parties.id, id))
  }

  /** O preparador já confere os modificadores esperados de cada campanha. */
  const campaign = (key: string) =>
    createCampaign(
      { api, change, ids: IDS },
      SCENARIOS.find((scenario) => scenario.key === key)!
    )

  type TView = Awaited<ReturnType<typeof campaign>>
  const player = (party: TView, index = 0) => party.members[index].player
  const inTurn = async (id: string, type: string) => {
    const { combat } = await api('/parties/' + id)
    return api(`/parties/${id}/actions`, {
      type,
      combatId: combat.id,
      turnId: combat.turn.id,
      ...(type === 'combatAttack' && { targetId: combat.attackTargetIds[0] }),
    })
  }
  it('REQ-402: veneno informa a perda real após o golpe, inclusive ao derrotar o alvo', async () => {
    let damage = 0
    for (const mode of ['solo', 'lethal', 'group']) {
      const health = mode === 'lethal' ? damage + 2 : 500
      const scenario = SCENARIOS.find((s) => s.key === 'toxicologist')!
      const setup = {
        ...scenario,
        enemyHealth: health,
        ...(mode === 'group' && { helper: {} }),
      }
      const { id, combat } = await createCampaign(
        { api, change, ids: IDS },
        setup
      )
      const targetId = combat.attackTargetIds[0]
      if (mode === 'group')
        await change(id, (raw) => {
          const state = raw as TView
          expect(state.combat.group.participants).toHaveLength(2)
          const [actor, ally] = state.combat.order
          state.combat.order = [actor, targetId, ally]
          return state
        })
      const { combatUpdates } = await inTurn(id, 'combatAttack')
      const hit = combatUpdates.find(
        (u: { type: string }) => u.type === 'combatDamageResolved'
      )
      if (mode === 'solo') damage = health - hit.targetHealth
      if (mode === 'lethal') expect(hit.targetHealth).toBe(2)
      const changes = combatUpdates.filter(
        (u: { type: string; targetId: string }) =>
          u.type === 'combatHealthChanged' && u.targetId === targetId
      )
      expect(changes).toEqual([
        expect.objectContaining({
          combatId: combat.id,
          amount: -Math.min(3, hit.targetHealth),
          targetHealth: Math.max(0, hit.targetHealth - 3),
        }),
      ])
      expect(combatUpdates[combatUpdates.indexOf(changes[0]) - 1].type).toBe(
        'combatTurnStarted'
      )
    }
  })
  const knightParcels = (party: TView, index = 0) =>
    player(party, index).modifierBreakdown.defense.filter(
      ({ label }: { label: string }) => label === 'Cavaleiro'
    )

  it('REQ-346 — cenário 1: o catálogo traz efeitos e textos do Guerreiro e dos lotes 2 a 8', async () => {
    const classes = await api('/catalog/classes')
    const options = (playerClass: string) =>
      classes.find(
        (entry: { playerClass: string }) => entry.playerClass === playerClass
      ).specializations

    const warrior = options('warrior')
    expect(
      Object.fromEntries(
        warrior.map((entry: { id: string; description: string }) => [
          entry.id,
          entry.description,
        ])
      )
    ).toEqual(DESCRIPTIONS)
    for (const { effects } of warrior) expect(effects).not.toEqual([])
    for (const [cls, id] of [
      ['mage', 'necromancer'],
      ['mage', 'elementalist'],
      ['monk', 'shadow-master'],
      ['cleric', 'exorcist'],
      ['sorcerer', 'celestial'],
      ['bard', 'minstrel'],
      ['ranger', 'hunter'],
      ['rogue', 'assassin'],
      ['monk', 'ascetic'],
      ['monk', 'martial-master'],
      ['warlock', 'demonologist'],
      ['mage', 'illusionist'],
      ['ranger', 'archer'],
      ['monk', 'elemental-fist'],
      ['sorcerer', 'draconic'],
      ['sorcerer', 'fiendish'],
      ['mage', 'summoner'],
      ['warlock', 'occultist'],
      ['sorcerer', 'elemental'],
      ['ranger', 'tracker'],
      ['druid', 'shapeshifter'],
      ['druid', 'shaman'],
      ['druid', 'guardian'],
      ['bard', 'troubadour'],
      ['ranger', 'explorer'],
      ['cleric', 'priest'],
      ['alchemist', 'pharmacist'],
      ['alchemist', 'bomber'],
      ['druid', 'naturalist'],
      ['artificer', 'builder'],
      ['artificer', 'inventor'],
      ['artificer', 'gadgeteer'],
      ['rogue', 'thief'],
      ['bard', 'artist'],
      ['bard', 'diplomat'],
      ['warlock', 'pact-bearer'],
      ['alchemist', 'transmuter'],
      ['rogue', 'spy'],
      ['rogue', 'trickster'],
      ['cleric', 'oracle'],
      ['cleric', 'inquisitor'],
      ['alchemist', 'toxicologist'],
      ['warlock', 'abyssalist'],
    ]) {
      const option = options(cls).find((s: { id: string }) => s.id === id)
      expect(option.description).toEqual(expect.any(String))
      expect(option.effects.length).toBeGreaterThan(0)
    }
  })

  it('REQ-348 — cenário 2: Cavaleiro fora de combate, em combate e em grupo', async () => {
    expect(knightParcels(await campaign('knight'))).toEqual([])
    const parcel = [{ label: 'Cavaleiro', operation: 'add', amount: 2 }]
    expect(knightParcels(await campaign('knight-combat'))).toEqual(parcel)
    for (const key of ['knight-group', 'two-knights']) {
      const group = await campaign(key)
      expect(knightParcels(group)).toEqual(parcel)
      expect(knightParcels(group, 1)).toEqual(parcel)
      expect(player(group, 1).effectiveModifiers.defense).toBe(9)
    }
  })

  it('REQ-349 — cenário 3: Bárbaro com 14, 13 e 6 de vida, e a cura até 14', async () => {
    await campaign('barbarian-14')
    await campaign('barbarian-13')
    await campaign('barbarian-6')
    const { id } = await campaign('barbarian-heal')
    const healed = await api(`/parties/${id}/actions`, {
      type: 'prepare',
      operation: 'activate',
      cardId: IDS.potion,
      effectIndex: 0,
    })
    expect(player(healed)).toMatchObject({
      health: 14,
      effectiveModifiers: { attack: 7 },
    })
  })

  it('REQ-350 — cenário 4: Espadachim compra no 1º e no 2º turno, e nunca no 3º', async () => {
    const draws = async (key: string) => {
      const { id } = await campaign(key)
      const counts: number[] = []
      for (let turn = 0; turn < 3; turn++) {
        const before = player(await api('/parties/' + id)).handCopies.length
        const attacked = await inTurn(id, 'combatAttack')
        counts.push(player(attacked).handCopies.length - before)
        // O último ataque do turno pode já ter passado a vez.
        const { combat } = await api('/parties/' + id)
        if (combat.cycle === turn + 1) await inTurn(id, 'endCombatTurn')
      }
      return counts
    }
    expect(await draws('swordsman')).toEqual([1, 1, 0])
    expect(await draws('swordsman-unarmed')).toEqual([0, 0, 0])
  })

  it('REQ-351 — cenário 5: Gladiador cresce até +4 e recomeça no combate seguinte', async () => {
    const { id } = await campaign('gladiator')
    const attacks: number[] = [7]
    const statusIds = new Set<string>()
    for (let cycle = 1; cycle < 6; cycle++) {
      const { statuses, effectiveModifiers } = player(
        await inTurn(id, 'endCombatTurn')
      )
      attacks.push(effectiveModifiers.attack)
      expect(statuses).toEqual([
        expect.objectContaining({
          sourceCardId: null,
          sourceSpecialization: {
            classId: 'warrior',
            specializationId: 'gladiator',
          },
        }),
      ])
      statusIds.add(statuses[0].statusId)
    }
    expect(attacks).toEqual([7, 9, 10, 11, 13, 13])
    expect(statusIds.size).toBe(1)

    const next = await campaign('gladiator-next')
    await change(next.id, (state) => {
      const saved = state as TView
      saved.members[0].player.modifiers.accuracy = 1000
      for (const enemy of saved.combat.enemies.slice(1)) enemy.health = 0
      return saved
    })
    expect((await inTurn(next.id, 'combatAttack')).combat).toBeNull()
    const started = await api(`/parties/${next.id}/actions`, {
      type: 'startEvent',
    })
    const second = await api(`/parties/${next.id}/actions`, {
      type: 'revealEvent',
      encounterId: started.randomEventEncounter.id,
    })
    expect(second.combat).not.toBeNull()
    expect(player(second)).toMatchObject({
      statuses: [],
      effectiveModifiers: { attack: 7 },
    })
  })

  it('REQ-344 — cenário 6: sem a trava, nenhuma das quatro vale', async () => {
    for (const key of [
      'locked-knight',
      'locked-barbarian',
      'locked-swordsman',
      'locked-gladiator',
    ])
      expect(player(await campaign(key)).statuses).toEqual([])
  })

  it('REQ-345 — cenário 7: o Ferreiro Arcano põe o encantamento extra, só com a trava', async () => {
    const enchant = {
      type: 'visitBlacksmith',
      operations: [
        {
          operation: 'enchant',
          target: { location: 'equipment', slot: 'weapon' },
          enchantmentId: 'ember-edge',
          extra: true,
        },
      ],
    }
    const active = await campaign('arcane-smith')
    const extras = (party: TView) =>
      player(party).blacksmith.blacksmith.equipment[0].enchantOptions.filter(
        ({ extra }: { extra: boolean }) => extra
      )
    expect(extras(active)).toHaveLength(1)
    await request(server())
      .post(`/parties/${active.id}/actions`)
      .send(enchant)
      .expect(200)

    const locked = await campaign('locked-arcane-smith')
    expect(extras(locked)).toEqual([])
    await request(server())
      .post(`/parties/${locked.id}/actions`)
      .send(enchant)
      .expect(409)
  })

  const hit = async (key: string, targets: number[]) => {
    let party = await campaign(key)
    const damage: number[] = []
    for (const index of targets) {
      const { combat } = party
      party = await api('/parties/' + party.id + '/actions', {
        type: 'combatAttack',
        combatId: combat.id,
        turnId: combat.turn.id,
        targetId: combat.enemies[index].id,
      })
      damage.push(...dealt(party))
    }
    return { damage, player: player(party) }
  }
  const dealt = (p: TView) =>
    p.combatUpdates
      .filter(
        (u: { type: string; actorId: string }) =>
          u.type === 'combatDamageResolved' && u.actorId === p.members[0].id
      )
      .map((u: { damage: number }) => u.damage)
  const cast = async (key: string, area = true) => {
    const { id, combat } = await campaign(key)
    return api('/parties/' + id + '/actions', {
      type: 'useAbility',
      combatId: combat.id,
      turnId: combat.turn.id,
      equipmentSlot: 'weapon',
      abilityId: area ? 'acorde-ressonante' : 'golpe-rapido',
      ...(!area && { targetId: combat.enemies[0].id }),
    })
  }
  it('REQ-355 e REQ-356 — lote 2, cenários 2 e 4: bônus por alvo', async () => {
    expect((await hit('necromancer', [0, 1])).damage).toEqual([9, 5])
    expect((await hit('exorcist', [0, 1, 2, 3])).damage).toEqual([
      10, 10, 10, 5,
    ])
  })
  it('REQ-355 — lote 2, cenário 3: Vigor por golpe', async () => {
    expect((await hit('necromancer-20', [0])).player.vigor).toBe(25)
    expect((await hit('necromancer-28', [0])).player.vigor).toBe(30)
    const result = await cast('necromancer-area')
    expect(result.combat).toBeNull()
    expect(player(result).vigor).toBe(25)
  })
  it('REQ-357 — lote 2, cenário 5: vantagem, neutro e desvantagem', async () => {
    expect(dealt(await cast('elementalist'))).toEqual([30, 20, 15])
  })
  it('REQ-358 — lote 2, cenário 6: fuga em combate e evento', async () => {
    expect((await campaign('shadow-master')).combat.escape.threshold).toBe(7)
    expect(
      (await campaign('shadow-event')).randomEventEncounter.escape.threshold
    ).toBe(7)
  })
  it('REQ-359 — lote 2, cenário 7: cura uma vez com dano Celestial', async () => {
    expect(player(await cast('celestial', false)).health).toBe(23)
    expect(player(await cast('celestial-area')).health).toBe(23)
    const missed = await cast('celestial-miss', false)
    expect(dealt(missed)).toEqual([0])
    expect(player(missed).health).toBe(20)
    expect(player(await cast('celestial-fire', false)).health).toBe(20)
  })
  it('REQ-354 a REQ-359 — lote 2, cenário 8: sem trava', async () => {
    const necro = await hit('locked-necromancer', [0])
    expect(necro.damage).toEqual([5])
    expect(necro.player.vigor).toBe(20)
    expect((await hit('locked-exorcist', [0])).damage).toEqual([5])
    expect(dealt(await cast('locked-elementalist'))).toEqual([25, 20, 15])
    expect(
      (await campaign('locked-shadow-master')).combat.escape.threshold
    ).toBe(10)
    expect(player(await cast('locked-celestial', false)).health).toBe(20)
  })

  it('REQ-362 — lote 3, cenário 2: Menestrel sozinho, em grupo e em dupla', async () => {
    const parcels = (party: TView, index: number) =>
      ['attack', 'celerity'].map((modifier) =>
        player(party, index)
          .modifierBreakdown[modifier].filter(
            ({ label }: { label: string }) => label === 'Menestrel'
          )
          .map(({ amount }: { amount: number }) => amount)
      )
    expect(parcels(await campaign('minstrel'), 0)).toEqual([[], []])
    expect(parcels(await campaign('minstrel-combat'), 0)).toEqual([[1], [3]])
    for (const key of ['minstrel-group', 'two-minstrels']) {
      const group = await campaign(key)
      expect(parcels(group, 0)).toEqual([[1], [3]])
      expect(parcels(group, 1)).toEqual([[1], [3]])
    }
  })
  it('REQ-363 e REQ-364 — lote 3, cenários 3 e 4: Caçador e Assassino', async () => {
    expect((await hit('hunter', [0, 1, 2, 3])).damage).toEqual([10, 9, 13, 6])
    expect((await hit('assassin', [0, 0])).damage).toEqual([16, 6])
    expect((await hit('assassin-late', [0])).damage).toEqual([6])
  })
  it('REQ-365 — lote 3, cenário 5: Asceta pela mão e pelo inventário', async () => {
    const label = (party: TView, modifier: string) =>
      player(party).modifierBreakdown[modifier].filter(
        ({ label }: { label: string }) => label === 'Asceta'
      )
    const free = await campaign('ascetic')
    expect(label(free, 'defense')).toHaveLength(1)
    expect(label(free, 'evasion')).toHaveLength(1)
    const loaded = await campaign('ascetic-loaded')
    expect(label(loaded, 'defense')).toEqual([])
    expect(label(loaded, 'evasion')).toEqual([])
  })
  it('REQ-366 — lote 3, cenário 6: Mestre Marcial ataca duas vezes', async () => {
    const { id, combat } = await campaign('martial-master')
    expect(combat.turn.attacksRemaining).toBe(2)
    const first = await inTurn(id, 'combatAttack')
    expect(first.combat.turn).toMatchObject({
      id: combat.turn.id,
      attacksRemaining: 1,
    })
    expect(first.combat.boostableCards.length).toBeGreaterThan(0)
    const ended = await inTurn(id, 'endCombatTurn')
    expect(ended.combat.turn.attacksRemaining).toBe(2)
    expect(ended.combat.turn.id).not.toBe(combat.turn.id)

    const armed = await campaign('martial-master-armed')
    expect(armed.combat.turn.attacksRemaining).toBe(1)
  })
  const graft = async (key: string) => {
    const party = await campaign(key)
    const { combat, id } = party
    const used = await api('/parties/' + id + '/actions', {
      type: 'useAbility',
      combatId: combat.id,
      turnId: combat.turn.id,
      equipmentSlot: 'weapon',
      abilityId: 'enxerto-vital',
      targetId: combat.abilities[0].targetIds[0],
    })
    return {
      attacks: [party, used].map(
        (view) => player(view).effectiveModifiers.attack
      ),
      statuses: player(used).statuses.filter(
        ({ sourceSpecialization }: { sourceSpecialization?: object }) =>
          sourceSpecialization
      ).length,
      notices: used.combatUpdates.filter(
        ({ type, cardId }: { type: string; cardId: string | null }) =>
          type === 'combatEffectActivated' && cardId === null
      ).length,
    }
  }
  it('REQ-367 — lote 3, cenário 7: Demonologista cresce três vezes', async () => {
    expect(await graft('demonologist')).toEqual({
      attacks: [36, 39],
      statuses: 1,
      notices: 1,
    })
    expect(await graft('demonologist-twice')).toEqual({
      attacks: [42, 44],
      statuses: 1,
      notices: 1,
    })
    expect(await graft('demonologist-full')).toEqual({
      attacks: [44, 44],
      statuses: 1,
      notices: 0,
    })
  })
  it('REQ-368 — lote 3, cenário 8: Ilusionista em combate, em dupla e em evento', async () => {
    const accuracies = ({ combat }: TView) =>
      combat.enemies.map(
        ({
          effectiveModifiers,
        }: {
          effectiveModifiers: { accuracy: number } | null
        }) => effectiveModifiers?.accuracy
      )
    const states = async (key: string) => {
      const party = await campaign(key)
      const [row] = await db()
        .select()
        .from(parties)
        .where(eq(parties.id, party.id))
      return accuracies(row.state as unknown as TView)
    }
    expect(await states('illusionist')).toEqual([8, 0])
    expect(await states('two-illusionists')).toEqual([8, 0])
    expect(await states('locked-illusionist')).toEqual([12, 3])
    expect(
      (await campaign('illusionist-event')).randomEventEncounter.escape
        .threshold
    ).toBe(7)
  })
  it('REQ-362 a REQ-368 — lote 3, cenário 9: sem trava', async () => {
    await campaign('locked-minstrel')
    await campaign('locked-ascetic')
    expect((await hit('locked-hunter', [0, 2])).damage).toEqual([6, 6])
    expect((await hit('locked-assassin', [0])).damage).toEqual([6])
    expect(
      (await campaign('locked-martial-master')).combat.turn.attacksRemaining
    ).toBe(1)
    expect(await graft('locked-demonologist')).toEqual({
      attacks: [36, 36],
      statuses: 0,
      notices: 0,
    })
  })
  it('REQ-369 — lote 3, cenário 10: o Editor recusa os cinco formatos em item', async () => {
    const passive = {
      cost: [],
      duration: { kind: 'whileSourceActive' },
      mark: 'buff',
    } as const
    const accuracy: TEffect['activation'][number] = {
      kind: 'enemyAuraFlat',
      changes: [{ modifier: 'accuracy', amount: -4 }],
    }
    for (const [effect, path] of [
      [
        {
          trigger: { kind: 'whileTargetHealthPercent', percent: 50, op: 'lte' },
        },
        'effects.0.trigger',
      ],
      [{ trigger: { kind: 'whileFirstStrike' } }, 'effects.0.trigger'],
      [
        { trigger: { kind: 'whileSlotEmpty', slots: ['weapon'] } },
        'effects.0.trigger',
      ],
      [{ trigger: { kind: 'onLifeCostPaid' } }, 'effects.0.trigger'],
      [{ ...passive, activation: [accuracy] }, 'effects.0.activation.0'],
    ] as [Partial<TEffect>, string][]) {
      const response = await request(server())
        .post('/lab/content/collections/fixture/cards')
        .send(
          toCardInput(
            makeItemCard({
              id: 'fixture.invalid-lot-3',
              effects: [makeEffect(effect)],
            })
          )
        )
        .expect(400)
      expect(response.body.error.code).toBe('CONTENT_INVALID')
      expect(response.body.error.details.fields).toContainEqual({
        path,
        message: 'Variação de efeito desconhecida.',
      })
    }
  })

  const useLotFour = async (key: string, ability: string) => {
    const party = await campaign(key)
    const { combat } = party
    const abilityId = 'lot-4-' + ability
    const used = await api('/parties/' + party.id + '/actions', {
      type: 'useAbility',
      combatId: combat.id,
      turnId: combat.turn.id,
      equipmentSlot: 'weapon',
      abilityId,
      targetId: combat.enemies[0].id,
    })
    return {
      used,
      damage: dealt(used),
      vigor: player(party).vigor - player(used).vigor,
      charges: combat.abilityStates.find(
        (state: { abilityId: string }) => state.abilityId === abilityId
      )?.chargesRequired,
    }
  }
  // (4 + 10) × 1,3 = 18; com +4, 23; com +5, 24; com +6, 26.
  it.each([
    ['archer', 'shot', 23, 17],
    ['archer', 'claw', 18, 20],
    ['elemental-fist', 'claw', 24, 16],
    ['elemental-fist', 'shot', 18, 20],
    ['draconic', 'breath', 24, 16],
    ['fiendish', 'gloom', 26, 20],
    ['fiendish-healthy', 'gloom', 18, 20],
    ['locked-archer', 'shot', 18, 20],
    ['locked-elemental-fist', 'claw', 18, 20],
    ['locked-draconic', 'breath', 18, 20],
    ['locked-fiendish', 'gloom', 18, 20],
  ])(
    'REQ-373 — lote 4, cenários 2 a 5 e 10: %s com %s causa %i por %i de Vigor',
    async (key, ability, damage, vigor) => {
      expect(await useLotFour(key, ability)).toMatchObject({
        damage: [damage],
        vigor,
      })
    }
  )
  it('REQ-375 — lote 4, cenário 6: Invocador pede uma carga a menos', async () => {
    expect((await useLotFour('summoner', 'ritual')).charges).toBe(2)
    expect((await useLotFour('locked-summoner', 'ritual')).charges).toBe(3)
  })
  it('REQ-376 — lote 4, cenário 7: Ocultista piora o debuff', async () => {
    const debuff = async (key: string) => {
      const { id } = (await useLotFour(key, 'hex')).used
      const [row] = await db().select().from(parties).where(eq(parties.id, id))
      const [status] = (row.state as unknown as TView).combat.enemies[0]
        .statuses
      return [status.activation[0].changes[0].amount, status.duration]
    }
    expect(await debuff('occultist')).toEqual([
      -5,
      { kind: 'forCombatCycles', cycles: 3 },
    ])
    expect(await debuff('locked-occultist')).toEqual([
      -3,
      { kind: 'forCombatCycles', cycles: 2 },
    ])
  })
  it('REQ-377 e REQ-378 — lote 4, cenários 8 e 9: janela do Elemental', async () => {
    const { id, combat } = await campaign('elemental')
    const act = (body: object) => api(`/parties/${id}/actions`, body)
    const activate = {
      type: 'activateCombatEffect',
      combatId: combat.id,
      turnId: combat.turn.id,
      effectId: combat.effects[0].effectId,
    }
    const opened = await act(activate)
    expect(opened.effectChoice).toMatchObject({ min: 1, max: 1 })
    expect(opened.effectChoice.options).toHaveLength(17)
    expect(player(opened).availableActions).toEqual(['resolveEffectChoice'])

    const blocked = await request(server())
      .post(`/parties/${id}/actions`)
      .send({
        type: 'combatAttack',
        combatId: combat.id,
        turnId: combat.turn.id,
        targetId: combat.enemies[0].id,
      })
      .expect(409)
    expect(blocked.body.error.details.reason).toBe('choicePending')
    const reopened = await api('/parties/' + id)
    expect(reopened.effectChoice).toEqual(opened.effectChoice)

    const { choiceId } = opened.effectChoice
    const chosen = await act({
      type: 'resolveEffectChoice',
      choiceId,
      decision: 'choose',
      optionIds: ['fire'],
    })
    expect(chosen.effectChoice).toBeNull()
    expect(player(chosen).statuses[0].activation).toEqual([
      { kind: 'changeNextAbilityElement', element: 'fire' },
    ])
    expect(chosen.combat.effects).toEqual([])
    expect((await campaign('locked-elemental')).combat.effects).toEqual([])
  })
  it('REQ-379 — lote 4, cenário 11: o Editor recusa os formatos em item', async () => {
    const using = {
      kind: 'whileUsingAbility',
      forms: [],
      elements: ['fire'],
      sourceTags: [],
      maxHealthPercent: null,
    } as const
    for (const effect of [
      { trigger: using },
      ...(
        [
          { kind: 'abilityVigorCostModifier', percent: -10 },
          { kind: 'channelChargeModifier', amount: -1 },
          { kind: 'enemyDebuffBoost', amount: 1, cycles: 0 },
          { kind: 'chooseNextAbilityElement' },
        ] as const
      ).map((entry) => ({ activation: [entry] })),
    ] as Partial<TEffect>[]) {
      const response = await request(server())
        .post('/lab/content/collections/fixture/cards')
        .send(
          toCardInput(
            makeItemCard({
              id: 'fixture.invalid-lot-4',
              effects: [makeEffect(effect)],
            })
          )
        )
        .expect(400)
      expect(response.body.error.code).toBe('CONTENT_INVALID')
    }
  })

  // Lote 5.
  const act = (id: string, body: object) => api(`/parties/${id}/actions`, body)
  const move = (id: string, zoneId = IDS.forest) =>
    act(id, { type: 'move', zoneId })
  /** Parcelas da especialização, por modificador. */
  const parcels = (party: TView, label: string, index = 0) =>
    Object.entries(
      player(party, index).modifierBreakdown as Record<
        string,
        { label: string; amount: number }[]
      >
    ).flatMap(([modifier, entries]) =>
      entries
        .filter((entry) => entry.label === label)
        .map(({ amount }) => [modifier, amount])
    )

  it('REQ-382 — lote 5, cenário 2: Rastreador ganha o status ao mover', async () => {
    const { id } = await campaign('tracker')
    const moved = await move(id)
    expect(player(moved).statuses).toMatchObject([
      { mark: 'buff', duration: { kind: 'untilCombatOrTurnEnd' } },
    ])
    expect(parcels(moved, 'Rastreador')).toEqual([
      ['accuracy', 10],
      ['celerity', 4],
    ])
    expect(player(await move(id, IDS.city)).statuses).toHaveLength(1)
    expect(player(await api('/parties/' + id)).statuses).toHaveLength(1)
    expect(player(await act(id, { type: 'endTurn' })).statuses).toEqual([])
  })
  it('REQ-380 — lote 5, cenário 3: Metamorfo muda com a zona', async () => {
    const party = await campaign('shapeshifter')
    expect(parcels(party, 'Metamorfo')).toEqual([['accuracy', 20]])
    const moved = await move(party.id)
    expect(parcels(moved, 'Metamorfo')).toEqual([['evasion', 10]])
    expect(player(moved).statuses).toEqual([])
    expect(parcels(await campaign('shapeshifter-combat'), 'Metamorfo')).toEqual(
      [['accuracy', 20]]
    )
  })
  it('REQ-384 — lote 5, cenário 4: Xamã recupera Vigor e paga menos', async () => {
    const { id } = await campaign('shaman')
    expect(player(await move(id)).vigor).toBe(15)
    expect(player(await move(id, IDS.city)).vigor).toBe(15)
    expect((await useLotFour('shaman-ability', 'prayer')).vigor).toBe(16)
  })
  it('REQ-380 — lote 5, cenário 5: Guardião protege o grupo fora da cidade', async () => {
    const auras = async (key: string) => {
      const party = await campaign(key)
      return [0, 1].map((index) => parcels(party, 'Guardião', index))
    }
    const aura = [['defense', 3]]
    expect(await auras('guardian')).toEqual([aura, aura])
    expect(await auras('guardian-idle')).toEqual([[], []])
    expect(await auras('guardian-city')).toEqual([[], []])
  })
  const recovered = async (key: string) => {
    const { id } = await campaign(key)
    const party = await act(id, { type: 'recover', option: 'none' })
    return [0, 1].map((index) => player(party, index).vigor)
  }
  it('REQ-384 — lote 5, cenário 6: Trovador divide o descanso', async () => {
    const [plain, ally] = await recovered('locked-troubadour')
    expect(ally).toBe(10)
    expect(await recovered('troubadour')).toEqual([plain + 4, 14])
    expect(await recovered('troubadour-away')).toEqual([plain + 4, 10])
  })
  it('REQ-385 — lote 5, cenário 7: Explorador ignora só o que prejudica', async () => {
    for (const [key, health] of [
      ['explorer', 26],
      ['locked-explorer', 23],
    ] as const) {
      const party = await campaign(key)
      const moved = await move(party.id, IDS.harmful)
      expect(player(moved).health).toBe(health)
      expect(player(moved).gold).toBe(player(party).gold + 1)
    }
  })
  it('REQ-381 — lote 5, cenário 8: sem trava', async () => {
    const tracked = await campaign('locked-tracker')
    expect(player(await move(tracked.id)).statuses).toEqual([])
    expect(parcels(await campaign('locked-shapeshifter'), 'Metamorfo')).toEqual(
      []
    )
    const rested = await campaign('locked-shaman')
    expect(player(await move(rested.id)).vigor).toBe(10)
    expect((await useLotFour('locked-shaman-ability', 'prayer')).vigor).toBe(20)
    expect(parcels(await campaign('locked-guardian'), 'Guardião')).toEqual([])
  })
  it('REQ-386 — lote 5, cenário 9: o Editor recusa os formatos em item', async () => {
    for (const [effect, path] of [
      [{ duration: { kind: 'untilCombatOrTurnEnd' } }, 'effects.0.duration'],
      [
        { activation: [{ kind: 'restoreVigorInZone', amount: 4 }] },
        'effects.0.activation.0',
      ],
      [
        { activation: [{ kind: 'ignoreZoneEntryHarm' }] },
        'effects.0.activation.0',
      ],
    ] as [Partial<TEffect>, string][]) {
      const response = await request(server())
        .post('/lab/content/collections/fixture/cards')
        .send(
          toCardInput(
            makeItemCard({
              id: 'fixture.invalid-lot-5',
              effects: [makeEffect(effect)],
            })
          )
        )
        .expect(400)
      expect(response.body.error.code).toBe('CONTENT_INVALID')
      expect(response.body.error.details.fields).toContainEqual({
        path,
        message: 'Variação de efeito desconhecida.',
      })
    }
  })

  // Lote 6.
  const using = (id: string, cardId: string, extra: object = {}) =>
    act(id, {
      type: 'prepare',
      operation: 'activate',
      cardId,
      effectIndex: 0,
      ...extra,
    })
  const inCombat = async (id: string, targetId?: string) => {
    const { combat } = await api('/parties/' + id)
    return act(id, {
      type: 'activateCombatEffect',
      combatId: combat.id,
      turnId: combat.turn.id,
      effectId: combat.effects[0].effectId,
      ...(targetId && { targetId }),
    })
  }
  const scavenge = (id: string) =>
    act(id, { type: 'scavenge', cardId: IDS.feather })

  it('REQ-387 — lote 6, cenário 2: Sacerdote cura mais, menos ao Recuperar', async () => {
    const health = async (key: string) => {
      const [item, rest] = [await campaign(key), await campaign(key)]
      return [
        player(await using(item.id, IDS.potion)).health,
        player(await act(rest.id, { type: 'recover', option: 'none' })).health,
      ]
    }
    const [cured, rested] = await health('priest')
    const [plain, plainRest] = await health('locked-priest')
    expect([cured, plain]).toEqual([16, 15])
    expect(rested).toBe(plainRest)
  })
  it('REQ-389 — lote 6, cenário 3: Farmacêutico cura o aliado da zona', async () => {
    const party = await campaign('pharmacist')
    const allyId = party.members[1].id
    expect(player(party).activatableEffects).toMatchObject([
      { cardId: IDS.potion, allyTargetIds: [allyId] },
    ])
    const healed = await using(party.id, IDS.potion, { targetMemberId: allyId })
    expect([0, 1].map((i) => player(healed, i).health)).toEqual([10, 17])

    const away = await campaign('pharmacist-away')
    expect(player(away).activatableEffects[0].allyTargetIds).toEqual([])
    await expect(
      using(away.id, IDS.potion, { targetMemberId: away.members[1].id })
    ).rejects.toThrow('targetUnavailable')

    const fight = await campaign('pharmacist-combat')
    const targets = fight.members.map(({ id }: { id: string }) => id)
    expect(fight.combat.effects[0].targetIds).toEqual(targets)
    const after = await inCombat(fight.id, targets[1])
    expect(player(after, 1).health).toBe(17)
  })
  it('REQ-390 — lote 6, cenário 4: Bombardeiro atinge todos', async () => {
    const party = await campaign('bomber')
    expect(party.combat.effects[0].targetIds).toEqual([])
    const after = await inCombat(party.id)
    expect(
      after.combat.enemies.map(({ health }: { health: number }) => health)
    ).toEqual([485, 485])
  })
  it('REQ-393 — lote 6, cenário 5: Naturalista leva a carta extra', async () => {
    const { id } = await campaign('naturalist')
    const first = player(await scavenge(id)).lastScavenge
    expect(first).toMatchObject({
      found: true,
      extra: { cardId: expect.any(String), delivery: 'inventory' },
    })
    expect(player(await scavenge(id)).lastScavenge.extra).toBeNull()
    expect(player(await using(id, IDS.herb)).health).toBe(14)
  })
  it('REQ-391 — lote 6, cenário 6: Construtor soma os refinados', async () => {
    expect(parcels(await campaign('builder'), 'Construtor')).toEqual([
      ['defense', 2],
    ])
  })
  const craft = async (key: string) => {
    const { id } = await campaign(key)
    const before = player(await api('/parties/' + id))
    const after = player(
      await act(id, {
        type: 'artificerWorkshop',
        operations: [{ operation: 'craft', inventorySlotIndex: 0 }],
      })
    )
    return [before.blacksmith.recipes[0].materials, after.inventory].map(
      (list: { cardId: string; quantity: number }[]) =>
        [IDS.straw, IDS.feather].map(
          (cardId) =>
            list.find((entry) => entry.cardId === cardId)?.quantity ?? 0
        )
    )
  }
  it('REQ-392 — lote 6, cenário 7: Inventor gasta menos', async () => {
    expect(await craft('inventor')).toEqual([
      [2, 1],
      [1, 1],
    ])
  })
  it('REQ-393 — lote 6, cenário 8: Engenhoqueiro vasculha de graça', async () => {
    const party = await campaign('gadgeteer')
    expect(player(party).freeScavenge).toBe(true)
    const first = await scavenge(party.id)
    expect(first.turn.actionPoints).toBe(party.turn.actionPoints)
    expect(player(first).freeScavenge).toBe(false)
    const second = await scavenge(party.id)
    expect(second.turn.actionPoints).toBe(party.turn.actionPoints - 1)
  })
  it('REQ-394 — lote 6, cenário 9: Ladrão paga menos e rola na vitória', async () => {
    const party = await campaign('thief')
    const { market } = player(party)
    const plain = player(await campaign('locked-thief')).market
    expect(market.priceModifiers).toEqual({ buyPercent: -15, sellPercent: 0 })
    expect(market.stock.map(({ price }: { price: number }) => price)).toEqual(
      plain.stock.map(({ price }: { price: number }) =>
        Math.ceil((price * 85) / 100)
      )
    )
    expect(market.sellOffers).toEqual(plain.sellOffers)
    const rod = market.stock.find(
      ({ cardId }: { cardId: string }) => cardId === IDS.tool
    )
    expect(rod.price).toBe(17)
    const bought = await act(party.id, {
      type: 'visitMarket',
      operations: [{ operation: 'buyStock', cardId: IDS.tool, quantity: 1 }],
    })
    expect(player(bought).gold).toBe(33)

    const fight = await campaign('thief-combat')
    const won = await inTurn(fight.id, 'combatAttack')
    const rolls = won.combatUpdates.filter(
      ({ type }: { type: string }) => type === 'combatGoldRolled'
    )
    expect(rolls).toHaveLength(1)
    expect(rolls[0].gold).toBe(rolls[0].roll >= 15 ? 10 : 0)
    expect(player(won).gold).toBe(50 + rolls[0].gold)
  })
  it('REQ-396 — lote 6, cenário 10: sem trava', async () => {
    const pharmacist = await campaign('locked-pharmacist')
    expect(player(pharmacist).activatableEffects[0].allyTargetIds).toEqual([])
    const bomber = await campaign('locked-bomber')
    expect(bomber.combat.effects[0].targetIds).toHaveLength(2)
    const herbal = await campaign('locked-naturalist')
    expect(player(await scavenge(herbal.id)).lastScavenge.extra).toBeNull()
    expect(player(await using(herbal.id, IDS.herb)).health).toBe(13)
    expect(parcels(await campaign('locked-builder'), 'Construtor')).toEqual([])
    expect(await craft('locked-inventor')).toEqual([
      [3, 2],
      [0, 0],
    ])
    expect(player(await campaign('locked-gadgeteer')).freeScavenge).toBe(false)
    const fight = await campaign('locked-thief-combat')
    const won = await inTurn(fight.id, 'combatAttack')
    expect(
      won.combatUpdates.map(({ type }: { type: string }) => type)
    ).not.toContain('combatGoldRolled')
  })
  it('REQ-396 — lote 6, cenário 11: o Editor recusa os formatos em item', async () => {
    for (const activation of [
      { kind: 'healingBonus', percent: 30 },
      { kind: 'freeScavenge' },
      { kind: 'marketPriceModifier', buyPercent: -15, sellPercent: 0 },
      { kind: 'rollGold', minimum: 15, amount: 10 },
    ] as const) {
      const response = await request(server())
        .post('/lab/content/collections/fixture/cards')
        .send(
          toCardInput(
            makeItemCard({
              id: 'fixture.invalid-lot-6',
              effects: [makeEffect({ activation: [activation] })],
            })
          )
        )
        .expect(400)
      expect(response.body.error.code).toBe('CONTENT_INVALID')
      expect(response.body.error.details.fields).toContainEqual({
        path: 'effects.0.activation.0',
        message: 'Variação de efeito desconhecida.',
      })
    }
  })

  it('REQ-360 — lote 2, cenário 9: o Editor recusa os gatilhos em item', async () => {
    for (const trigger of [
      { kind: 'whileTargetEnemyType', enemyTypes: ['undead'] },
      { kind: 'onElementAbilityDamage', element: 'celestial' },
    ] as const) {
      const card = makeItemCard({
        id: 'fixture.invalid-trigger',
        effects: [makeEffect({ trigger })],
      })
      const response = await request(server())
        .post('/lab/content/collections/fixture/cards')
        .send(toCardInput(card))
        .expect(400)
      expect(response.body.error.code).toBe('CONTENT_INVALID')
      expect(response.body.error.details.fields).toContainEqual({
        path: 'effects.0.trigger',
        message: 'Variação de efeito desconhecida.',
      })
    }
  })

  it('REQ-352 — cenário 8: o Editor recusa o efeito na fonte errada', async () => {
    const effect = (entry: TEffect['activation'][number]) =>
      makeEffect({
        cost: [],
        activation: [entry],
        duration: { kind: 'whileSourceActive' },
        mark: 'buff',
      })
    const save = (card: TCard) =>
      request(server())
        .post('/lab/content/collections/fixture/cards')
        .send(toCardInput(card))
    const extra = await save(
      makeEquipmentCard({
        id: 'fixture.extra-sword',
        effects: [effect({ kind: 'extraEnchantment', count: 1 })],
      })
    )
    const aura = await save(
      makeItemCard({
        id: 'fixture.aura-potion',
        effects: [
          effect({
            kind: 'combatAuraFlat',
            changes: [{ modifier: 'defense', amount: 2 }],
          }),
        ],
      })
    )
    for (const response of [extra, aura]) {
      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('CONTENT_INVALID')
      expect(response.body.error.details.fields).toContainEqual({
        path: 'effects.0.activation.0',
        message: 'Variação de efeito desconhecida.',
      })
    }
  })
  it('REQ-403 — lote 7, opções do Oráculo, Espião e Trapaceiro', async () => {
    for (const [key, type, count] of [
      ['oracle', 'inspectDeck', 3],
      ['spy', 'startEvent', 1],
      ['trickster', 'rollTwice', 2],
    ] as const) {
      const party = await campaign(key)
      const opened = await act(party.id, { type })
      expect(opened.effectChoice.options).toHaveLength(count)
      const { choiceId, options, min } = opened.effectChoice
      const done = await act(party.id, {
        type: 'resolveEffectChoice',
        choiceId,
        decision: 'choose',
        optionIds: options
          .slice(0, min)
          .map((o: { optionId: string }) => o.optionId)
          .reverse(),
      })
      expect(done.effectChoice).toBeNull()
    }
  })
  it('REQ-408 — lote 8, preços, bônus e transmutação', async () => {
    expect(player(await campaign('diplomat')).market.priceModifiers).toEqual({
      buyPercent: -10,
      sellPercent: 10,
    })
    expect(player(await campaign('artist')).statuses).toContainEqual(
      expect.objectContaining({ text: expect.stringContaining('D20') })
    )
    expect((await campaign('pact-bearer')).combat.effects[0].targetIds).toEqual(
      []
    )
    const { id } = await campaign('transmuter')
    const opened = await act(id, {
      type: 'transmute',
      cardIds: [IDS.straw, IDS.straw],
    })
    expect(opened.effectChoice.options[0].type).toBe('material')
  })
})
