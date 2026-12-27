import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { beaconAt, readBeacon } from '../src/beacon.js'
import { pocket } from '../src/pocket.js'
import { finderWalk, makeFinder } from '../src/pocketFinder.js'
import { walkParty } from '../src/walkParty.js'

const spot = { x: 20, y: 12, z: 24, tag: 'camp' }
function walk(crafts = {}, beacon) {
  let data = JSON.stringify({ crafts, beacon })
  const storage = {
    getItem: () => data,
    setItem(key, value) {
      if (storage.full) throw Error('full')
      data = value
    },
  }
  const load = () => pocket(undefined, () => storage, null)
  const bag = load(), sent = [], s = { x: spot.x, z: spot.z, mode: 'walk' }
  const other = { ...spot, slot: 1, visit: {} }
  const group = {
    active: true, slot: 0, drops: new Map(), others: [other], nameOf: slot => 'Walker ' + slot,
    beacon(at) { sent.push(at); return true },
  }
  group.finder = finderWalk({ party: () => group, online: () => true, visit: () => other.visit })
  const finder = makeFinder({ s, bag, friends: () => group, level: () => spot.y })
  return { bag, load, s, sent, storage, group, other, finder }
}

test('one private mark survives a reload and uses the dial without a finder', () => {
  const { finder, s, sent, bag, load, group } = walk({ beacon: 1 })
  group.active = false
  assert.ok(finder.canMarkBeacon())
  assert.ok(finder.markBeacon('camp'))
  assert.deepEqual(load().beacon, spot)
  assert.ok(Object.isFrozen(bag.beacon))
  const [row] = finder.beacons()
  assert.equal(row.shared, false)
  assert.ok(finder.follow(row.id))
  s.x += 3
  s.z += 4
  assert.deepEqual(finder.list(), [])
  assert.deepEqual(finder.current(), { ...row, distance: 5 })
  assert.ok(finder.markBeacon('home'))
  assert.equal(finder.current(), null)
  assert.ok(!finder.follow(row.id))
  group.active = true
  assert.ok(!finder.shareBeacon())
  assert.deepEqual(sent, [])
  assert.ok(finder.clearBeacon())
  assert.equal(load().beacon, null)
})

test('invalid, unowned and impossible marks are ignored on input and load', () => {
  assert.deepEqual(walk({ beacon: 1 }, { ...spot, shared: true, slot: 2 }).bag.beacon, spot)
  assert.equal(walk({}, spot).bag.beacon, null)
  assert.ok(!walk().finder.markBeacon('camp'))
  for (const change of [{ x: 4500 }, { y: null }, { z: '7' }, { tag: 'quest' }]) {
    const value = { ...spot, ...change }
    assert.equal(walk({ beacon: 2 }, value).bag.beacon, null)
    assert.equal(readBeacon(JSON.stringify(value)), undefined)
  }
  const { finder, s } = walk({ beacon: 1 })
  for (const key of ['jump', 'target', 'seat', 'climb', 'ride', 'swimming', 'onShoulders']) {
    s[key] = true
    assert.ok(!finder.canMarkBeacon() && !finder.markBeacon('camp'))
    delete s[key]
  }
  assert.ok(!finder.markBeacon('quest'))
  s.mode = 'map'
  assert.ok(!finder.canMarkBeacon() && !finder.markBeacon('camp'))
})

test('sharing requires a deliberate choice beside the saved spot and a present friend', () => {
  const { finder, s, sent, storage, other, group, load } = walk({ beacon: 2 }, spot)
  assert.deepEqual(sent, [])
  s.x += 3
  assert.ok(!finder.shareBeacon())
  s.x -= 3
  for (const [target, key] of [[s, 'hid'], [other, 'hid'], [group, 'waiting']]) {
    target[key] = true
    assert.ok(!finder.canShareBeacon() && !finder.shareBeacon())
    delete target[key]
  }
  assert.ok(finder.shareBeacon())
  const [row] = finder.beacons()
  assert.ok(row.shared && finder.follow(row.id))
  assert.deepEqual(load().beacon, spot)
  storage.full = true
  assert.ok(!finder.markBeacon('home') && !finder.clearBeacon())
  assert.deepEqual(finder.current(), row)
  assert.deepEqual(sent, [spot])
  storage.full = false
  s.x += 30
  assert.ok(finder.unshareBeacon())
  assert.equal(finder.current().shared, false)
  s.x -= 30
  assert.ok(finder.shareBeacon() && finder.markBeacon('meet'))
  assert.deepEqual(sent, [spot, null, spot, null])
  assert.equal(finder.current(), null)
  assert.ok(finder.shareBeacon())
  group.finder.reset()
  assert.equal(finder.beacons()[0].shared, false)
})

test('an invitation never takes over the dial, leaks through hiding or follows a reused slot', () => {
  const { group, finder, other } = walk()
  const invite = () => group.finder.receiveBeacon(beaconAt(spot), 1)
  invite()
  const [row] = finder.beacons()
  assert.equal(row.name, 'Walker 1')
  assert.equal(finder.current(), null)
  assert.ok(finder.follow(row.id))
  assert.deepEqual(finder.current(), row)
  invite()
  assert.deepEqual(finder.current(), row)
  group.finder.receiveBeacon(beaconAt({ ...spot, tag: 'meet' }), 1)
  assert.equal(finder.current(), null)
  assert.ok(!finder.follow(row.id))
  const next = finder.beacons()[0].id
  assert.ok(finder.follow(next))
  other.hid = true
  assert.equal(finder.current(), null)
  assert.deepEqual(finder.beacons(), [])
  delete other.hid
  other.visit = {}
  assert.ok(!finder.follow(next))
  invite()
  assert.ok(finder.follow(finder.beacons()[0].id))
  group.finder.receiveBeacon(null, 1)
  assert.equal(finder.current(), null)
  invite()
  assert.ok(finder.follow(finder.beacons()[0].id))
  group.finder.reset()
  assert.equal(finder.current(), null)
  assert.deepEqual(finder.beacons(), [])
})

test('the diary follows a known feeding place, never a cat, only on this walk', () => {
  const name = 'Ryzhik'
  for (const diary of [1, 2]) {
    const { finder, bag, s } = walk({ diary })
    bag.catTrust.feed(name, 23, 28, 'daytime')
    assert.ok(!finder.followMeal(name))
    bag.petCat(name)
    assert.equal(finder.followMeal(name), diary === 2)
    if (diary === 1) continue
    const { id } = finder.current()
    assert.deepEqual(finder.current(), { id, kind: 'meal', name, x: 23, z: 28, distance: 5 })
    s.x += 3
    assert.equal(finder.current().distance, 4)
    bag.catTrust.feed(name, 50, 40, 'daytime')
    assert.equal(finder.current(), null)
    assert.ok(finder.followMeal(name))
    s.mode = 'map'
    assert.equal(finder.current(), null)
    assert.ok(!finder.followMeal(name))
    s.mode = 'walk'
    assert.equal(finder.current(), null)
  }
})

test('the host validates current feet and identity before relaying, with no replay for late joiners', t => {
  const peer = Object.assign(new EventEmitter(), { destroy() {} })
  const pose = { x: spot.x, y: spot.y, z: spot.z, yaw: 0, pitch: 0, crouch: 0, depth: 0,
    upper: false, roof: false, jumping: false, swimming: false, climbing: false }
  const received = []
  let pass
  const party = walkParty({
    makePeer: (_, invitation) => { pass = invitation; return peer },
    changed() {}, sample: () => pose, receive() {}, onBeacon: (at, slot) => received.push([at, slot]),
  })
  t.after(() => party.leave())
  party.start()
  peer.emit('open')
  function join() {
    const sent = [], link = Object.assign(new EventEmitter(), { serialization: 'raw', open: true, send: m => sent.push(m), close() {} })
    peer.emit('connection', link)
    link.emit('open')
    const send = m => link.emit('data', m)
    send('join ' + pass.key)
    send(JSON.stringify(pose))
    return { send, sent }
  }
  const a = join(), b = join()
  const mark = 'rally ' + JSON.stringify(spot)
  a.send('from 2 ' + mark)
  a.send('rally ' + JSON.stringify({ ...spot, x: 50 }))
  a.send('rally ' + JSON.stringify({ ...spot, y: 15 }))
  a.send(JSON.stringify({ ...pose, hid: true }))
  a.send(mark)
  a.send(JSON.stringify(pose))
  assert.deepEqual(received, [])
  a.send('rally ' + JSON.stringify({ ...spot, slot: 2, name: 'forged' }))
  assert.deepEqual(received, [[spot, 1]])
  assert.equal(b.sent.at(-1), 'from 1 ' + mark)
  assert.match(b.sent.at(-2), /^from 1 \{/)
  assert.ok(!a.sent.some(m => m.includes('rally')))
  assert.ok(!join().sent.some(m => m.includes('rally')))
  a.send('rally off')
  assert.equal(b.sent.at(-1), 'from 1 rally off')
  assert.deepEqual(received.at(-1), [null, 1])
  assert.ok(!party.beacon({ ...spot, x: 100 }))
  assert.ok(party.beacon(spot))
  assert.equal(a.sent.at(-1), mark)
  assert.ok(party.beacon(null))
  assert.equal(a.sent.at(-1), 'rally off')
})
