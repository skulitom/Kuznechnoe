// A walk with a friend on the shoulders, on land and in shallow water. Everybody has a page of
// their own here, and what they tell each other takes its time.
import assert from 'node:assert/strict'
import test from 'node:test'
import { carrying } from '../src/carrying.js'
import { shoulderHeight } from '../src/dive.js'
import { readHeights, readTown } from './townData.mjs'
import { evenPace, stay } from '../src/evenPace.js'
import { hutTop, onHut } from '../src/heavyPlan.js'
import { sampler } from '../src/paving.js'
import { roofField } from '../src/roofWalk.js'
import { walker } from '../src/walk.js'
import { passOn, position, readPosition } from '../src/walkParty.js'

const { hypot, sin, cos, atan2, abs, max, PI } = Math
// Each page has its own walker and its own view of the others.
function company(make, places, { late = 40, uneven = 30, seed = 5 } = {}) {
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const pages = places.map(([x, z, yaw = 0], slot) => {
    const s = { mode: 'walk', x, z, yaw, pitch: 0, season: 1, weather: 'clear', crouch: 0, immersion: 0, jump: 0, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
    const player = make(s)
    player.start?.(x, z, yaw, false, true)
    return { slot, s, player, others: [], pace: new Map(), carry: carrying(), press: {}, mail: [], due: new Map() }
  })
  let now = 1000
  const frame = () => {
    now += 1000 / 60
    for (const p of pages) {
      const { s, player, press, others } = p
      while (p.mail[0]?.at <= now) {
        const { from, t, text } = p.mail.shift(), pose = { ...readPosition(text), slot: from }, i = others.findIndex(o => o.slot === from)
        if (!p.pace.has(from)) p.pace.set(from, evenPace())
        p.pace.get(from).hear(pose, t, now, others[i])
        const shown = { ...pose }
        if (i < 0) others.push(shown)
        else stay(others[i], others[i] = shown)
      }
      player.step(1 / 60, press.right ?? 0, press.back ?? 0, !!press.run, undefined, !!press.crouch, others, p.slot)
      for (const o of others) p.pace.get(o.slot).step(1 / 60, now, o)
      p.carry(others, { slot: p.slot, x: s.x, z: s.z, y: player.surface(s.x, s.z) + s.jump, crouch: s.crouch, depth: s.immersion, onShoulders: s.onShoulders, jumping: s.jump > .03, climbing: player.climbing, seatYaw: s.seat?.yaw }, 1 / 60)
    }
    // Every 40 ms they say where they are.
    if (Math.floor(now / 40) !== Math.floor((now - 1000 / 60) / 40)) for (const p of pages) {
      const text = JSON.stringify(position(p.s, p.player))
      for (const q of pages) if (q !== p) {
        const at = max(p.due.get(q) ?? 0, now + late + uneven * random())
        p.due.set(q, at)
        q.mail.push({ at, from: p.slot, t: Math.round(now) % 100000, text })
        q.mail.sort((a, b) => a.at - b.at)
      }
    }
  }
  const run = (seconds, each) => { for (let i = 0; i < seconds * 60; i++) { frame(); each?.() } }
  return { pages, run }
}
// The second one gets onto the shoulders of the first.
function mount({ pages: [a, b], run }) {
  a.press = { crouch: true }
  run(1)
  b.player.jump()
  run(.9)
  assert.ok(b.s.onShoulders, 'up on the shoulders')
  a.press = {}
  run(.8)
  assert.ok(abs(b.s.jump - shoulderHeight({ depth: a.s.immersion })) < .02, `stands ${b.s.jump} m up`)
}
const flatly = (a, b) => hypot(a.x - b.x, a.z - b.z)

test('only one friend can ride on the same shoulders, even when two jump at once', () => {
  const flat = s => walker({ buildings: [], lakes: [], roads: [] }, s, true, () => 5)
  for (const wait of [0, 1.2]) {
    const { pages: [a, b, c, watch], run } = company(flat, [[0, 0], [.44, 0], [-.44, 0], [6, 0]], { late: 180, uneven: 40 })
    a.press = { crouch: true }
    run(1)
    c.player.jump()
    run(wait)
    b.player.jump()
    run(1.4)
    a.press = {}
    run(.8)
    // Resolve a tie by slot. A later jump cannot unseat somebody already there.
    const [winner, other] = wait ? [c, b] : [b, c]
    assert.ok(winner.s.onShoulders && !other.s.onShoulders && !other.s.jump)
    assert.deepEqual(a.others.filter(p => p.onMe).map(p => p.slot), [winner.slot])
    assert.deepEqual(watch.others.filter(p => p.onShoulders).map(p => p.slot), [winner.slot])
    const sent = JSON.stringify(position(winner.s, winner.player))
    assert.equal(readPosition(passOn(sent)).carrier, a.slot)
  }
})

test('two pairs can pass close together without swapping riders', () => {
  const carry = carrying(), me = { slot: 0, x: 0, y: 5, z: 0 }
  const beside = { ...me, slot: 1, x: .55 }
  // Each rider's last reported position is closer to the other carrier.
  const mine = { slot: 2, x: .48, y: 6.5, z: 0, onShoulders: true, carrier: 0 }
  const theirs = { ...mine, slot: 3, x: .05, carrier: 1 }
  carry([beside, mine, theirs], me, .3)
  assert.deepEqual([mine.x, mine.onMe], [me.x, true])
  assert.deepEqual([theirs.x, theirs.onMe], [beside.x, false])
})

test('a friend on the shoulders comes along over hills and kerbs, and everybody sees them there', () => {
  // A kerb every six metres.
  const hills = (x, z) => 12 + 1.5 * sin(x / 17) + 1.2 * cos(z / 23) + .16 * Math.round(sin(z / 6) > 0)
  for (const road of [{ late: 30, uneven: 20 }, { late: 90, uneven: 150 }, { late: 250, uneven: 60 }]) {
    const walk = company(s => walker({ buildings: [], lakes: [], roads: [] }, s, true, hills, hills), [[300, -120], [300.2, -120.1], [306, -118]], road), { pages: [a, b, c], run } = walk
    mount(walk)
    const from = { ...a.s }
    let way = 0, last = { ...a.s }
    for (const [seconds, press, turn] of [[4, { back: -1 }, .3], [3, { back: -1, run: true }, -.5], [2, { right: 1 }, 0], [1, {}, 0], [3, { back: -1 }, 0]]) {
      a.press = press
      run(seconds, () => {
        a.s.yaw += turn / 60
        const step = flatly(a.s, last)
        way += step
        // Downhill it goes a little faster.
        assert.ok(step * 60 < 2.3, `${step * 60} m/s with a friend on the shoulders`)
        last = { ...a.s }
        assert.ok(b.s.onShoulders, `fell off after ${way.toFixed(1)} m, ${road.late} ms`)
        // Whoever looks on sees one above the other, and so does whoever carries.
        const [below, above] = [0, 1].map(n => c.others.find(o => o.slot === n))
        assert.ok(flatly(below, above) < .02 && abs(above.y - below.y - 1.5) < .1, `${flatly(below, above)} m beside them`)
        assert.ok(flatly(a.others.find(o => o.slot === 1), a.s) < .02)
        assert.ok(b.others.every(o => !o.onMe) && c.others.every(o => !o.onMe) && a.others.find(o => o.slot === 1).onMe)
      })
    }
    a.press = {}
    run(1)
    assert.ok(way > 20 && flatly(b.s, a.s) < .02 && flatly(a.s, from) > 8)
    // A step to the side, and they are down again.
    b.press = { right: 1 }
    run(1.4)
    assert.ok(!b.s.onShoulders && !b.s.jump)
    b.press = {}
    a.press = { back: -1 }
    run(1)
    last = { ...a.s }
    run(1)
    assert.ok(flatly(a.s, last) > 3.5, 'and the other walks as fast as ever')
  }
})

test('whoever stands close by as a friend gets up is not taken for the one below', () => {
  const flat = s => walker({ buildings: [], lakes: [], roads: [] }, s, true, () => 5, () => 5)
  // Both come from the same side, and the third one may be crouching as well.
  for (const [from, by, low] of [[[.5, 0], [.5, .15], false], [[.55, 0], [.75, 0], false], [[.45, 0], [.5, .25], true], [[.5, 0], [.3, 0], true]]) {
    const walk = company(flat, [[0, 0], from, by]), { pages: [a, b, c], run } = walk, rider = p => p.others.find(o => o.slot === 1)
    a.press = { crouch: true }
    c.press = { crouch: low }
    run(1)
    b.player.jump()
    run(1.2)
    a.press = c.press = {}
    run(.8)
    assert.ok(b.s.onShoulders)
    const [below, free] = low && flatly(b.s, c.s) < .02 ? [c, a] : [a, c], { x } = free.s
    assert.ok(flatly(b.s, below.s) < .02)
    assert.deepEqual([below, free].map(p => rider(p).onMe), [true, false])
    assert.ok(flatly(rider(free), below.s) < .02, 'drawn where they are')
    // Move away from the pair so going around them does not affect the speed check.
    const right = x < below.s.x ? -1 : 1
    free.press = { right }
    run(1, () => assert.ok(!rider(free).onMe))
    const distance = right * (free.s.x - x)
    assert.ok(distance > 3, `${distance} m in a second, with nobody up there`)
  }
})

test('they are carried from the bank into shallow water and out again', () => {
  const lakes = [[5, [[0, -60], [80, -60], [80, 60], [0, 60]], []]]
  const walk = company(s => walker({ lakes, buildings: [], roads: [] }, s, true, () => 5), [[-3, 0, -PI / 2], [-3.1, .1, -PI / 2]], { late: 60, uneven: 60 }), { pages: [a, b], run } = walk
  mount(walk)
  a.press = { back: -1 }
  let deepest = 0
  const dry = () => {
    deepest = max(deepest, a.s.immersion)
    assert.ok(b.s.onShoulders, `fell off where it is ${a.s.immersion} deep`)
  }
  run(2.9, dry)
  a.press = {}
  run(.6, dry)
  assert.ok(deepest > .3 && deepest < .8, `${deepest}`)
  assert.ok(flatly(a.s, b.s) < .02 && b.s.immersion < .05)
  a.press = { back: 1 }
  run(3.2, dry)
  assert.ok(!a.s.immersion && a.s.x < -1)
})

const town = readTown()
const height = sampler(readHeights())
test('two of them reach a ledge that nobody reaches alone, after a walk to it', () => {
  const roof = roofField(height), mid = onHut(1.2, 0), wall = onHut(1.2, -6.75), start = onHut(1.2, -12), yaw = atan2(wall.x - mid.x, wall.z - mid.z)
  const walk = company(s => walker(town, s, false, height, height, [], roof), [[start.x, start.z, yaw], [start.x + .1, start.z, yaw]]), { pages: [a, b], run } = walk
  roof.face([[-4.24, -6.26], [4.24, -6.26], [4.24, 6.26], [-4.24, 6.26]].map(([u, w]) => [onHut(u, w).x, hutTop, onHut(u, w).z]))
  mount(walk)
  a.press = { back: -1 }
  run(5, () => assert.ok(b.s.onShoulders, 'on the way to the wall'))
  assert.ok(flatly(a.s, wall) < .5, `${flatly(a.s, wall)} m from the wall`)
  a.press = {}
  run(.5)
  b.player.jump()
  b.press = { back: -1 }
  run(2.5)
  assert.ok(b.player.onRoof && !a.player.onRoof)
})

test('nobody is carried through a low lintel', () => {
  // A beam two metres up, across the way.
  const beam = { x: 0, z: -4 }, clear = z => abs(z - beam.z) > .3
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 1, crouch: 0, immersion: 0, jump: 0 }
  const roof = { height: (x, z) => clear(z) ? -Infinity : 2.2, lid: (x, z, y) => clear(z) || y > 2.1 ? Infinity : 2.1 }
  const w = walker({ buildings: [], lakes: [], roads: [] }, s, true, () => 0, undefined, [], roof)
  const mate = { slot: 1, x: 0, y: 0, z: 0, crouch: .67, depth: 0, jumping: false, climbing: false }
  w.jump()
  w.step(.7, 0, 0, false, undefined, false, [mate])
  assert.ok(s.onShoulders)
  for (let i = 0; i < 60; i++) w.step(1 / 60, 0, 0, false, undefined, false, [Object.assign(mate, { crouch: 0 })])
  for (let i = 0; i < 240; i++) {
    mate.z = max(-7, mate.z - 1.85 / 60)
    w.step(1 / 60, 0, 0, false, undefined, false, [mate])
  }
  assert.ok(!s.onShoulders && !s.jump, 'swept off')
  assert.ok(s.z > beam.z, `and left standing before it, at ${s.z}`)
})

test('from a friend’s shoulders a ledge is in reach that nobody gets up on alone', () => {
  // A wall of rock with level ground on top.
  const up = (tall, helped) => {
    const faces = (x0, y0, z0, x1, y1, z1, add) => {
      for (const at of [[-9, 0, 0, 9, 0, 0, 9, tall, 0], [-9, 0, 0, 9, tall, 0, -9, tall, 0], [-9, tall, 0, 9, tall, 0, 9, tall, -20], [-9, tall, 0, 9, tall, -20, -9, tall, -20]]) add(...at, 1)
    }
    const rock = { near: () => true, faces, wet: () => 0, tell() {} }, level = (x, z) => z < 0 ? tall : 0
    const walk = company(s => walker({ buildings: [], lakes: [], roads: [] }, s, false, level, () => 0, [], null, { rock, chance: () => .999 }), [[0, 1.6, 0], [helped ? .1 : 3, 1.6, 0]]), { pages: [a, b], run } = walk
    if (helped) {
      mount(walk)
      a.press = { back: -1 }
      run(3, () => assert.ok(!a.s.climb, 'the one below only pushes'))
      a.press = {}
      run(.4)
      assert.ok(b.s.onShoulders)
    }
    b.press = { back: -1 }
    run(helped ? .1 : 1)
    b.player.jump()
    run(3, () => assert.ok(!b.s.climb))
    assert.ok(a.player.surface(a.s.x, a.s.z) < .1, 'the friend stays on the ground')
    return b.player.surface(b.s.x, b.s.z) + b.s.jump
  }
  assert.ok(abs(up(3.3, false) - 3.3) < .05)
  assert.ok(up(4.6, false) < .1)
  assert.ok(abs(up(4.6, true) - 4.6) < .05, `${up(4.6, true)}`)
  assert.ok(up(6.5, true) < 1.7)
})

test('a new arrival in the same spot cannot carry on with the old rider', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 1, crouch: 0, immersion: 0, jump: 0 }
  const w = walker({ buildings: [], lakes: [], roads: [] }, s, true, () => 0)
  const mate = { slot: 1, visit: {}, x: 0, y: 0, z: 0, crouch: .67, depth: 0 }
  const step = (dt, friend) => w.step(dt, 0, 0, false, undefined, false, [friend])
  w.jump()
  step(.7, mate)
  step(.3, { ...mate, crouch: 0 })
  assert.ok(s.onShoulders)
  const arrival = { ...mate, visit: {}, x: .4, crouch: 0 }
  step(1 / 60, arrival)
  assert.ok(!s.onShoulders)
  assert.equal(s.x, 0)
  step(1, arrival)
  assert.equal(s.jump, 0)
})

test('a spectator sees the rider on the closest shoulders once the first carrier leaves', () => {
  const carry = carrying(), carrier = { slot: 0, visit: {}, x: 0, y: 10, z: 0 }
  const rider = { slot: 1, visit: {}, x: .2, y: 11.5, z: 0, onShoulders: true }
  carry([carrier, { ...rider }], null, .2)
  const friend = { ...carrier, slot: 2, visit: {}, x: .3 }
  carry([{ ...carrier, visit: {}, x: 2.5 }, friend, rider], null, 1 / 60)
  assert.equal(rider.x, friend.x)
})

test('whoever jumps from one friend to another is drawn on the right shoulders', () => {
  const carry = carrying(), first = { slot: 0, x: 0, y: 10, z: 0 }, second = { slot: 1, x: 2, y: 10, z: 0 }
  // What their page says every time, and where they are drawn.
  const drawn = (x, onShoulders, frames) => {
    let p
    for (let i = 0; i < frames; i++) carry([first, second, p = { slot: 2, x, y: 11.4, z: 0, onShoulders }], null, 1 / 60)
    return p
  }
  assert.ok(abs(drawn(.3, true, 30).x) < .01 && abs(drawn(.3, true, 1).y - 11.5) < .01)
  assert.ok(drawn(1, false, 2).x < 1, 'gliding over')
  assert.ok(abs(drawn(1.8, true, 30).x - 2) < .01)
  assert.equal(drawn(3.5, false, 30).x, 3.5)
})
