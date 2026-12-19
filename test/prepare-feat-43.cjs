// T-210. Imprime somente o caminho para CONTENT_DIR.
/* global require, process, __dirname, console */
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs')
const { join } = require('node:path')
const root = fs.mkdtempSync(join(require('node:os').tmpdir(), 'feat-43-'))
const migration = process.argv[2] === 'migration'
if (!migration && process.argv[2] !== 'content')
  throw Error('content | migration')
fs.cpSync(
  join(__dirname, migration ? '../content' : 'fixtures/content'),
  root,
  { recursive: true }
)

function edit(file, change) {
  const path = join(root, file + '.json')
  const data = JSON.parse(fs.readFileSync(path, 'utf8'))
  change(data)
  fs.writeFileSync(path, JSON.stringify(data))
}

if (!migration) {
  const restriction = [{ classId: 'warrior', specializationId: 'knight' }]
  const H = 'fixture.flame-cut'
  const R = 'fixture.sword-only'
  edit('fixture/class', (classes) => {
    classes.find((c) => c.playerClass === 'warrior').specializations = [
      'knight',
      'guard',
      'duelist',
      'champion',
    ].map((id) => ({
      id,
      name: id === 'knight' ? 'Cavaleiro' : id,
      additionalAttributes: ['dexterity'],
      reinforcedAttributes: [],
      effects: [],
    }))
  })
  let effects
  edit('abilities', (entries) => {
    const rest = entries.find((e) => e.ability.id === 'pony-rest')
    effects = rest.ability.effects
    entries.push({
      ...rest,
      ability: {
        ...rest.ability,
        id: 'knight-rest',
        specializationRestriction: restriction,
      },
    })
  })
  edit('fixture/equipment', (cards) => {
    const get = (id) => cards.find((c) => c.id === 'fixture.' + id)
    get('blade-of-dusk').abilityIds = [R, H]
    const sword = get('short-sword')
    sword.tags = []
    sword.enchantment.slots = [{ kind: 'ability', minRefinement: 0 }]
    cards.push({
      ...get('arcane-wand'),
      id: 'fixture.knight-staff',
      classRestriction: [],
      specializationRestriction: restriction,
      abilityIds: ['knight-rest'],
    })
  })
  edit('fixture/zone', (zones) => {
    const smith = zones.find((z) => z.id === 'fixture.gray-harbor').blacksmith
    const { materials } = smith.enchantments[0]
    smith.enchantments = [
      { id: 'heal', name: 'Cura', kind: 'effect', effects, materials },
      ...[H, R].map((abilityId) => ({
        id: abilityId.split('.')[1],
        name: abilityId,
        kind: 'ability',
        abilityId,
        materials,
      })),
    ]
  })
}
console.log(root)
