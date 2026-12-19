/* global require, process, console */
/* eslint-disable @typescript-eslint/no-require-imports */
// T-210. Somente na API com a cópia temporária do preparador.
const assert = require('node:assert/strict')
function api(path, method = 'GET', body, status = 200) {
  const raw = require('child_process').execFileSync(
    'curl.exe',
    [
      '-sS',
      '-w',
      '%{http_code}',
      '-X',
      method,
      ...(body
        ? ['-H', 'Content-Type: application/json', '--data-binary', '@-']
        : []),
      'http://localhost:3333' + path,
    ],
    { input: JSON.stringify(body), encoding: 'utf8', maxBuffer: 10000000 }
  )
  assert.equal(+raw.slice(-3), status, path + ' ' + raw.slice(0, 400))
  return raw.length > 3 ? JSON.parse(raw.slice(0, -3)) : null
}
const a = '/lab/content/abilities',
  c = '/lab/content/cards/',
  H = 'fixture.flame-cut',
  R = 'fixture.sword-only',
  E = 'fixture.shatter'

assert(api(a).items.some((x) => x.id === 'knight-rest'))
const list = (q) => api(a + '?' + q).items
const p = api(a + '?pageSize=25')
assert(p.total >= 3 && p.page === 1 && p.pageSize === 25)
assert.deepEqual(
  p.items,
  [...p.items].sort(
    (a, b) => a.name.localeCompare(b.name, 'pt-BR') || a.id.localeCompare(b.id)
  )
)
assert.equal(
  api(a + '?pageSize=30', 'GET', null, 400).error.details.fields[0].path,
  'pageSize'
)
assert.deepEqual(
  list('holder=enemy').map((x) => x.id),
  [E]
)
assert(list('inUse=false').every((x) => !x.usedByCount))
assert.deepEqual(
  list('q=flame').map((x) => x.id),
  [H]
)
for (const slot of ['weapon&fitTag=Espada', 'torso']) {
  const ids = list('fitHolder=player&fitSlot=' + slot).map((x) => x.id)
  assert(
    ids.includes(H) && !ids.includes(E) && ids.includes(R) === (slot != 'torso')
  )
}
console.log(
  'filters ok',
  api(a + '?fitHolder=player&fitSlot=armor', 'GET', null, 400).error.details
)
const h = api(a + '/' + H).ability,
  r = api(a + '/' + R).ability
for (const slot of ['armor', 'torso']) {
  const details = api(
    a + '/' + R,
    'PUT',
    {
      ...r,
      equipmentRestriction: { ...r.equipmentRestriction, slots: [slot] },
    },
    400
  ).error.details
  if (slot === 'armor')
    assert.equal(details.fields[0].path, 'equipmentRestriction.slots.0')
  else assert(details.usedBy.some((x) => x.cardId === 'fixture.blade-of-dusk'))
}
const denied = api(a + '/' + H, 'DELETE', null, 409).error
assert.equal(denied.code, 'CONTENT_IN_USE')
assert.equal(denied.details.usedBy.length, 2)
try {
  api(a + '/' + H, 'PUT', { ...h, power: 11 })
  for (const id of ['fixture.blade-of-dusk', 'fixture.gray-harbor']) {
    const card = api(c + id).card
    assert.equal(
      card.abilities?.find((x) => x.id === H)?.power ??
        card.blacksmith.enchantments.find((x) => x.abilityId === H).ability
          ?.power,
      11
    )
  }
} finally {
  api(a + '/' + H, 'PUT', h)
}
const path = c + 'fixture.arcane-wand',
  base = api(path).card
for (const key of [
  'id',
  'collectionId',
  'abilities',
  'imageUrl',
  'thumbnailUrl',
])
  delete base[key]
base.slug = 'arcane-wand'
const id = 'fixture.t210-' + Date.now()
assert.equal(api(a, 'POST', { ...h, id }, 201).status, 'draft')
try {
  for (const key of [E, id])
    assert.equal(
      api(path, 'PUT', { ...base, abilityIds: [key] }, 400).error.details
        .fields[0].path,
      'abilityIds.0'
    )
  api(a + '/' + id + '/publish', 'POST')
  api(path, 'PUT', { ...base, abilityIds: [id] })
  assert.equal(api('/catalog/cards/fixture.arcane-wand').abilities[0].id, id)
  api(path, 'PUT', base)
} finally {
  api(a + '/' + id, 'DELETE', null, 204)
}
console.log('editor ok')
require('dotenv').config({ quiet: true })
const db = new (require('pg').Client)({
  connectionString: process.env.DATABASE_URL,
})
async function play() {
  await db.connect()
  const config = '/lab/config'
  const { initialGold, enchantEffectThreshold } = api(config).values
  try {
    for (const knight of [true, false]) {
      if (!knight)
        api(config, 'PATCH', { initialGold: 100, enchantEffectThreshold: 0 })
      const { id } = api(
        '/parties',
        'POST',
        {
          name: knight ? 'T210 Knight' : 'T210 Smith',
          characterName: 'Lia',
          playerClass: 'warrior',
        },
        201
      )
      console.log(id)
      const path = '/parties/' + id
      const member = api(path + '/session', 'POST').members[0]
      const cardId = knight ? 'fixture.knight-staff' : 'fixture.short-sword'
      for (const key of knight ? [cardId] : [cardId, 'fixture.ember-shard'])
        api('/lab' + path + '/members/' + member.id + '/grants', 'POST', {
          type: 'card',
          cardId: key,
          quantity: 1,
        })
      const act = (b, status) => api(path + '/actions', 'POST', b, status)
      const equip = { type: 'prepare', operation: 'equip', cardId }
      if (knight) {
        assert.equal(act(equip, 409).error.details.reason, 'classRestricted')
        for (const deckLockMet of [false, true]) {
          const {
            rows: [{ state }],
          } = await db.query('select state from parties where id=$1', [id])
          state.members[0].player.specializations = [
            { playerClass: 'warrior', specializationId: 'knight', deckLockMet },
          ]
          await db.query('update parties set state=$1 where id=$2', [state, id])
          assert.equal(
            (deckLockMet
              ? api(path)
              : act(equip)
            ).members[0].player.usableAbilities.some(
              (x) => x.abilityId === 'knight-rest'
            ),
            deckLockMet
          )
        }
        console.log('knight ok')
      } else {
        const options =
          act(equip).members[0].player.blacksmith.blacksmith.equipment[0]
            .enchantOptions
        console.log(options)
        assert.deepEqual(
          options.map((x) => x.enchantmentId),
          ['flame-cut']
        )
        for (const [enchantmentId, reason] of [
          ['heal', 'enchantSlotUnavailable'],
          ['sword-only', 'enchantmentNotOffered'],
          ['flame-cut', null],
        ]) {
          const res = act(
            {
              type: 'visitBlacksmith',
              operations: [
                {
                  operation: 'enchant',
                  target: { location: 'equipment', slot: 'weapon' },
                  enchantmentId,
                },
              ],
            },
            reason ? 409 : 200
          )
          if (reason) assert.equal(res.error.details.reason, reason)
        }
        const player = api(path).members[0].player
        assert.equal(
          player.equipmentStates.weapon.enchantments[0].enchantment.abilityId,
          H
        )
        console.log('smith ok')
      }
    }
  } finally {
    api(config, 'PATCH', { initialGold, enchantEffectThreshold })
  }
}
play().finally(() => db.end())
