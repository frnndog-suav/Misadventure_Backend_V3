import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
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
}

const DESCRIPTIONS = {
  knight: 'Em combate, você e seus aliados ganham +2 de Defesa.',
  barbarian:
    'Com metade da vida ou menos, ganhe +3 de Ataque. Com um quarto ou menos, o bônus passa a ser +5.',
  swordsman:
    'Com uma espada em uso, ganhe +10 de Precisão. No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.',
  gladiator: 'Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4.',
}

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
      // Efeitos prontos que ainda não foram para o conteúdo (D-259).
      const pending = JSON.parse(
        await readFile('test/fixtures/feat-60-pending.json', 'utf8')
      )
      await writeFile(
        join(root, 'fixture', 'class.json'),
        JSON.stringify(
          classes.map((entry) => ({
            ...entry,
            specializations: entry.specializations.map((option) => ({
              ...option,
              ...pending[option.id],
            })),
          }))
        )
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
      const quiet = { text: '', steps: [] }
      await edit('combatEvent.json', IDS.combat, {
        goodOutcome: quiet,
        badOutcome: quiet,
      })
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
  const knightParcels = (party: TView, index = 0) =>
    player(party, index).modifierBreakdown.defense.filter(
      ({ label }: { label: string }) => label === 'Cavaleiro'
    )

  it('REQ-346 — cenário 1: o catálogo traz efeitos e textos do Guerreiro e dos lotes 2 e 3', async () => {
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
    ]) {
      const option = options(cls).find((s: { id: string }) => s.id === id)
      expect(option.description).toEqual(expect.any(String))
      expect(option.effects.length).toBeGreaterThan(0)
    }
    expect(
      options('mage').find(({ id }: { id: string }) => id === 'summoner')
    ).toMatchObject({ effects: [], description: null })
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
})
