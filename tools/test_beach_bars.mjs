// Granite seats and pull-up bars on Okunevka beach.
import test from 'node:test'
import assert from 'node:assert/strict'
import { dice } from '../src/synth.js'
import { readHeights, readTown } from './townData.mjs'
import { handWatch } from '../src/handAudio.js'
import { nearSlab, slabs, slabSeats } from '../src/beachStone.js'
import { sampler } from '../src/paving.js'
import { beachClearing } from '../src/shoreAccess.js'
import { waterField } from '../src/swimming.js'
import { footpaths } from '../src/footpaths.js'
import { roadIndex } from '../src/roads.js'
import { kinds, plantPatches } from '../src/wildPlants.js'
import { everyPatch } from './everyPatch.mjs'
import { eyeHeight, walker } from '../src/walk.js'
import { position, readPosition } from '../src/walkParty.js'
import { advancePull, barPoint, barPost, barRows, beachBar, hangDrop, handsOnBar, pullHeight, pullTime, startPull } from '../src/pullUpBar.js'

const town = readTown()
const H = sampler(readHeights())
const wet = waterField(town.lakes)
const [low, high] = beachBar.rails
const middle = ({ from, to }) => (from + to) / 2
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const still = (p, seconds, ...rest) => { for (let t = 0; t < seconds; t += 1 / 60) p.step(1 / 60, 0, 0, false, undefined, false, ...rest) }

// Stand on one side of a bar and look at it.
function under(rail, side = 1, options = {}) {
  const s = { mode: 'walk', season: 1, pitch: 0, yaw: 0, ...options }
  const p = walker(town, s, true, H, H)
  const [x, z] = barPoint(middle(rail)), [X, Z] = barPoint(middle(rail), .7 * side)
  Object.assign(s, { x: X, z: Z, yaw: Math.atan2(X - x, Z - z) })
  assert.ok(!p.start(X, Z, 0).error)
  return { s, p, eyes: () => p.surface(s.x, s.z) + s.jump + eyeHeight(s) }
}

test('the granite is as big as beside the people in the photos and stays on dry sand', () => {
  const size = Object.fromEntries(slabs.map(s => [s.name, s]))
  assert.ok(size.long.width > 2.2 && size.long.depth > .6)
  assert.ok(size.wedge.width > 2.3 && size.shore.width > 2 && size.block.width > 1.1 && size.block.depth > .5)
  for (const { name, at, ring, width, depth } of slabs) {
    for (const [i, [x, z]] of ring.entries()) {
      assert.ok(!wet(x, z), name + ' is in the water')
      assert.ok(Math.abs(H(x, z) - H(...at)) < .15, name + ' floats off the slope')
      const [a, b] = ring[(i + 1) % 4], side = i % 2 ? depth : width
      assert.ok(Math.abs(Math.hypot(a - x, b - z) - side) < .25)
    }
    assert.ok(beachClearing(...at, -.4), 'bushes grow through ' + name)
    assert.ok(nearSlab(...at, 0.1))
  }
  // The open sand between them stays plantable for the wood behind.
  assert.ok(!nearSlab(-822, -1520, 2) && !nearSlab(-832, -1539, 2))
})

test('grass beside the slabs never grows up into a young pine or brush', () => {
  const grass = []
  for (let x = -850; x < -800; x += .31) for (let z = -1526; z < -1510; z += .37) grass.push(x, H(x, z), z, .6)
  const tall = [...everyPatch(plantPatches({ grass, meadow: [] }, roadIndex([]), footpaths(), () => false)).values()].flatMap(rows => {
    const found = []
    for (let i = 0; i < rows.length; i += 5) if (['pine', 'brush'].includes(kinds[rows[i + 4]])) found.push([rows[i], rows[i + 2]])
    return found
  })
  assert.ok(tall.length > 3)
  for (const [x, z] of tall) assert.ok(!nearSlab(x, z, 3.3))
})

test('people sit down on every big slab, from either side where there is sand, in all seasons', () => {
  const s = { mode: 'walk', pitch: 0 }, p = walker(town, s, true, H, H)
  const rows = slabSeats(H)
  assert.equal(rows.length, 7)
  for (const season of [0, 1, 2, 3]) for (const row of rows) for (const side of row.back ? [1] : [-1, 1]) {
    const c = Math.cos(row.a), t = Math.sin(row.a), end = row.width / 2 - .34
    for (const along of [-end, 0, end]) {
      p.reset()
      // Walk up from the open side. By the lake that is from behind.
      const from = (row.back ? -1 : side) * (row.edge + .7)
      Object.assign(s, { season, x: row.x + along * c - from * t, z: row.z + along * t + from * c })
      s.yaw = Math.atan2(s.x - row.x, s.z - row.z)
      assert.ok(!p.start(s.x, s.z, 0).error)
      assert.ok(p.toggleSeat(), 'no seat at ' + [row.x, row.z, side, along])
      const height = s.seat.y - H(s.x, s.z)
      assert.ok(height > .33 && height < .56, 'seat height ' + height)
      assert.ok(Math.abs(s.seat.y - p.surface(s.x + 1e-6, s.z)) < .06, 'sits above or inside the stone')
      // Facing out over the near edge, with room for the legs.
      const out = -Math.sin(s.yaw) * -t + -Math.cos(s.yaw) * c
      assert.ok(Math.abs(out - (row.back ? 1 : side)) < 1e-6)
      assert.ok(p.toggleSeat())
      assert.ok(!s.seat && !p.start(s.x, s.z, 0).error && !wet(s.x, s.z))
    }
  }
})

test('friends share the long slab without sitting in each other', () => {
  const long = slabs.find(s => s.name === 'long')
  const row = slabSeats(H).find(r => Math.hypot(r.x - long.at[0], r.z - long.at[1]) < .2)
  const others = [], places = []
  for (let i = 0; i < 3; i++) {
    const s = { mode: 'walk', season: 1, pitch: 0 }, p = walker(town, s, true, H, H)
    Object.assign(s, { x: row.x - 1.1 * -Math.sin(row.a), z: row.z - 1.1 * Math.cos(row.a) })
    s.yaw = Math.atan2(s.x - row.x, s.z - row.z)
    assert.ok(p.toggleSeat(others))
    others.push(readPosition(JSON.stringify(position(s, p))))
    places.push([s.x, s.z])
  }
  for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > .5)
})

test('friends choosing the middle of the same slab together can get up and sit alongside', () => {
  const row = slabSeats(H).find(r => r.width > 2.4)
  const from = { x: row.x + Math.sin(row.a), z: row.z - Math.cos(row.a), yaw: -row.a + Math.PI }
  const s = { mode: 'walk', season: 1, pitch: 0, ...from }, p = walker(town, s, true, H, H)
  assert.ok(p.toggleSeat())
  const first = { ...readPosition(JSON.stringify(position(s, p))), slot: 1 }
  const arriving = { ...first, x: first.x + 3, told: first }
  still(p, .1, [arriving], 2)
  assert.ok(!s.seat && !p.start(s.x, s.z, 0).error)
  Object.assign(s, from)
  assert.ok(p.toggleSeat(arriving))
  still(p, .1, [first], 2)
  assert.ok(s.seat && Math.hypot(s.x - first.x, s.z - first.z) > .5)
})

test('simultaneous claims from opposite sides of the low bar leave one person on their feet', () => {
  const a = under(low), b = under(low, -1)
  const { x, z } = b.s
  assert.ok(a.p.useBar() && b.p.useBar())
  const seen = who => readPosition(JSON.stringify(position(who.s, who.p)))
  const first = { ...seen(a), slot: 0 }
  still(a.p, .25, [{ ...seen(b), slot: 2 }], 0)
  still(b.p, .25, [first], 2)
  assert.ok(a.s.hang && !b.s.hang && !b.s.jump && !b.p.climbing)
  assert.equal(b.s.x, x)
  assert.equal(b.s.z, z)
  // The neighbouring high bar is still within reach.
  const next = b.p.barAction({ ...first, x: x + 3, told: first })
  assert.ok(next.y > a.s.hang.y)
  const original = a.s.hang.y
  a.p.jump()
  assert.ok(b.p.useBar(seen(a)))
  assert.equal(b.s.hang.y, original)
})

test('both bars can be reached from either side, and each press is one pull-up', () => {
  for (const rail of [low, high]) for (const side of [-1, 1]) for (const season of [1, 3]) {
    const { s, p, eyes } = under(rail, side, { season })
    const bar = H(...beachBar.at) + rail.height
    assert.ok(p.barAction() && !p.climbing)
    assert.ok(p.useBar())
    assert.ok(s.hang && p.climbing && !p.seatAction())
    assert.ok(Math.abs(bar - eyes() - hangDrop) < .02)
    // The feet hang clear of the sand, and the body faces the bar.
    assert.ok(s.jump > .01 && Math.abs(Math.sin(s.yaw + beachBar.angle)) < 1e-6)
    const along = ({ x, z }) => (x - beachBar.at[0]) * Math.cos(beachBar.angle) + (z - beachBar.at[1]) * Math.sin(beachBar.angle)
    for (const hand of handsOnBar(s.hang)) assert.ok(along(hand) > rail.from + barPost + .04 && along(hand) < rail.to - barPost - .04, 'a hand is past the post')
    still(p, 2)
    assert.equal(s.hang.count, 0)
    for (let n = 1; n <= 3; n++) {
      p.useBar()
      let top = -Infinity
      for (let t = 0; t < pullTime + .1; t += 1 / 60) {
        p.step(1 / 60, 0, 0, false)
        top = Math.max(top, eyes())
      }
      assert.ok(Math.abs(top - (bar - hangDrop + pullHeight)) < .02 && top > bar)
      assert.equal(s.hang.count, n)
      assert.ok(Math.abs(bar - eyes() - hangDrop) < .02)
    }
    p.jump()
    assert.ok(!s.hang)
    still(p, 1)
    assert.ok(!s.jump && !s.crouch && !p.climbing && !p.start(s.x, s.z, 0).error)
  }
})

test('a step or a crouch lets go, and nothing pulls somebody up from far away', () => {
  for (const [right, back, crouch] of [[0, -1, false], [1, 0, false], [0, 0, true]]) {
    const { s, p } = under(high)
    p.useBar()
    p.useBar()
    still(p, .5)
    assert.ok(s.jump > .5)
    p.step(1 / 60, right, back, false, undefined, crouch)
    assert.ok(!s.hang && s.jump > .4, 'falls instead of dropping to the ground at once')
    for (let i = 0; i < 60; i++) p.step(1 / 60, 0, 0, false)
    assert.equal(s.jump, 0)
  }
  const { s, p } = under(high)
  const [x, z] = barPoint(middle(high), 1.4)
  Object.assign(s, { x, z })
  assert.ok(!p.barAction() && !p.useBar() && !s.hang)
  // Looking the other way, from more than an arm's length.
  Object.assign(s, under(high).s)
  s.yaw += Math.PI
  assert.ok(!p.barAction())
})

test('a free grip must be in reach without gliding through a post or a friend', () => {
  const a = under(high), b = under(low)
  function face({ s, p }, u, v, target) {
    const [x, z] = barPoint(u, v), [X, Z] = barPoint(target)
    assert.ok(!p.start(x, z, 0).error)
    Object.assign(s, { x, z, yaw: Math.atan2(x - X, z - Z) })
  }
  face(b, -2, 0, -.75)
  assert.ok(!b.p.barAction() && !b.p.useBar())
  face(b, -2, .72, -.75)
  assert.ok(b.p.barAction())

  face(a, 1.38, .65, 1.38)
  assert.ok(a.p.useBar())
  const told = readPosition(JSON.stringify(position(a.s, a.p)))
  const friend = { ...told, slot: 0, x: told.x + 3, told }
  for (const [u, v] of [[2.7, .3], [2.7, -.56], [1.6, .78]]) {
    face(b, u, v, .46)
    assert.ok(!b.p.barAction(friend) && !b.p.useBar(friend))
  }
  face(b, .46, .67, .46)
  assert.ok(b.p.useBar(friend))
  assert.ok(Math.hypot(b.s.x - a.s.x, b.s.z - a.s.z) > .8)
})

test('a press on the way down carries on, however long the frames are', () => {
  const random = dice(5)
  for (let i = 0; i < 20; i++) {
    const hang = { time: 0, count: 0, lift: 0, again: false }
    startPull(hang)
    startPull(hang)
    assert.ok(!hang.again, 'a double press is still one')
    for (let t = 0; t < 1.2;) {
      const dt = .01 + .05 * random()
      advancePull(hang, dt)
      t += dt
      assert.ok(hang.lift >= 0 && hang.lift <= 1)
    }
    startPull(hang)
    for (let t = 0; t < 4; t += .05) advancePull(hang, .05)
    assert.deepEqual([hang.count, hang.time, hang.lift], [2, 0, 0])
  }
})

test('two friends fit on the high bar and see where the other one hangs', () => {
  const first = under(high), second = under(high, -1), third = under(high)
  first.p.useBar()
  const seen = readPosition(JSON.stringify(position(first.s, first.p)))
  assert.ok(seen.climbing && Math.abs(seen.hang[0] - (hangDrop + 1.77)) < .01)
  assert.ok(Math.abs(wrap(seen.hang[1] - first.s.hang.yaw)) < .01)
  assert.ok(second.p.useBar([seen]))
  assert.ok(Math.hypot(second.s.x - first.s.x, second.s.z - first.s.z) > .6)
  const both = [seen, readPosition(JSON.stringify(position(second.s, second.p)))]
  assert.ok(!third.p.useBar(both))
  // The other bar is still free.
  assert.ok(under(low).p.useBar(both))
  // The hands stay on the bar whatever the body does.
  const hands = handsOnBar(first.s.hang)
  for (const { x, y, z } of hands) {
    const [X, Z] = barPoint(0), c = Math.cos(beachBar.angle), t = Math.sin(beachBar.angle)
    assert.ok(Math.abs((z - Z) * c - (x - X) * t) < 1e-6)
    assert.equal(y, barRows(H)[1].y)
  }
  for (const hang of [[9, 0], [2, 7], [2], 'x', { 0: 2, 1: 0 }])
    assert.equal(readPosition(JSON.stringify({ ...position(first.s, first.p), hang })).hang, undefined)
})

test('taking hold, pulling and letting go each make one quiet sound', () => {
  const watch = handWatch(), { s, p } = under(high)
  const kinds = () => watch(s).map(e => e.kind)
  assert.deepEqual(kinds(), [])
  p.useBar()
  assert.deepEqual(kinds(), ['bar'])
  assert.deepEqual(kinds(), [])
  p.useBar()
  assert.deepEqual(kinds(), ['bar'])
  still(p, .4)
  assert.deepEqual(kinds(), [])
  p.jump()
  assert.deepEqual(kinds(), ['bar'])
})
