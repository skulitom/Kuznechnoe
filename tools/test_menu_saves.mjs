import assert from 'node:assert/strict'
import test from 'node:test'
import { discoveryLog, recordCrew } from '../src/crewSave.js'
import { crew, game, ownKey, play } from '../src/gameMode.js'
import { menuSaves, rememberPlayed } from '../src/menuSaves.js'
import { previousDiscoveries, questMask } from '../src/questTracker.js'
import { storyClock } from '../src/storyClock.js'

const prefix = 'kuznechnoe.tuesday.v2.'
const solo = '001122334455', host = 'fedcba987654', visitor = '112233445566'
function browser() {
  const rows = new Map()
  return { rows, localStorage: {
    getItem: key => rows.get(key) ?? null,
    setItem: (key, value) => rows.set(key, String(value)),
  } }
}
test.afterEach(() => play('explore'))

test('the list reads local watches in recency order without changing the active slot or storage', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  const b = browser()
  play('tuesday', solo)
  storyClock(b).set('evening')
  recordCrew(4, false, b)
  discoveryLog(questMask, b).add(8)
  t.mock.timers.tick(100)
  play('tuesday', host)
  storyClock(b).dawn()
  recordCrew(32, true, b)
  t.mock.timers.tick(100)
  play('tuesday')
  storyClock(b).set('night')
  assert.ok(rememberPlayed(b))
  t.mock.timers.tick(100)
  play('tuesday', solo)
  assert.ok(rememberPlayed(b))
  play('tuesday', visitor)
  storyClock(b).set('daytime')
  discoveryLog(questMask, b).add(2)
  assert.equal(rememberPlayed(b), false)
  const before = new Map(b.rows)
  const expected = [
    { id: solo, at: 1300, day: 1, time: '17:00', together: false, bits: 12 },
    { id: '', at: 1200, day: 1, time: '21:00', together: false, bits: 0 },
    { id: host, at: 1100, day: 2, time: '06:00', together: true, bits: 32 },
  ]
  let writes = 0
  b.localStorage.setItem = () => writes++
  assert.deepEqual(menuSaves(b), expected)
  assert.equal(game, 'tuesday')
  assert.equal(crew, visitor)
  play('explore')
  assert.equal(rememberPlayed(b), false)
  assert.deepEqual(menuSaves(b), expected)
  assert.equal(ownKey('watch.v1'), 'kuznechnoe.watch.v1')
  assert.equal(writes, 0)
  assert.deepEqual(b.rows, before)
})

test('a clock correction does not demote a just-saved story or stop a later save', t => {
  let now = 1000
  t.mock.method(Date, 'now', () => now)
  for (const id of ['', solo, host]) {
    const b = browser()
    play('tuesday', visitor)
    now = 2000
    assert.ok(recordCrew(0, false, b))
    play('tuesday', id)
    storyClock(b).dawn()
    now = 3000
    if (id) assert.ok(recordCrew(0, id === host, b))
    else assert.ok(rememberPlayed(b))
    for (const [time, expected] of [[1000, 3000], [4000, 4000]]) {
      now = time
      if (id) assert.ok(recordCrew(1, id === host, b))
      else assert.ok(rememberPlayed(b))
      assert.deepEqual(menuSaves(b).map(r => [r.id, r.at]), [[id, expected], [visitor, 2000]])
    }
  }
})

test('original saves predating the clock can come from a real bag, town change or discovery', () => {
  for (const [key, value, bits = 0] of [
    ['pocket.v1', { steps: 12 }], ['pocket.v1', { food: { alenka: 2 } }],
    ['pocket.v1', { notes: { devices: ['pogoda'] } }],
    ['pocket.v1', { kerchief: { met: true } }], ['pocket.v1', { visits: { met: true } }],
    ['town.v1', { doors: '00000100' }],
    ['town.v1', { items: [JSON.stringify({ x: 1250, z: 200, y: 5 })] }],
    ['discoveries.v1', 1, previousDiscoveries(1)], ['discoveries.v2', 1, 1],
  ]) {
    const b = browser()
    b.rows.set(prefix + key, JSON.stringify(value))
    assert.deepEqual(menuSaves(b), [{ id: '', at: 0, day: 1, time: '06:00', together: false, bits }])
  }
})

test('a preference, an untouched bag, a visit or a corrupt record alone cannot create a save', () => {
  const b = browser()
  for (const [key, value] of [
    ['sky', 'clear'], ['played.v1', '20'], ['watch.v1', '3 2700'], ['groups.v1', '{'],
    ['discoveries.v2', '0'], ['town.v1', '{"doors":"00000","items":[]}'],
    ['pocket.v1', '{"steps":0,"slots":{"lens":"1"},"neural":false}'],
    ['crew.' + visitor + '.watch.v1', '3 200'],
  ]) b.rows.set(prefix + key, value)
  b.rows.set('kuznechnoe.pocket.v1', '{"steps":543}')
  assert.deepEqual(menuSaves(b), [])
  b.rows.set(prefix + 'pocket.v1', '{"food":{"nonsense":2},"pack":"yes","steps":-1}')
  b.rows.set(prefix + 'town.v1', '{"items":["invalid"]}')
  b.rows.set(prefix + 'discoveries.v2', String(questMask + 1))
  assert.deepEqual(menuSaves(b), [])
})

test('only the latest valid host entry is shown, with no text copied from damaged metadata', () => {
  const b = browser(), row = { id: host, at: 5, together: true, bits: 4, revision: 2 }
  b.rows.set(prefix + 'groups.v1', JSON.stringify([
    null, { ...row, id: '<script>' }, { ...row, id: visitor, guest: true },
    { ...row, id: solo, together: 'yes' }, { ...row, id: solo, at: Infinity },
    { ...row, name: '<script>' }, { ...row, at: 3, together: false }, { ...row, at: 7, bits: -1 },
  ]))
  b.rows.set(prefix + 'crew.' + host + '.watch.v1', '1 <b>')
  assert.deepEqual(menuSaves(b), [{ id: host, at: 5, day: 1, time: '06:00', together: true, bits: 4 }])
})

test('blocked local storage leaves an empty list and playing without a timestamp still works', () => {
  const b = { get localStorage() { throw new Error('blocked') } }
  play('tuesday')
  assert.deepEqual(menuSaves(b), [])
  assert.equal(rememberPlayed(b), false)
})
