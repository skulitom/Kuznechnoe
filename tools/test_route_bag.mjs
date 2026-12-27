import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { cleanupBonus, cleanupGoal, pocket, recyclingRate, stampPrice } from '../src/pocket.js'
import { summitPlay } from '../src/summits.js'
import { topOf } from '../src/summitPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(seed = {}) {
  let row = JSON.stringify({ neural: true, issued: true, ...seed }), writes = 0
  const store = {
    getItem: () => row,
    setItem(key, value) {
      if (store.full) throw new Error('Storage full')
      row = value
      writes++
    },
  }
  return { store, load: () => pocket(undefined, () => store, null), writes: () => writes }
}

test('only a stack dispatched by dawn earns a receipt, even when mixed with early deliveries', () => {
  const { load } = visit({ food: { alenka: 2, buratino: 3 } })
  const bag = load()
  assert.ok(bag.deposit('alenka', 'a') && bag.collect('a'))
  assert.equal(bag.receipt, false)
  assert.ok(bag.deposit('alenka', 'b') && bag.expedite())
  assert.ok(bag.deposit('buratino', 'c', 1))
  load().nextDay()
  load().nextDay()
  const later = load()
  assert.ok(later.collect('c', 'alenka'))
  assert.equal(later.delivered, true)
  assert.equal(later.receipt, false)
  assert.equal(later.collect('c', 'buratino'), false)
  assert.equal(load().receipt, false)
  assert.ok(later.collect('b', 'buratino'))
  assert.equal(later.receipt, true)
  assert.equal(later.collect('a', 'buratino'), false)
  load().nextDay()
  assert.equal(load().receipt, true)
})

test('legacy deliveries keep their contents without guessing how they arrived', () => {
  const parcel = { id: 'alenka', count: 1, source: 'a', ready: true }
  const old = visit({ delivered: true, parcel }).load()
  old.nextDay()
  assert.ok(old.collect('b'))
  assert.equal(old.portions('alenka'), 1)
  assert.equal(old.receipt, false)
  const { load } = visit({ parcel: { ...parcel, ready: false } })
  load().nextDay()
  const bag = load()
  assert.deepEqual(bag.parcels, [parcel])
  assert.ok(bag.collect('b'))
  assert.equal(load().receipt, true)
  const malformed = visit({ receipt: 'true', parcels: [{ ...parcel, overnight: 1 }] }).load()
  assert.ok(malformed.collect('b'))
  assert.equal(malformed.receipt, false)
  const pending = visit({ parcels: [{ ...parcel, ready: false, overnight: true }] }).load()
  assert.ok(pending.expedite() && pending.collect('b'))
  assert.equal(pending.receipt, false)
})

test('failed writes roll back the receipt, stack, stamp and balance together with their transfers', () => {
  const { load, store, writes } = visit({ food: { alenka: 3 }, signed: ['school'], currency: 2, roubles: stampPrice + 5 })
  const bag = load()
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay()
  store.full = true
  const before = writes()
  assert.equal(bag.collect('b'), false)
  assert.equal(bag.receipt, false)
  assert.equal(bag.stampTop('school', true), false)
  assert.deepEqual(bag.state(), load().state())
  assert.equal(writes(), before)
  store.full = false
  assert.ok(bag.collect('b'))
  assert.ok(load().receipt)
  assert.ok(bag.stampTop('school', true))
  assert.equal(load().roubles, 5)
  assert.deepEqual(load().stamped, ['school'])
  assert.equal(writes(), before + 2)
})

test('a daily cleanup earns one stamp, charged once per signed summit across dawn', () => {
  const { load, writes } = visit({ signed: ['school', 'pit'] })
  const bag = load()
  assert.equal(stampPrice, 2500)
  assert.equal(cleanupBonus, stampPrice)
  bag.recycle(cleanupGoal - 1)
  assert.equal(bag.stampTop('pit', true), false)
  assert.equal(bag.recycle(1), recyclingRate + cleanupBonus)
  const before = writes()
  bag.signedTops.push('cliff')
  for (const id of ['cliff', '', 'unknown', undefined]) assert.equal(bag.stampTop(id, true), false)
  for (const locked of [false, 1, 'true', undefined]) assert.equal(bag.stampTop('pit', locked), false)
  assert.equal(writes(), before)
  assert.ok(bag.stampTop('pit', true))
  bag.stamped.length = 0
  assert.equal(bag.stampTop('pit', true), false)
  assert.equal(bag.roubles, cleanupGoal * recyclingRate)
  bag.nextDay()
  const later = load()
  assert.equal(later.stampTop('pit', true), false)
  assert.equal(later.stampTop('school', true), false)
  assert.equal(later.recycle(cleanupGoal), cleanupGoal * recyclingRate + cleanupBonus)
  assert.ok(later.stampTop('school', true))
  assert.deepEqual(load().stamped, ['school', 'pit'])
  assert.equal(load().roubles, 2 * cleanupGoal * recyclingRate)
})

test('the crew can share a notebook and activated bins while each signs and pays separately', () => {
  play('tuesday', '123456abcdef')
  const lead = visit({ currency: 2, roubles: stampPrice }), guest = visit({ currency: 2, roubles: stampPrice, issued: false })
  const a = lead.load(), b = guest.load()
  const { x, z } = topOf('pit'), s = { mode: 'walk', x, z: z + 1, season: 1, timeOfDay: 'morning', weather: 'clear' }
  const player = { surface: () => 0 }
  const visitor = summitPlay({ bag: b, s, player, guest: () => true })
  const host = summitPlay({ bag: a, s, player, send: visitor.receive })
  assert.ok(host.sign('pit'))
  assert.equal(visitor.entries('pit').length, 1)
  assert.ok(a.stampTop('pit', true))
  b.sign('pit', host.news()[0])
  b.sign('cliff', a.signatures[0])
  assert.deepEqual(b.signedTops, [])
  assert.equal(b.stampTop('pit', true, true), false)
  assert.ok(visitor.sign('pit'))
  assert.equal(b.stampTop('pit', true, 1), false)
  assert.equal(b.roubles, stampPrice)
  assert.deepEqual(b.stamped, [])
  assert.ok(b.stampTop('pit', true, true))
  assert.deepEqual(guest.load().stamped, ['pit'])
  assert.equal(guest.load().roubles, 0)
  assert.equal(lead.load().roubles, 0)
})

test('only known personal signatures can keep stamps and only an installed chip enables them', () => {
  const data = { signed: ['pit', 'unknown'], stamped: ['west', 'pit', 'pit', 'unknown'], currency: 2, roubles: stampPrice, receipt: true }
  assert.deepEqual(visit(data).load().stamped, ['pit'])
  for (const mode of ['tuesday', 'explore']) {
    play(mode)
    const bag = visit({ ...data, neural: mode === 'explore' }).load()
    assert.deepEqual(bag.stamped, [])
    assert.equal(bag.stampTop('pit', true, true), false)
    assert.equal(bag.receipt, false)
  }
})
