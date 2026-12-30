import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
  expect(result.ok).toBe(true)
})

// D-259: o cliente atual recusa os formatos novos; os efeitos esperam aqui o fim dos lotes.
it('REQ-346: os efeitos pendentes são de especializações vazias e válidos', async () => {
  const pending: Record<string, { description: string; effects: unknown[] }> =
    JSON.parse(await readFile('test/fixtures/feat-60-pending.json', 'utf8'))
  const classes = await realClasses()
  const options = classes.flatMap(({ specializations }) => specializations)
  for (const id of Object.keys(pending))
    expect(options.find((option) => option.id === id)).toMatchObject({
      effects: [],
      description: null,
    })
  const merged = classes.map((definition) => ({
    ...definition,
    specializations: definition.specializations.map((option) => ({
      ...option,
      ...pending[option.id],
    })),
  }))
  const root = await mkdtemp(join(tmpdir(), 'feat-60-'))
  try {
    // Sem as imagens, que o teste não lê.
    await cp('content', root, {
      recursive: true,
      filter: (path) => !/^content[\\/]assets($|[\\/])/.test(path),
    })
    await writeFile(join(root, 'base', 'class.json'), JSON.stringify(merged))
    expect(await loadContent(root)).toMatchObject({ ok: true })
  } finally {
    await rm(root, { recursive: true })
  }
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
