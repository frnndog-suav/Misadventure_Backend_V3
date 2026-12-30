// T-278, T-283, T-289, T-295, T-300, T-306, T-313, T-318 e T-321. Campanhas da FEAT-60 (lotes 0 a 9): usadas no E2E e, pela linha de
// comando, para criar os grupos de validação na API que o autor já subiu.
// Uso: node test/prepare-feat-60.cjs [chaves]   (FEAT60_API_URL muda a API)
// Para criar só um lote, use: node test/prepare-feat-60.cjs lote-2 (até lote-9)
/* global require, module, process, console, fetch, structuredClone, AbortSignal, URL */
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict')

const BASE = {
  bow: '123-123-123.arco-longo-de-teixo',
  claws: '123-123-123.adaga-serrilhada-de-latao',
  dragon: '123-123-123.adaga-serrilhada-de-latao',
  shadow: '123-123-123.grimorio-acorrentado-do-vazio',
  channel: '123-123-123.cetro-primordial-da-arvore-mundo',
  curse: '123-123-123.coroa-de-ossos-do-abismo',
  spirit: '123-123-123.capuz-do-ultimo-eco',
  bomb: '123-123-123.pimenta-de-estopim',
  harmful: '123-123-123.zona-campo-de-lava-de-obsidiana',
  crossbow: '123-123-123.besta-lancadora-de-galinhas-explosivas',
  pliers: '123-123-123.alicate-do-terceiro-turno',
  forge: '123-123-123.zona-forja-arcana-dos-golems',
  combat: 'base.goblin-raiders',
  event: 'base.abandoned-cart',
  dagger: '123-123-123.adaga-serrilhada-de-latao',
  lute: '123-123-123.alaude-de-cordas-prateadas',
  needle: '123-123-123.agulha-da-arvore-mae',
  sword: 'base.squire-longsword',
  potion: 'base.red-potion',
  enchantmentMaterial: '123-123-123.lingote-de-ferro',
  city: 'base.crown-city',
  forest: 'base.whispering-woods',
  herb: 'base.healing-herb',
  mine: 'base.dwarven-deeps',
  tool: 'base.dwarven-pickaxe',
  recipe: '123-123-123.patente-do-ovo-de-guarda',
  straw: '123-123-123.palha-encantada',
  feather: '123-123-123.pena-chamuscada',
  armor: '123-123-123.tunica-de-linho-rustico',
  shield: '123-123-123.broquel-de-carvalho-reforcado',
}

// Lote 2. As ações de conferência ficam nos E2E, sem gastar a vez dos saves.
const mixed = {
  spec: 'necromancer',
  playerClass: 'mage',
  types: ['undead', 'beast'],
  expected: { attack: 5 },
}
const exorcist = {
  spec: 'exorcist',
  playerClass: 'cleric',
  types: ['spirit', 'demon', 'undead', 'beast'],
  expected: { attack: 5 },
}
const area = { weapon: 'lute', types: ['beast', 'beast', 'beast'] }
const elemental = {
  ...area,
  spec: 'elementalist',
  playerClass: 'mage',
  element: 'fire',
  elements: ['frost', 'electric', 'water'],
  defense: 4,
}
const shadow = {
  spec: 'shadow-master',
  playerClass: 'monk',
  expected: { evasion: 44 },
}
const celestial = {
  spec: 'celestial',
  playerClass: 'sorcerer',
  health: 20,
  weapon: 'dagger',
  element: 'celestial',
}
const LOT_TWO = [
  { key: 'necromancer', ...mixed },
  { key: 'necromancer-20', ...mixed, vigor: 20, enemyHealth: 1 },
  { key: 'necromancer-28', ...mixed, vigor: 28, enemyHealth: 1 },
  {
    key: 'necromancer-area',
    ...mixed,
    ...area,
    vigor: 20,
    enemyHealth: 1,
    expected: {},
  },
  { key: 'exorcist', ...exorcist },
  { key: 'elementalist', ...elemental },
  { key: 'shadow-master', ...shadow },
  { key: 'shadow-event', ...shadow, event: true },
  { key: 'celestial', ...celestial },
  { key: 'celestial-area', ...celestial, ...area },
  { key: 'celestial-miss', ...celestial, miss: true },
  { key: 'celestial-fire', ...celestial, element: 'fire' },
  {
    key: 'locked-necromancer',
    ...mixed,
    locked: true,
    vigor: 20,
    enemyHealth: 1,
  },
  { key: 'locked-exorcist', ...exorcist, locked: true },
  { key: 'locked-elementalist', ...elemental, locked: true },
  {
    key: 'locked-shadow-master',
    ...shadow,
    locked: true,
    expected: { evasion: 33 },
  },
  { key: 'locked-celestial', ...celestial, locked: true },
].map((s) => ({ expected: {}, combat: !s.event, ...s }))

// Lote 3.
const minstrel = { spec: 'minstrel', playerClass: 'bard' }
const plain = { attack: 5, celerity: 14 }
const sung = { attack: 6, celerity: 18 }
const hunter = {
  spec: 'hunter',
  playerClass: 'ranger',
  types: ['beast', 'humanoid', 'beast', 'humanoid'],
  healths: [500, 250, 250, 500],
  expected: { attack: 6 },
}
const assassin = {
  spec: 'assassin',
  playerClass: 'rogue',
  expected: { attack: 6 },
}
const ascetic = { spec: 'ascetic', playerClass: 'monk', combat: false }
const light = { ...ascetic, hand: 0, potions: 2 }
const martial = {
  spec: 'martial-master',
  playerClass: 'monk',
  expected: { attack: 5 },
}
// Enxerto Vital pede Pico 45 e um aliado,
// e tem recarga: cada save já vem com os usos feitos e pronto para o próximo.
// Ataque 5 + 20 da arma: (25, 27, 29 e 31) × 1,45 = 36, 39, 42 e 44.
const demonologist = {
  spec: 'demonologist',
  playerClass: 'warlock',
  weapon: 'needle',
  peak: 45,
  helper: {},
  expected: { attack: 36 },
}
const illusionist = {
  spec: 'illusionist',
  playerClass: 'mage',
  types: ['beast', 'beast'],
  accuracies: [12, 3],
  settle: true,
}
const LOT_THREE = [
  { key: 'minstrel', ...minstrel, combat: false, expected: plain },
  { key: 'minstrel-combat', ...minstrel, expected: sung },
  { key: 'minstrel-group', ...minstrel, helper: {}, expected: sung },
  { key: 'two-minstrels', ...minstrel, helper: minstrel, expected: sung },
  { key: 'hunter', ...hunter },
  { key: 'assassin', ...assassin },
  { key: 'assassin-late', ...assassin, settle: true },
  { key: 'ascetic', ...light, expected: { defense: 6, evasion: 41 } },
  {
    key: 'ascetic-loaded',
    ...ascetic,
    hand: 1,
    potions: 3,
    expected: { defense: 2, evasion: 33 },
  },
  { key: 'martial-master', ...martial },
  { key: 'martial-master-armed', ...martial, sword: true, expected: {} },
  { key: 'demonologist', ...demonologist },
  {
    key: 'demonologist-twice',
    ...demonologist,
    uses: 2,
    expected: { attack: 42 },
  },
  {
    key: 'demonologist-full',
    ...demonologist,
    uses: 3,
    expected: { attack: 44 },
  },
  { key: 'illusionist', ...illusionist },
  { key: 'two-illusionists', ...illusionist, helper: illusionist },
  { key: 'illusionist-event', ...illusionist, event: true },
  { key: 'locked-minstrel', ...minstrel, locked: true, expected: plain },
  { key: 'locked-hunter', ...hunter, locked: true },
  { key: 'locked-assassin', ...assassin, locked: true },
  {
    key: 'locked-ascetic',
    ...light,
    locked: true,
    expected: { defense: 2, evasion: 33 },
  },
  { key: 'locked-martial-master', ...martial, locked: true },
  { key: 'locked-demonologist', ...demonologist, locked: true, uses: 1 },
  { key: 'locked-illusionist', ...illusionist, locked: true },
].map((s) => ({ expected: {}, combat: !s.event, ...s }))

// Lote 4. `plain`: sem o status que barateia a habilidade da arma.
const archer = { spec: 'archer', playerClass: 'ranger', weapon: 'bow' }
const fist = { spec: 'elemental-fist', playerClass: 'monk', weapon: 'claws' }
const draconic = {
  spec: 'draconic',
  playerClass: 'sorcerer',
  weapon: 'dragon',
  maxHealth: 31,
}
const fiendish = {
  spec: 'fiendish',
  playerClass: 'sorcerer',
  weapon: 'shadow',
  health: 13,
}
const summoner = { spec: 'summoner', playerClass: 'mage', weapon: 'channel' }
const occultist = { spec: 'occultist', playerClass: 'warlock', weapon: 'curse' }
const elementalSorcerer = {
  spec: 'elemental',
  playerClass: 'sorcerer',
  weapon: 'dagger',
  elements: ['frost'],
}
const LOT_FOUR = [
  { key: 'archer', ...archer },
  { key: 'elemental-fist', ...fist },
  { key: 'draconic', ...draconic },
  { key: 'fiendish', ...fiendish },
  { key: 'fiendish-healthy', ...fiendish, health: 26 },
  { key: 'summoner', ...summoner },
  { key: 'occultist', ...occultist },
  { key: 'elemental', ...elementalSorcerer },
  { key: 'locked-archer', ...archer, locked: true },
  { key: 'locked-elemental-fist', ...fist, locked: true },
  { key: 'locked-draconic', ...draconic, locked: true, maxHealth: 26 },
  { key: 'locked-fiendish', ...fiendish, locked: true },
  { key: 'locked-summoner', ...summoner, locked: true },
  { key: 'locked-occultist', ...occultist, locked: true },
  { key: 'locked-elemental', ...elementalSorcerer, locked: true },
].map((s) => ({ expected: {}, combat: true, plain: true, ...s }))

// Lote 5. `next`: zona posta ao lado da inicial (`city` a troca); `inNext`: já começa nela.
const druid = { playerClass: 'druid', next: 'forest' }
const tracker = { spec: 'tracker', playerClass: 'ranger', next: 'forest' }
const shapeshifter = { ...druid, spec: 'shapeshifter' }
const shaman = { ...druid, spec: 'shaman', vigor: 10 }
const chant = {
  ...shaman,
  vigor: 30,
  weapon: 'spirit',
  combat: true,
  plain: true,
}
const guardian = { ...druid, spec: 'guardian', inNext: true, helper: {} }
const troubadour = {
  spec: 'troubadour',
  playerClass: 'bard',
  next: 'forest',
  vigor: 1,
  helper: { vigor: 10 },
}
const explorer = {
  spec: 'explorer',
  playerClass: 'ranger',
  next: 'harmful',
}
const LOT_FIVE = [
  { key: 'tracker', ...tracker },
  { key: 'shapeshifter', ...shapeshifter },
  { key: 'shapeshifter-combat', ...shapeshifter, combat: true },
  { key: 'shaman', ...shaman },
  { key: 'shaman-ability', ...chant },
  { key: 'guardian', ...guardian, combat: true },
  { key: 'guardian-idle', ...guardian },
  { key: 'guardian-city', ...guardian, inNext: false, combat: true },
  { key: 'troubadour', ...troubadour },
  {
    key: 'troubadour-away',
    ...troubadour,
    helper: { vigor: 10, away: true },
  },
  { key: 'explorer', ...explorer },
  { key: 'locked-tracker', ...tracker, locked: true },
  { key: 'locked-shapeshifter', ...shapeshifter, locked: true },
  { key: 'locked-shaman', ...shaman, locked: true },
  { key: 'locked-shaman-ability', ...chant, locked: true },
  { key: 'locked-guardian', ...guardian, locked: true, combat: true },
  { key: 'locked-troubadour', ...troubadour, locked: true },
  { key: 'locked-explorer', ...explorer, locked: true },
].map((s) => ({ expected: {}, ...s }))

// Lote 6. `start`: zona em que o grupo começa; `items`: inventário por apelido;
// `refined`: equipamento em uso com refino 1.
const priest = {
  spec: 'priest',
  playerClass: 'cleric',
  health: 10,
  items: { potion: 2 },
}
const pharmacist = {
  spec: 'pharmacist',
  playerClass: 'alchemist',
  health: 10,
  items: { potion: 2 },
  next: 'forest',
  helper: { health: 10 },
}
const bomber = {
  spec: 'bomber',
  playerClass: 'alchemist',
  items: { bomb: 2 },
  types: ['beast', 'beast'],
  combat: true,
}
const naturalist = {
  spec: 'naturalist',
  playerClass: 'druid',
  health: 10,
  items: { tool: 1, herb: 2 },
  start: 'mine',
}
const builder = {
  spec: 'builder',
  playerClass: 'artificer',
  refined: { torso: 'armor', shield: 'shield' },
}
const inventor = {
  spec: 'inventor',
  playerClass: 'artificer',
  items: { recipe: 1, straw: 3, feather: 2 },
  gold: 50,
}
const gadgeteer = {
  spec: 'gadgeteer',
  playerClass: 'artificer',
  items: { tool: 1 },
  start: 'mine',
}
const thief = {
  spec: 'thief',
  playerClass: 'rogue',
  items: { potion: 2 },
  gold: 50,
  start: 'city',
}
const win = { combat: true, enemyHealth: 1 }
const LOT_NINE = [
  {
    key: 'ammo',
    playerClass: 'ranger',
    spec: 'archer',
    weapon: 'crossbow',
    items: { feather: 3 },
    peak: 40,
    combat: true,
  },
  {
    key: 'life-cost',
    playerClass: 'warlock',
    spec: 'demonologist',
    weapon: 'shadow',
    peak: 40,
    combat: true,
  },
  {
    key: 'tool-wear',
    playerClass: 'artificer',
    spec: 'gadgeteer',
    start: 'forge',
    items: { pliers: 1 },
  },
].map((s) => ({ ...s, plain: true, expected: {} }))
const LOT_EIGHT = [
  ['bard', 'artist'],
  ['bard', 'diplomat'],
  ['warlock', 'pact-bearer'],
  ['alchemist', 'transmuter'],
].flatMap(([playerClass, spec]) =>
  [false, true].map((locked) => ({
    key: (locked ? 'locked-' : '') + spec,
    playerClass,
    spec,
    locked,
    expected: {},
    combat: ['artist', 'pact-bearer'].includes(spec),
    ...(spec === 'transmuter' && { items: { straw: 3, feather: 2 } }),
    ...(spec === 'diplomat' && {
      start: 'city',
      gold: 50,
      items: { potion: 2 },
    }),
  }))
)
const LOT_SEVEN = [
  ['rogue', 'spy'],
  ['rogue', 'trickster'],
  ['cleric', 'oracle'],
  ['cleric', 'inquisitor'],
  ['alchemist', 'toxicologist'],
  ['warlock', 'abyssalist'],
].flatMap(([playerClass, spec]) =>
  [false, true].map((locked) => ({
    key: (locked ? 'locked-' : '') + spec,
    playerClass,
    spec,
    locked,
    expected: {},
    combat: ['inquisitor', 'toxicologist', 'abyssalist'].includes(spec),
  }))
)
const LOT_SIX = [
  { key: 'priest', ...priest },
  { key: 'pharmacist', ...pharmacist },
  {
    key: 'pharmacist-away',
    ...pharmacist,
    helper: { health: 10, away: true },
  },
  // Ferido antes, o ajudante recusaria o combate.
  {
    key: 'pharmacist-combat',
    ...pharmacist,
    combat: true,
    helper: {},
    allyHealth: 10,
  },
  { key: 'bomber', ...bomber },
  { key: 'naturalist', ...naturalist },
  { key: 'builder', ...builder },
  { key: 'inventor', ...inventor },
  { key: 'gadgeteer', ...gadgeteer },
  { key: 'thief', ...thief },
  { key: 'thief-combat', ...thief, ...win },
  { key: 'locked-priest', ...priest, locked: true },
  { key: 'locked-pharmacist', ...pharmacist, locked: true },
  { key: 'locked-bomber', ...bomber, locked: true },
  { key: 'locked-naturalist', ...naturalist, locked: true },
  { key: 'locked-builder', ...builder, locked: true },
  { key: 'locked-inventor', ...inventor, locked: true },
  { key: 'locked-gadgeteer', ...gadgeteer, locked: true },
  { key: 'locked-thief', ...thief, locked: true },
  { key: 'locked-thief-combat', ...thief, ...win, locked: true },
].map((s) => ({ expected: {}, ...s }))

/** Todo o grupo começa nesta zona, com o preço do mercado sem variação. */
function setupStart(state, { start }, ids) {
  swapZones(state.dimension.map, state.members[0].player.zoneId, ids[start])
  if (start === 'city') state.dimension.startingCityZoneId = ids.city
  for (const { player } of state.members) player.zoneId = ids[start]
  for (const market of state.markets ?? []) market.factorPercent = 100
}

/** Troca duas zonas de lugar; a que não está no mapa entra no lugar da outra. */
function swapZones(map, from, to) {
  if (from === to) return
  const swap = (id) => (id === from ? to : id === to ? from : id)
  const place = ({ x, y, arrows }) => ({ x, y, arrows })
  const old = map.zones.find((zone) => zone.zoneId === from)
  const other = map.zones.find((zone) => zone.zoneId === to)
  map.zones = map.zones.flatMap((zone) =>
    zone === old
      ? other
        ? [{ ...old, ...place(other) }]
        : [{ zoneId: to, ...place(old) }]
      : zone === other
        ? [{ ...other, ...place(old) }]
        : [zone]
  )
  for (const crossing of map.crossings)
    crossing.zoneIds = crossing.zoneIds.map(swap).sort()
}

/** Zona inicial Urbana e, ao lado, a zona do cenário. */
function setupZones(state, { next, inNext, helper: away }, ids) {
  const { map } = state.dimension
  const { player } = state.members[0]
  swapZones(map, player.zoneId, ids.city)
  const { zoneIds } = map.crossings.find((c) => c.zoneIds.includes(ids.city))
  swapZones(
    map,
    zoneIds.find((id) => id !== ids.city),
    ids[next]
  )
  state.dimension.startingCityZoneId = ids.city
  state.members.forEach((member, i) => {
    const moved = i === 0 ? inNext : inNext || away.away
    member.player.zoneId = moved ? ids[next] : ids.city
    member.player.respawnZoneId = ids.city
  })
}

// Equipamento de fábrica. A troca de elemento vale apenas para o próximo uso.
// O Acorde do Necromante é gratuito para isolar a recuperação de Vigor.
function setupLotTwo(player, scenario, ids) {
  const { weapon, element, vigor, miss } = scenario
  player.vigor = vigor ?? player.peak
  if (miss) {
    // A adaga dá Precisão com três cartas de Destreza.
    player.modifiers.accuracy = 0
    player.deck.push(...player.hand.splice(2))
    player.handCopies = player.handCopies.slice(0, 2)
  }
  if (!weapon) return
  const slot =
    ids === BASE
      ? ({
          claws: 'weapon',
          dragon: 'weapon',
          curse: 'head',
          spirit: 'head',
        }[weapon] ?? 'weapon')
      : 'weapon'
  player.equipment[slot] = ids[weapon]
  if (
    ids === BASE &&
    weapon === 'shadow' &&
    player.playerClasses[0].playerClass !== 'warlock'
  )
    player.playerClasses.push({ playerClass: 'warlock', deckLockMet: true })
  if (weapon === 'lute')
    player.playerClasses.push({ playerClass: 'bard', deckLockMet: true })
  if (scenario.plain) {
    player.modifiers.attack = 4
    return
  }
  const activation = element
    ? { kind: 'changeNextAbilityElement', element }
    : {
        kind: 'elementVigorCostModifier',
        element: weapon === 'needle' ? 'organic' : 'sonic',
        percent: -100,
      }
  player.statuses = [
    {
      statusId: 'feat-60-ability',
      sourceCardId: ids[weapon],
      effectIndex: 0,
      text: element
        ? 'Troca o elemento da próxima habilidade.'
        : 'Habilidade da arma sem custo de Vigor.',
      mark: 'buff',
      activation: [activation],
      duration: { kind: 'infinite' },
      remaining: null,
    },
  ]
}

// Um bloco por alvo. Todos ficam parados e sem Esquiva.
function setupTargets(combat, scenario) {
  const {
    types = ['beast'],
    elements = [],
    defense = 0,
    enemyHealth = 500,
    healths = [],
    accuracies = [],
  } = scenario
  const block = combat.card.enemies[0]
  const enemy = combat.enemies[0]
  combat.card.enemies = types.map((type, i) => ({
    ...structuredClone(block),
    name: 'Alvo ' + (i + 1),
    enemyTypes: [type],
    element: elements[i] ?? null,
    health: enemyHealth,
    modifiers: { ...block.modifiers, defense, accuracy: accuracies[i] ?? 0 },
  }))
  combat.enemies = combat.card.enemies.map((data, i) => ({
    ...structuredClone(enemy),
    id: combat.id + ':enemy:' + i,
    blockIndex: i,
    element: data.element,
    health: healths[i] ?? enemyHealth,
    maxHealth: enemyHealth,
    effectiveModifiers: data.modifiers,
  }))
  combat.order = [
    ...(combat.group?.priority ?? [combat.memberId]),
    ...combat.enemies.map((e) => e.id),
  ]
  combat.struck = []
}

/** `expected`: modificadores do primeiro jogador logo depois de preparar. */
const SCENARIOS = [
  { key: 'knight', spec: 'knight', expected: { defense: 6 } },
  {
    key: 'knight-combat',
    spec: 'knight',
    combat: true,
    expected: { defense: 9 },
  },
  {
    key: 'knight-group',
    spec: 'knight',
    combat: true,
    helper: {},
    expected: { defense: 9 },
  },
  {
    key: 'two-knights',
    spec: 'knight',
    combat: true,
    helper: { spec: 'knight' },
    expected: { defense: 9 },
  },
  {
    key: 'barbarian-14',
    spec: 'barbarian',
    health: 14,
    expected: { attack: 7 },
  },
  {
    key: 'barbarian-13',
    spec: 'barbarian',
    health: 13,
    expected: { attack: 11 },
  },
  {
    key: 'barbarian-6',
    spec: 'barbarian',
    health: 6,
    expected: { attack: 14 },
  },
  // A poção cura 5: de 9 para 14.
  {
    key: 'barbarian-heal',
    spec: 'barbarian',
    health: 9,
    potion: true,
    expected: { attack: 11 },
  },
  {
    key: 'swordsman',
    spec: 'swordsman',
    sword: true,
    combat: true,
    expected: { accuracy: 71 },
  },
  {
    key: 'swordsman-unarmed',
    spec: 'swordsman',
    combat: true,
    expected: { accuracy: 58 },
  },
  {
    key: 'gladiator',
    spec: 'gladiator',
    combat: true,
    expected: { attack: 7 },
  },
  // Quinto ciclo, com o inimigo a 1 de vida e outro combate no baralho.
  {
    key: 'gladiator-next',
    spec: 'gladiator',
    combat: true,
    cycles: 4,
    enemyHealth: 1,
    expected: { attack: 13 },
  },
  {
    key: 'locked-knight',
    spec: 'knight',
    locked: true,
    combat: true,
    expected: { defense: 6 },
  },
  {
    key: 'locked-barbarian',
    spec: 'barbarian',
    locked: true,
    health: 6,
    expected: { attack: 7 },
  },
  {
    key: 'locked-swordsman',
    spec: 'swordsman',
    locked: true,
    sword: true,
    combat: true,
    expected: { accuracy: 58 },
  },
  {
    key: 'locked-gladiator',
    spec: 'gladiator',
    locked: true,
    combat: true,
    cycles: 1,
    expected: { attack: 7 },
  },
  { key: 'arcane-smith', spec: 'arcane-smith', smith: true, expected: {} },
  {
    key: 'locked-arcane-smith',
    spec: 'arcane-smith',
    smith: true,
    locked: true,
    expected: {},
  },
  ...LOT_TWO,
  ...LOT_THREE,
  ...LOT_FOUR,
  ...LOT_FIVE,
  ...LOT_SIX,
  ...LOT_SEVEN,
  ...LOT_EIGHT,
  ...LOT_NINE,
]

const LOTS = {
  'lote-2': LOT_TWO,
  'lote-3': LOT_THREE,
  'lote-4': LOT_FOUR,
  'lote-5': LOT_FIVE,
  'lote-6': LOT_SIX,
  'lote-7': LOT_SEVEN,
  'lote-8': LOT_EIGHT,
  'lote-9': LOT_NINE,
}

function preparePlayer(
  player,
  {
    spec,
    locked,
    health,
    sword,
    potion,
    potions = potion ? 1 : 0,
    hand = 3,
    peak = 30,
    smith,
    items,
    refined,
    gold,
    playerClass = smith ? 'artificer' : 'warrior',
  },
  ids
) {
  const pool = [...player.hand, ...player.deck]
  Object.assign(player, {
    peak,
    vigor: peak,
    health: health ?? 26,
    statuses: [],
    playerClasses: [{ playerClass, deckLockMet: true }],
    specializations: spec
      ? [{ playerClass, specializationId: spec, deckLockMet: !locked }]
      : [],
    equipment: Object.fromEntries(
      Object.keys(player.equipment).map((slot) => [slot, null])
    ),
    inventory: potions ? [{ cardId: ids.potion, quantity: potions }] : [],
    hand: pool.slice(0, hand),
    handCopies: pool
      .slice(0, hand)
      .map((cardId, i) => ({ copyId: `c${i + 1}`, cardId })),
    deck: pool.slice(hand),
    discard: [],
  })
  delete player.equipmentStates
  if (items)
    player.inventory = Object.entries(items).map(([key, quantity]) => ({
      cardId: ids[key],
      quantity,
    }))
  if (gold) player.gold = gold
  if (refined)
    player.equipmentStates = Object.fromEntries(
      Object.entries(refined).map(([slot, key]) => {
        player.equipment[slot] = ids[key]
        return [
          slot,
          { refinement: 1, enchantments: [], repairMarks: 0, broken: false },
        ]
      })
    )
  if (sword || smith) player.equipment.weapon = ids.sword
  if (smith) {
    player.equipmentStates = {
      weapon: {
        refinement: 0,
        enchantments: [],
        repairMarks: 0,
        broken: false,
      },
    }
    player.gold = 300
    player.inventory = [{ cardId: ids.enchantmentMaterial, quantity: 6 }]
  }
}

/** Grupo na primeira vez do jogador, com dois combates no baralho da cidade. */
function prepareState(saved, scenario, ids) {
  const state = structuredClone(saved)
  if (scenario.key === 'tool-wear') {
    state.dimension.dimensionCardId = '123-123-123.o-reino-em-obras'
    state.rewardDecks = [
      { zoneType: 'industrial', cards: ['123-123-123.mola-de-aco'] },
    ]
  }
  const [human, helper] = state.members
  preparePlayer(human.player, scenario, ids)
  if (scenario.playerClass) setupLotTwo(human.player, scenario, ids)
  if (helper) {
    helper.player = structuredClone(human.player)
    preparePlayer(helper.player, scenario.helper, ids)
    // A vez do jogador vem antes da do ajudante.
    helper.player.modifiers.celerity = 1
    helper.player.vigor = scenario.helper.vigor ?? helper.player.vigor
  }
  if (scenario.next) setupZones(state, scenario, ids)
  if (scenario.start) setupStart(state, scenario, ids)
  state.turnOrder = [
    human.id,
    ...state.turnOrder.filter((id) => id !== human.id),
  ]
  state.turn.memberId = human.id
  state.turn.actionPoints = 3
  state.eventDecks = ['urban', ...(scenario.next ? ['forest'] : [])].map(
    (zoneType) => ({
      zoneType,
      cards: scenario.event ? [ids.event] : [ids.combat, ids.combat],
      discard: [],
    })
  )
  return state
}

/** Inimigos parados: aguentam os ataques, erram e não têm desfecho. */
function calmEnemies({ combat }, health = 500) {
  const quiet = { text: '', steps: [] }
  Object.assign(combat.card, { goodOutcome: quiet, badOutcome: quiet })
  for (const enemy of combat.card.enemies) {
    enemy.abilities = []
    enemy.modifiers = Object.fromEntries(
      Object.keys(enemy.modifiers).map((name) => [name, 0])
    )
  }
  for (const enemy of combat.enemies) enemy.health = health
}

/** `api(caminho, corpo?)` devolve o JSON; `change(id, edita)` muda o save. */
async function createCampaign({ api, change, ids = BASE }, scenario) {
  if (ids === BASE && scenario.plain) {
    const peak = { channel: 75, curse: 50, shadow: 40 }[scenario.weapon]
    if (peak) scenario = { ...scenario, peak }
  }
  const { id } = await api('/parties', {
    name: 'FEAT-60 ' + scenario.key,
    characterName: 'Lia',
    playerClass:
      scenario.playerClass ?? (scenario.smith ? 'artificer' : 'warrior'),
    aiHelperCount: scenario.helper ? 1 : 0,
  })
  // Antes da sessão: ao abrir, o ajudante jogaria se fosse o primeiro.
  await change(id, (state) => prepareState(state, scenario, ids))
  await api(`/parties/${id}/session`, {})
  const act = (body) => api(`/parties/${id}/actions`, body)
  if (scenario.combat || scenario.event) {
    const started = await act({ type: 'startEvent' })
    let party = await act({
      type: 'revealEvent',
      encounterId: started.randomEventEncounter.id,
    })
    if (scenario.combat) {
      for (
        let decision = party.pendingCombatDecision;
        decision && decision.type !== 'turn';
        decision = party.pendingCombatDecision
      ) {
        const { id: decisionId, combatId } = decision
        party = await act(
          decision.type === 'roster'
            ? {
                type: 'confirmCombatRoster',
                combatId,
                decisionId,
                inviteeMemberIds: decision.candidateMemberIds,
              }
            : {
                type: 'confirmCombatOrder',
                combatId,
                decisionId,
                memberIds: decision.defaultMemberIds,
              }
        )
      }
      await change(id, (state) => {
        calmEnemies(state)
        return state
      })
      for (let i = 0; i < (scenario.cycles ?? 0); i++) {
        const { combat } = await api('/parties/' + id)
        await act({
          type: 'endCombatTurn',
          combatId: combat.id,
          turnId: combat.turn.id,
        })
      }
      await change(id, (state) => {
        calmEnemies(state, scenario.enemyHealth)
        if (scenario.playerClass) setupTargets(state.combat, scenario)
        state.members[0].player.health = scenario.health ?? 26
        if (scenario.allyHealth)
          state.members[1].player.health = scenario.allyHealth
        return state
      })
      for (let i = 0; i < (scenario.uses ?? 0); i++) {
        const { combat } = await api('/parties/' + id)
        const [{ abilityId, targetIds }] = combat.abilities
        await act({
          type: 'useAbility',
          combatId: combat.id,
          turnId: combat.turn.id,
          equipmentSlot: 'weapon',
          abilityId,
          targetId: targetIds[0],
        })
        await change(id, (state) => {
          state.combat.abilityUsage = []
          state.members[0].player.health = 26
          return state
        })
      }
      // Um ciclo inteiro: os inimigos agem e têm os modificadores refeitos.
      if (scenario.settle) {
        const { combat } = await api('/parties/' + id)
        await act({
          type: 'endCombatTurn',
          combatId: combat.id,
          turnId: combat.turn.id,
        })
      }
    }
  }
  if (
    ids === BASE &&
    [
      'naturalist',
      'gadgeteer',
      'abyssalist',
      'inquisitor',
      'spy',
      'diplomat',
      'trickster',
    ].includes(scenario.spec)
  )
    await change(id, (state) => prepareExamples(state, scenario.spec))
  const party = await api('/parties/' + id)
  const { effectiveModifiers } = party.members[0].player
  if (scenario.playerClass) {
    const player = party.members[0].player
    const peak = scenario.peak ?? 30
    assert.equal(player.peak, peak)
    if (peak === 30) assert.equal(player.maxHealth, scenario.maxHealth ?? 26)
    if (!scenario.settle) assert.equal(player.health, scenario.health ?? 26)
    assert.equal(player.vigor, scenario.vigor ?? peak)
    assert.equal(player.specializations[0].deckLockMet, !scenario.locked)
    if (scenario.miss) assert.equal(effectiveModifiers.accuracy, 0)
    if (['shadow-master', 'illusionist'].includes(scenario.spec))
      assert.equal(
        (party.combat ?? party.randomEventEncounter).escape.threshold,
        scenario.locked ? 10 : 7
      )
    if (scenario.weapon && !scenario.plain)
      assert(
        party.combat.abilities.some(
          (a) =>
            a.abilityId ===
            {
              lute: 'acorde-ressonante',
              dagger: 'golpe-rapido',
              needle: 'enxerto-vital',
            }[scenario.weapon]
        ),
        scenario.key
      )
  }
  for (const [modifier, value] of Object.entries(scenario.expected))
    assert.equal(
      effectiveModifiers[modifier],
      value,
      `${scenario.key}: ${modifier}`
    )
  return party
}

function prepareExamples(state, spec) {
  const p = state.members[0].player
  const hand = (id) => {
    p.hand = [id, id, id]
    p.handCopies = p.hand.map((cardId, i) => ({
      cardId,
      copyId: 'c' + (i + 1),
    }))
  }
  if (['naturalist', 'gadgeteer'].includes(spec)) {
    p.inventory = p.inventory.map((slot) =>
      slot.cardId === BASE.tool
        ? { ...slot, cardId: '123-123-123.ima-de-ferro-fundo' }
        : slot
    )
    const cards = [
      '123-123-123.prego-de-ferro',
      '123-123-123.lingote-de-prata',
      '123-123-123.prego-de-ferro',
    ]
    state.rewardDecks = [
      ...(state.rewardDecks ?? []).filter((d) => d.zoneType !== 'underground'),
      { zoneType: 'underground', cards },
    ]
  }
  if (spec === 'abyssalist') {
    p.equipment.weapon = BASE.dagger
    p.equipment.accessory = '123-123-123.astrolabio-da-duna-fixa'
    hand('base.sanity-basic')
  }
  if (spec === 'inquisitor') {
    state.combat.enemies[0].statuses = [
      {
        statusId: 'feat60-bonus',
        sourceCardId: BASE.combat,
        effectIndex: 0,
        text: 'Defesa +3',
        mark: 'buff',
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'defense', amount: 3 }],
          },
        ],
        duration: { kind: 'untilNextCombatEnd' },
        remaining: null,
      },
    ]
    state.combat.enemies[0].effectiveModifiers.defense = 3
  }
  if (['spy', 'diplomat', 'trickster'].includes(spec)) {
    if (spec === 'diplomat') hand('base.charisma-basic')
    state.eventDecks.find((d) => d.zoneType === 'urban').cards = [
      spec === 'diplomat' ? 'base.collapsed-bridge' : BASE.event,
      BASE.combat,
    ]
  }
  return state
}
async function main() {
  require('dotenv').config({ quiet: true })
  const { Client } = require('pg')
  const { randomUUID } = require('node:crypto')
  const base = process.env.FEAT60_API_URL ?? 'http://localhost:3333'
  const api = async (path, body) => {
    const response = await fetch(new URL(path, base), {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': randomUUID(),
      },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(30000),
    })
    const json = await response.json()
    if (!response.ok) throw new Error(path + ' ' + JSON.stringify(json))
    return json
  }
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  const change = async (id, edit) => {
    const { rows } = await db.query('select state from parties where id=$1', [
      id,
    ])
    if (!rows[0]) throw new Error('A API usa outro banco.')
    await db.query('update parties set state=$1 where id=$2', [
      edit(rows[0].state),
      id,
    ])
  }
  try {
    const keys = process.argv.slice(2)
    const selected =
      keys.length === 0
        ? SCENARIOS
        : keys.every((key) => Object.hasOwn(LOTS, key))
          ? [...new Set(keys)].flatMap((key) => LOTS[key])
          : SCENARIOS.filter((s) => keys.includes(s.key))
    assert(selected.length > 0, 'Chave de campanha desconhecida.')
    for (const scenario of selected) {
      const { id } = await createCampaign({ api, change }, scenario)
      console.log(
        JSON.stringify({ key: scenario.key, id, ...scenario.expected })
      )
    }
  } finally {
    await db.end()
  }
}

module.exports = { LOTS, SCENARIOS, createCampaign }
if (require.main === module)
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
