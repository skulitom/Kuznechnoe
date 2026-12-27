import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldNotes, discoveryList, savedDiscoveries } from '../src/fieldNotes.js'
import { roomFor } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { threadParts } from '../src/partDays.js'
import { pocket } from '../src/pocket.js'
import { storyClock } from '../src/storyClock.js'
import { collectToken } from './tokenFixture.mjs'

function save(data = {}) {
  let raw = JSON.stringify(data)
  const db = { getItem: () => raw, setItem: (_, text) => { raw = text } }
  const read = () => pocket(undefined, () => db, null)
  return { read, fail: () => { db.setItem = () => { throw Error('quota') } } }
}

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('a sleeping town adds one packet at a time, a missed one waits and a torn edge survives', () => {
  const time = storyClock({ localStorage: new Map() })
  const { read } = save()
  const first = read()
  assert.deepEqual(threadParts, ['rezistory', 'tranzistor', 'ferrit'])
  for (const id of threadParts) {
    assert.equal(first.takeThread(id, time.day), false)
    assert.deepEqual(fieldNotes({}, first, id), [])
  }
  first.observeDate(time.day)
  first.nextDay()
  time.dawn(false)
  const second = read()
  assert.ok(!second.takeThread('tranzistor', time.day))
  assert.ok(!second.takeThread('ferrit', time.day))
  assert.ok(second.takeThread('rezistory', time.day))
  assert.ok(!second.noticedRepeat && !second.fitWatch('rezistory'))
  assert.ok(second.observeDate(time.day) && second.fitWatch('rezistory'))
  assert.equal(second.portions('rezistory'), 0)
  assert.equal(read().watchTier, 1)
  assert.ok(!read().takeThread('rezistory', time.day))
  time.dawn(false)
  second.nextDay()
  assert.ok(!read().takeThread('ferrit', time.day))
  for (let i = 0; i < 3; i++) {
    time.dawn(false)
    second.nextDay()
  }
  const late = read()
  assert.ok(late.takeThread('ferrit', time.day))
  assert.ok(late.takeThread('tranzistor', time.day))
  assert.ok(late.fitWatch('tranzistor'))
  assert.equal(late.portions('ferrit'), 1)
  assert.equal(late.threadMask, 7)
  assert.deepEqual(discoveryList({}, late), [])
  late.nextDay()
  const again = read()
  assert.equal(again.portions('ferrit'), 0)
  assert.ok(!again.takeThread('ferrit', 9))
  assert.equal(again.watchGrade, 2)
  assert.ok(collectToken(again) && again.installChip())
  const loops = discoveryList({}, again).flatMap(p => p.notes.map(n => n.id)).filter(id => id.startsWith('loop-'))
  assert.equal(loops.length, 3)
  assert.ok(again.syncNotes(loops))
  assert.deepEqual(savedDiscoveries(read().archive).map(row => row.id), ['token', ...threadParts])
})

test('the shared date never spends another walker’s packet', () => {
  const a = save(), b = save()
  for (const id of threadParts) {
    assert.ok(a.read().takeThread(id, 4))
    assert.ok(!a.read().takeThread(id, 4))
    assert.equal(b.read().portions(id), 0)
    assert.ok(b.read().takeThread(id, 4))
    assert.equal(a.read().portions(id), 1)
  }
  assert.equal(a.read().threadMask, b.read().threadMask)
})

test('malformed data, a full bag, a failed save and Explore leave the line alone', () => {
  for (const bad of [true, -1, '3', 3.5, 8, null]) {
    const bag = save({ threadMask: bad }).read()
    assert.equal(bag.threadMask, 0)
    assert.ok(!bag.takeThread('rezistory', bad === 8 ? 1000000 : bad))
    assert.ok(!bag.takeThread('arbitrary', 9))
  }
  const full = save({ food: { lampa: roomFor } }).read()
  assert.ok(!full.takeThread('rezistory', 3))
  assert.equal(full.threadMask, 0)
  const db = save({ noticedRepeat: true, food: { rezistory: 2 } })
  const bag = db.read()
  db.fail()
  assert.ok(!bag.takeThread('rezistory', 3))
  assert.ok(!bag.fitWatch('rezistory'))
  assert.equal(bag.threadMask, 0)
  assert.equal(bag.watchGrade, 0)
  assert.equal(bag.portions('rezistory'), 2)
  play('explore')
  const visitor = save({ threadMask: 7 }).read()
  assert.equal(visitor.threadMask, 0)
  assert.ok(!visitor.takeThread('rezistory', 20))
})
