// FEAT-39 — conteúdo para a validação integrada (padrão de `prepare-feat-15.cjs`).
//   node test/prepare-feat-39.cjs content    copia as fixtures para uma pasta temporária e acrescenta:
//     1. a básica exclusiva publicada `fixture.strength-exclusive` (build-check → notStandardBasic);
//     2. as 4 especializações do Guerreiro, com `description` e `flavorText`;
//     3. a capa da coleção `fixture` (única com Carta de Dimensão publicada) → padrão do mapa.
// As fixtures originais não mudam (os e2e contam as cartas da `fixture`).
// Script CommonJS do Node: globais e require declarados para o ESLint.
/* global require, process, __dirname, console */
/* eslint-disable @typescript-eslint/no-require-imports */
const { cp, mkdtemp, readFile, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

// O PNG 1×1 que já está em test/fixtures/content/assets.
const cover =
  'b1ff9c8ea3a780bad09b346c423d2d0e46815926879b18e841d928376a946640.png'

async function prepareContent() {
  const root = await mkdtemp(join(tmpdir(), 'misadventures-feat-39-'))
  await cp(join(__dirname, 'fixtures', 'content'), root, { recursive: true })
  const edit = async (file, change) => {
    const path = join(root, 'fixture', file)
    const data = JSON.parse(await readFile(path, 'utf8'))
    change(data)
    await writeFile(path, `${JSON.stringify(data, null, 2)}\n`)
  }
  await edit('attribute.json', (cards) => {
    cards.push({
      id: 'fixture.strength-exclusive',
      name: 'Força Exclusiva',
      flavorText: null,
      rarity: 'common',
      attributeKind: 'basic',
      attributeArt: 'exclusive',
      artAssetId: cover,
      attributes: ['strength'],
      effects: [],
    })
  })
  await edit('class.json', (classes) => {
    const warrior = classes.find((entry) => entry.playerClass === 'warrior')
    const option = (id, name, additional, reinforced, description, flavor) => ({
      id,
      name,
      description,
      flavorText: flavor,
      additionalAttributes: additional,
      reinforcedAttributes: reinforced,
      effects: [],
    })
    warrior.specializations = [
      option(
        'knight',
        'Cavaleiro',
        ['dexterity'],
        ['endurance'],
        'Protege os aliados e aguenta a linha de frente.',
        'O escudo vem antes da espada.'
      ),
      option(
        'guardian',
        'Guardião',
        [],
        ['endurance'],
        'Resiste a tudo e não recua.',
        'A muralha também respira.'
      ),
      option(
        'berserker',
        'Berserker',
        [],
        ['strength'],
        'Troca defesa por golpes cada vez mais fortes.',
        'A dor é combustível.'
      ),
      option(
        'duelist',
        'Duelista',
        ['dexterity'],
        [],
        'Vence um inimigo por vez com precisão.',
        'Um passo, um corte.'
      ),
    ]
  })
  await edit('collection.json', (collection) => {
    collection.coverAssetId = cover
  })
  console.log(root)
}

if (process.argv[2] === 'content') {
  prepareContent().catch((error) => {
    console.error(error)
    process.exit(1)
  })
} else {
  console.error('Uso: node test/prepare-feat-39.cjs content')
  process.exit(1)
}
