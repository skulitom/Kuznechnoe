import assert from 'node:assert/strict'
import test from 'node:test'
import { food, roomFor } from '../src/foodPlan.js'
import { handful } from '../src/foragePlan.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'

const source = '118541,11423', dest = '43046,2225'
const postmarks = {
  night: { id: 'alenka', source, dest },
  express: { id: 'buratino', source: dest, dest: source },
}
const parcel = { id: 'alenka', count: 2, source, ready: true, overnight: true }
function visit(extra = {}) {
  let row = JSON.stringify({ neural: true, issued: true, pack: true, postmarks,
    matched: true, railway: 3, bay: true, parcels: [parcel], ...extra })
  const storage = { writes: 0, getItem: () => row, setItem(_, value) {
    if (storage.full) throw Error('disk full')
    storage.writes++
    row = value
  } }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('choose one night parcel per day across reloads without using a bin or its express service', () => {
  const { load, storage } = visit({ parcels: [], food: { alenka: 2, buratino: 3 } })
  const bag = load()
  assert.ok(bag.deposit('alenka', source) && bag.deposit('buratino', dest))
  assert.deepEqual(bag.luggage, [])
  assert.equal(bag.pullLuggage('alenka'), false)
  bag.nextDay()
  const next = load()
  assert.deepEqual(next.luggage.map(p => p.id), ['alenka', 'buratino'])
  next.luggage[1].count = 999
  const writes = storage.writes
  assert.ok(next.pullLuggage('buratino'))
  assert.equal(storage.writes, writes + 1)
  const morning = load()
  assert.equal(morning.portions('buratino'), 3)
  assert.ok(morning.luggageUsed && morning.knows('bag-pull'))
  assert.equal(morning.pullLuggage('alenka'), false)
  assert.equal(morning.collect(source, 'buratino'), false)
  assert.deepEqual(morning.postmarks, postmarks)
  assert.ok(!morning.freight && !morning.receipt && !morning.expressUsed)
  morning.nextDay()
  const later = load()
  assert.ok(!later.luggageUsed && later.knows('bag-pull'))
  assert.ok(later.pullLuggage('alenka'))
  assert.equal(later.portions('alenka'), 2)
  assert.equal(later.parcel, null)
})

test('the tag is personal even with shared bin access and needs a worn pack and chip', () => {
  play('tuesday', '123abc123abc')
  const host = visit().load(), guest = visit({ issued: false }).load()
  assert.ok(host.pullLuggage('alenka'))
  assert.ok(!guest.luggageUsed && !guest.pullLuggage('alenka'))
  assert.ok(guest.togglePack() && !guest.pullLuggage('alenka', true))
  assert.ok(guest.togglePack() && guest.clip('ear', null))
  assert.equal(guest.pullLuggage('alenka', true), false)
  assert.ok(guest.clip('ear', 'token') && guest.pullLuggage('alenka', true))
  for (const change of [{ pack: false }, { bay: false }, { railway: 2 }, { postmarks: {} }]) {
    const other = visit(change).load()
    assert.ok(!other.pullLuggage('alenka', true) && !other.luggageUsed && !other.knows('bag-pull'))
  }
  const other = visit().load()
  play('explore')
  assert.equal(other.pullLuggage('alenka', true), false)
})

test('express, undelivered, unknown and borrowed stacks cannot be pulled', () => {
  const { load } = visit({ parcels: [], food: { alenka: 1, buratino: 3 } })
  const sent = load()
  assert.ok(sent.deposit('alenka', source) && sent.expedite())
  assert.ok(sent.deposit('buratino', source))
  sent.nextDay()
  const arrived = load()
  assert.deepEqual(arrived.luggage.map(p => p.id), ['buratino'])
  assert.ok(!arrived.pullLuggage('alenka') && arrived.pullLuggage('buratino'))
  assert.ok(arrived.collect(dest, 'alenka'))
  assert.equal(load().parcel, null)
  for (const row of [{ ready: false }, { overnight: false }, { overnight: undefined }, { overnight: 1 }]) {
    const bag = visit({ parcels: [{ ...parcel, ...row }] }).load()
    assert.deepEqual(bag.luggage, [])
    assert.ok(!bag.pullLuggage('alenka') && !bag.luggageUsed && bag.parcel)
  }
  const bag = visit().load()
  assert.ok(!bag.pullLuggage() && !bag.pullLuggage('unknown'))
  bag.borrow('alenka')
  assert.ok(!bag.pullLuggage('alenka') && !bag.luggageUsed)
})

test('a full grocery stack waits, with the held ride and the opportunity to pull intact', () => {
  const freight = { id: 'buratino', source: dest }
  const { load } = visit({ freight, expressUsed: true })
  const bag = load()
  bag.buyFood('buratino', food('buratino').portions * (roomFor - 1))
  bag.buyFood('alenka', 3)
  assert.equal(bag.pullLuggage('alenka'), false)
  assert.ok(!bag.luggageUsed && !bag.knows('bag-pull'))
  assert.equal(bag.portions('alenka'), 3)
  bag.eatFood('alenka')
  assert.ok(bag.pullLuggage('alenka'))
  assert.equal(load().portions('alenka'), 4)
  assert.deepEqual(load().freight, freight)
  assert.ok(load().expressUsed)
})

test('a failed write restores loose finds, the parcel, the daily use and any previous knowledge', () => {
  for (const known of [false, true]) {
    const { load, storage } = visit({ parcels: [{ ...parcel, id: 'berries' }], learned: known ? ['bag-pull'] : [] })
    const bag = load(), s = { berries: handful.berries - 1 }
    assert.equal(bag.pullLuggage('berries'), false)
    bag.bindForage(s)
    assert.equal(bag.pullLuggage('berries'), false)
    s.berries--
    storage.full = true
    assert.equal(bag.pullLuggage('berries'), false)
    assert.equal(s.berries, handful.berries - 2)
    assert.equal(bag.knows('bag-pull'), known)
    assert.ok(!bag.luggageUsed && bag.parcel && load().parcel)
    storage.full = false
    assert.ok(bag.pullLuggage('berries'))
    assert.equal(load().stackSize('berries'), handful.berries)
  }
})
