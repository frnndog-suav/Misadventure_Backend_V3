import { readFile } from 'node:fs/promises'
import { expect, it } from 'vitest'
import { loadContent } from './load-content'

type TSpec = {
  id: string
  name: string
  additionalAttributes: string[]
  reinforcedAttributes: string[]
  effects: unknown[]
  description: string | null
  flavorText: string | null
}

/** Só as especializações com efeito têm texto (CONTRATO FEAT-60). */
const DESCRIPTIONS: Record<string, string> = {
  minstrel:
    'Em combate, você e seus aliados ganham +1 de Ataque e +3 de Celeridade.',
  hunter:
    'Contra Feras, ganhe +3 de Ataque. Contra inimigos com metade da vida ou menos, ganhe +2 de Ataque.',
  assassin:
    'No seu primeiro ataque do combate, se o alvo ainda não agiu, ganhe +8 de Ataque.',
  ascetic:
    'Com a mão vazia, ganhe +3 de Defesa. Com até 2 cartas no inventário, ganhe +6 de Esquiva.',
  'martial-master': 'Sem arma em uso, faça 1 ataque básico a mais por turno.',
  demonologist:
    'Em combate, ao pagar um custo com vida, ganhe +2 de Ataque até o fim do combate, até +6.',
  illusionist:
    'Em combate, os inimigos perdem 4 de Precisão. O valor para fugir diminui em 3.',
  archer:
    'Suas habilidades de Projétil ganham +4 de Ataque e custam 15% menos Vigor.',
  'elemental-fist':
    'Suas habilidades elementais de manoplas e garras ganham +5 de Ataque e custam 20% menos Vigor.',
  draconic:
    'Ganhe +4 de vida base. Suas habilidades Dracônicas ganham +5 de Ataque e custam 20% menos Vigor.',
  fiendish:
    'Com metade da vida ou menos, suas habilidades Obscuras ganham +6 de Ataque.',
  summoner: 'Suas habilidades Canalizadas pedem 1 carga a menos, no mínimo 1.',
  occultist:
    'Os efeitos negativos que você aplica em inimigos reduzem 2 a mais e duram 1 ciclo a mais.',
  elemental:
    'Uma vez por combate, escolha o elemento da sua próxima habilidade.',
  tracker:
    'Depois de se mover, ganhe +10 de Precisão e +4 de Celeridade no primeiro combate da mesma vez.',
  shapeshifter:
    'Ganhe um bônus conforme a zona: Florestal, Campestre ou Rural, +10 de Esquiva; Montanhosa, Subterrânea ou Fortificada, +3 de Defesa; Vulcânica, Desértica ou Industrial, +3 de Ataque; Costeira, Lacustre, Fluvial ou Pantanosa, +5 de Celeridade; Urbana, Habitada ou Religiosa, +20 de Precisão.',
  shaman:
    'Ao entrar em zona Religiosa, Florestal ou Pantanosa, recupere 5 de Vigor. Suas habilidades Espirituais custam 20% menos Vigor.',
  guardian:
    'Em combate fora de zona Urbana, Fortificada ou Industrial, você e seus aliados ganham +3 de Defesa.',
  troubadour:
    'Ao Recuperar, você e os aliados na mesma zona restauram mais 4 de Vigor.',
  explorer: 'Ignore os efeitos negativos de entrar em uma zona.',
  priest: 'Suas curas são 30% mais fortes. Recuperar não conta.',
  pharmacist:
    'Suas Poções, Elixires, Unguentos, Infusões e Antídotos são 50% mais fortes e podem ser usados em um aliado na mesma zona.',
  bomber:
    'Seus consumíveis de dano são 50% mais fortes e atingem todos os inimigos.',
  naturalist:
    'Uma vez por vez, Vasculhar dá mais 1 carta. Seus consumíveis de Erva ou Planta curam e restauram 50% mais.',
  builder: 'Ganhe +1 de Defesa por armadura ou escudo refinado em uso, até +5.',
  inventor: 'Criar gasta 1 a menos de cada material, com mínimo de 1.',
  gadgeteer: 'Uma vez por vez, use Vasculhar sem gastar ponto de ação.',
  thief:
    'Pague 15% menos no mercado. Ao vencer um combate, role um D20: com 15 ou mais, ganhe 10 de ouro.',
  abyssalist:
    'Cartas de Sanidade valem qualquer atributo em custos, exceto requisitos de evento. Habilidades Cósmicas gastam 20% menos Vigor.',
  spy: 'Uma vez por vez, na antecipação, veja a próxima carta de evento e decida se a manda para o fundo.',
  oracle:
    'Uma vez por vez, veja as 3 cartas do topo do seu deck de atributos e reordene-as.',
  trickster:
    'Uma vez por vez, em fuga, evento ou ferreiro, role dois D20 e escolha um.',
  inquisitor:
    'Uma vez por combate, remova os bônus de um inimigo e impeça suas habilidades por 1 ciclo.',
  toxicologist:
    'Ao causar dano com ataque, envenene o alvo. Ele perde 3 de vida no início de cada um dos próximos 3 turnos. Novo veneno renova a duração sem acumular.',
  artist:
    'No início do combate, role D20. De 1 a 5, +4 Defesa. De 6 a 10, +16 Esquiva. De 11 a 15, +8 Celeridade. De 16 a 19, +5 Ataque. Com 20, +5 Ataque e +4 Defesa.',
  'pact-bearer':
    'Uma vez por combate, ganhe +6 Ataque até o fim. Depois perca 20% da vida máxima, ficando com pelo menos 1 de vida.',
  diplomat:
    'Compre 10% mais barato e venda 10% mais caro. Em cada evento, até 2 cartas de Carisma valem qualquer atributo.',
  transmuter:
    'Uma vez por vez, fora de combate, troque 2 materiais da mesma raridade por 1 à escolha dessa raridade.',
  'arcane-smith':
    'Pode pôr um encantamento além do limite nos próprios equipamentos.',
  necromancer:
    'Ao derrotar inimigos, restaure 5 de Vigor. Contra Mortos-vivos, ganhe +3 de Ataque.',
  exorcist: 'Contra Espíritos, Demônios e Mortos-vivos, ganhe +4 de Ataque.',
  elementalist: 'Sua vantagem elemental dá +50% de dano em vez de +25%.',
  'shadow-master': 'Ganhe +8 de Esquiva. O valor para fugir diminui em 3.',
  celestial: 'Ao causar dano com uma habilidade Celestial, cure 3 de vida.',
  knight: 'Em combate, você e seus aliados ganham +2 de Defesa.',
  barbarian:
    'Com metade da vida ou menos, ganhe +3 de Ataque. Com um quarto ou menos, o bônus passa a ser +5.',
  swordsman:
    'Com uma espada em uso, ganhe +10 de Precisão. No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.',
  gladiator: 'Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4.',
}

async function realClasses() {
  const raw = JSON.parse(await readFile('content/base/class.json', 'utf8'))
  return raw as {
    playerClass: string
    description: string | null
    flavorText?: string | null
    specializations: TSpec[]
  }[]
}

it('REQ-275: as 12 classes da base têm texto e 4 especializações cada', async () => {
  const classes = await realClasses()
  expect(classes).toHaveLength(12)
  for (const definition of classes) {
    expect(definition.description, definition.playerClass).toEqual(
      expect.any(String)
    )
    expect(definition.description?.length).toBeLessThanOrEqual(600)
    expect(definition.specializations, definition.playerClass).toHaveLength(4)
    expect(new Set(definition.specializations.map(({ id }) => id)).size).toBe(4)
    for (const option of definition.specializations) {
      // Efeito e texto andam juntos (REQ-346).
      expect(option.effects.length > 0).toBe(option.description !== null)
      expect(option.flavorText ?? null).toBeNull()
      expect(option.description).toBe(DESCRIPTIONS[option.id] ?? null)
    }
  }
})

it('REQ-275: exemplos do contrato (warrior/barbarian, rogue/assassin)', async () => {
  const classes = await realClasses()
  const warrior = classes.find(({ playerClass }) => playerClass === 'warrior')
  expect(warrior?.specializations.map(({ id }) => id)).toEqual([
    'knight',
    'barbarian',
    'swordsman',
    'gladiator',
  ])
  const barbarian = warrior?.specializations.find(
    ({ id }) => id === 'barbarian'
  )
  expect(barbarian).toMatchObject({
    additionalAttributes: ['spirit'],
    reinforcedAttributes: ['strength', 'endurance'],
  })
  const assassin = classes
    .find(({ playerClass }) => playerClass === 'rogue')
    ?.specializations.find(({ id }) => id === 'assassin')
  expect(assassin?.additionalAttributes).toEqual(['intelligence', 'luck'])
})

it('REQ-275: o conteúdo real continua válido', async () => {
  const result = await loadContent('content')
  expect(result.ok, result.ok ? '' : JSON.stringify(result.problems)).toBe(true)
})

it('REQ-410: as 48 especializações foram publicadas e não sobram pendências', async () => {
  const specs = (await realClasses()).flatMap((c) => c.specializations)
  expect(specs).toHaveLength(48)
  for (const spec of specs) {
    expect(spec.effects.length, spec.id).toBeGreaterThan(0)
    expect(spec.description).toBe(DESCRIPTIONS[spec.id])
  }
  expect(
    JSON.parse(await readFile('test/fixtures/feat-60-pending.json', 'utf8'))
  ).toEqual({})
})

it('REQ-410: cartas da coleção cobrem os efeitos aprovados', async () => {
  const entries = async (file: string) =>
    JSON.parse(await readFile('content/' + file + '.json', 'utf8'))
  const find = async (file: string, id: string) =>
    (await entries('123-123-123/' + file)).find(
      (c: { id: string }) => c.id === '123-123-123.' + id
    )
  const abilities = await entries('abilities')
  const byId = (id: string) =>
    abilities.find((row: { ability: { id: string } }) => row.ability.id === id)
      .ability
  expect(byId('florescer-ancestral').channel).toEqual({
    chargesRequired: 2,
    releaseForm: 'area',
  })
  expect(byId('golpe-de-sondagem')).toMatchObject({
    element: 'draconic',
    power: 6,
  })
  expect(byId('sifao-abissal').cost).toContainEqual({
    kind: 'donateLife',
    amount: 2,
  })
  expect(byId('cacarejo-incendiario').cost).toContainEqual(
    expect.objectContaining({ kind: 'offerResources' })
  )
  expect((await find('equipment', 'luva-do-inspetor')).tags).toContain(
    'Manopla'
  )
  expect((await find('item', 'pena-chamuscada')).tags).toContain('Munição')
  expect(
    (await find('item', 'pimenta-de-estopim')).effects[0].activation
  ).toEqual([{ kind: 'effectDamage', amount: 10 }])
  expect(
    (await find('item', 'alicate-do-terceiro-turno')).breakOnScavenge
  ).toBe(true)
  expect(
    (await find('zone', 'zona-campo-de-lava-de-obsidiana')).effects[0].polarity
  ).toBe('negative')
})

it('REQ-345: o Ferreiro Arcano de fábrica traz o encantamento extra como efeito', async () => {
  const artificer = (await realClasses()).find(
    ({ playerClass }) => playerClass === 'artificer'
  )
  const smith = artificer?.specializations.find(
    ({ name }) => name === 'Ferreiro Arcano'
  )
  expect(smith).toMatchObject({
    id: 'arcane-smith',
    effects: [
      {
        trigger: null,
        cost: [],
        activation: [{ kind: 'extraEnchantment', count: 1 }],
        duration: { kind: 'whileSourceActive' },
        mark: 'buff',
      },
    ],
  })
})
