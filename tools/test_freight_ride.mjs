import assert from 'node:assert/strict'
import test from 'node:test'
import { pocket } from '../src/pocket.js'
import { binKey, collectionNote } from '../src/collection.js'
import { boardFreight, collectParcel, freightStop, freightPaper } from '../src/freightRide.js'
import { play } from '../src/gameMode.js'

const a = { i: 7, x: 1185.41, z: 114.23, y: .75, r: .32 }
const b = { i: 15, x: 430.46, z: 22.25, y: .75, r: .32 }
const from = binKey(a), dest = binKey(b)
const s = { x: 430, z: 22, mode: 'walk', neural: true, overnight: { gear: true, limit: 1 } }
const player = { start: () => ({}), surface: () => 0, stand: () => ({}),
  waterAt: () => false, wallAt: () => false, blockedAt: () => false }
const postmarks = { night: { id: 'alenka', source: from, dest }, express: { id: 'buratino', source: dest, dest: from } }
function file(extra = {}) {
  let data = JSON.stringify({ issued: true, neural: true, receipt: true, postmarks,
    matched: true, railway: 3, bay: true, food: { alenka: 2, buratino: 1 }, ...extra })
  const storage = { getItem: () => data, setItem(_, value) {
    if (storage.full) throw Error('disk full')
    data = value
  } }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('only a collected overnight parcel with the luggage tag earns a ride, never a recall or an express delivery', () => {
  for (const tag of [false, true]) {
    const { load } = file({ bay: tag })
    let bag = load()
    assert.ok(bag.deposit('alenka', from) && bag.collect(from, 'alenka'))
    assert.ok(!bag.freight)
    assert.ok(bag.deposit('buratino', from) && bag.expedite() && bag.collect(dest, 'buratino'))
    assert.ok(!bag.freight)
    assert.ok(bag.deposit('alenka', from))
    bag.nextDay()
    bag = load()
    assert.ok(!bag.freight && !bag.collect(from, 'alenka'))
    assert.ok(bag.collect(dest, 'alenka'))
    assert.equal(bag.portions('alenka'), 2)
    assert.deepEqual(load().freight, tag ? { id: 'alenka', source: from } : undefined)
  }
})

test('a saved box stays personal, survives dawn and another shipment, then returns once to its original opening', () => {
  const { load, storage } = file()
  let bag = load()
  const peer = file().load()
  assert.ok(bag.deposit('alenka', from) && bag.deposit('buratino', dest))
  bag.nextDay()
  storage.full = true
  assert.ok(!bag.collect(dest, 'alenka') && !bag.freight)
  storage.full = false
  assert.ok(bag.collect(dest, 'alenka') && bag.collect(from, 'buratino'))
  assert.deepEqual(bag.freight, { id: 'alenka', source: from })
  bag.freight.source = dest
  bag.nextDay()
  bag = load()
  assert.equal(freightStop(s, bag, [b, a]), a)
  assert.match(collectionNote(s, bag, () => '', () => '755 m', [b, a]), /008.*755 m/)
  assert.ok(!freightPaper(s, peer, [a, b]) && !peer.useFreight(from))
  const ride = (who = player) => boardFreight(s, bag, [a, b], who, [])
  assert.ok(!bag.useFreight(dest))
  assert.ok(boardFreight({ ...s, x: a.x, z: a.z }, bag, [a], player, []).error)
  assert.ok(boardFreight(s, bag, [a], player, [], 'blocked').error)
  assert.ok(ride({ start: () => ({ error: 'busy' }) }).error)
  assert.ok(bag.clip('ear', null))
  assert.ok(ride().error && !bag.useFreight(from))
  assert.ok(bag.clip('ear', 'token'))
  storage.full = true
  assert.ok(ride().error && !bag.knows('freight') && load().freight)
  storage.full = false
  const { at, source } = ride()
  assert.equal(source, from)
  assert.ok(Math.hypot(a.x - at.x, a.z - at.z) < 2)
  assert.ok(!load().freight && load().knows('freight') && ride().error)
})

test('simultaneous freight passengers leave room for one another, including a friend still moving on screen', () => {
  const riders = [0, 1, 2, 3].map(slot => ({ x: s.x + slot, z: s.z, slot }))
  function arrive(p, party) {
    const { load } = file({ freight: { id: 'alenka', source: from } })
    const bag = load()
    const ride = boardFreight({ ...s, ...p }, bag, [a, b], player, party.filter(q => p.slot !== q.slot), null, p.slot)
    assert.ok(ride.at && !load().freight)
    return ride.at
  }
  function separate(places) {
    for (const [i, p] of places.entries()) for (const q of places.slice(i + 1))
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 1)
  }
  const first = riders.map(p => arrive(p, riders))
  separate(first)
  // Just outside the two-metre boarding limit, a rider can still
  // be standing in the way of the first arrival at the lid.
  for (const slot of [0, 1]) {
    const party = riders.slice(0, 2)
    party[slot] = { slot, x: a.x, z: a.z + 2.2 }
    separate(party.map(p => arrive(p, party)))
  }
  // Rounding the first rider's position to the network grid puts
  // them just inside the two-metre circle on the other screen.
  const edge = { slot: 0, x: a.x + 1.028272, z: a.z + 1.715418 }
  const seen = { slot: 0, x: a.x + 1.028, z: a.z + 1.715 }
  assert.ok(Math.hypot(edge.x - a.x, edge.z - a.z) > 2)
  assert.ok(Math.hypot(seen.x - a.x, seen.z - a.z) < 2)
  separate([arrive(edge, [edge, riders[1]]), arrive(riders[1], [seen, riders[1]])])
  // The third player walks to the first player's usual spot. The other
  // three board before any of their arrivals make it to another screen.
  for (const position of [first[0], { told: first[0] }]) {
    const party = riders.map(p => p.slot === 2 ? { ...p, ...position } : p)
    separate(party.map(p => p.slot === 2 ? first[0] : arrive(p, party)))
  }
})

test('coordinates alone cannot create a route, and Explore never has a return label', () => {
  const freight = { id: 'alenka', source: from }
  for (const extra of [{ bay: false }, { railway: 2 }, { matched: false }, { postmarks: {} },
    { freight: { id: 'unknown', source: from } }, { freight: { id: 'alenka', source: '12,34' } }]) {
    const bag = file({ freight, ...extra }).load()
    assert.equal(freightPaper(s, bag, [a]), '')
    assert.ok(boardFreight(s, bag, [a], player, []).error)
  }
  const bag = file({ freight }).load()
  play('explore')
  assert.equal(freightPaper(s, bag, [a]), '')
  assert.ok(boardFreight(s, bag, [a], player, []).error)
})

test('a vanished opening is replaced by the next valid night delivery, in one retryable save', () => {
  const old = { id: 'buratino', source: '12,34' }
  const { load, storage } = file({ freight: old })
  const bag = load(), bins = [b, a]
  const collect = () => collectParcel(bag, dest, 'alenka', true, bins)
  assert.ok(bag.deposit('alenka', from))
  bag.nextDay()
  assert.equal(freightStop(s, bag, bins), undefined)
  storage.full = true
  assert.equal(collect(), false)
  assert.deepEqual(bag.freight, old)
  assert.deepEqual(load().freight, old)
  assert.equal(bag.portions('alenka'), 0)
  assert.ok(bag.parcel.ready)
  storage.full = false
  assert.ok(collect())
  assert.equal(collect(), false)
  const restored = load()
  assert.equal(restored.portions('alenka'), 2)
  assert.deepEqual(restored.freight, { id: 'alenka', source: from })
  assert.equal(freightStop(s, restored, bins), a)
  assert.ok(boardFreight(s, restored, bins, player, []).at)
  assert.ok(boardFreight(s, load(), bins, player, []).error)
})

test('a usable tag stays put and a missing list or defunct sender cannot reissue a tag', () => {
  const old = { id: 'buratino', source: '12,34' }
  for (const bins of [undefined, [], [a], [b], [a, b, { x: .12, z: .34 }]]) {
    const { load } = file({ freight: old })
    const bag = load()
    assert.ok(bag.deposit('alenka', from))
    bag.nextDay()
    assert.ok(collectParcel(bag, dest, 'alenka', true, bins))
    assert.equal(load().portions('alenka'), 2)
    assert.deepEqual(load().freight, old)
  }
  const { load } = file(), bag = load()
  assert.ok(bag.deposit('alenka', old.source))
  bag.nextDay()
  assert.ok(collectParcel(bag, dest, 'alenka', true, [a, b]))
  assert.equal(load().freight, undefined)
})

test('a recall or express parcel cannot reissue a missing freight address', () => {
  const old = { id: 'alenka', source: '12,34' }
  const { load } = file({ freight: old }), bag = load()
  assert.ok(bag.deposit('alenka', from))
  assert.ok(collectParcel(bag, from, 'alenka', true, [a, b]))
  assert.deepEqual(load().freight, old)
  assert.ok(bag.deposit('alenka', from) && bag.expedite())
  bag.nextDay()
  assert.ok(collectParcel(bag, dest, 'alenka', true, [a, b]))
  assert.deepEqual(load().freight, old)
})
