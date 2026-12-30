import assert from 'node:assert/strict'
import test from 'node:test'
import { creekFloor, reach, span } from '../src/creekPlan.js'
import { cyclePlay } from '../src/cycling.js'
import { wheelFooting } from '../src/cycleWalk.js'
import { passOn, position } from '../src/walkParty.js'
import { bankStairs, footStairs, localFloor, stairways, wing } from '../src/novostroyekPlan.js'
import { approaches } from '../src/okunovka.js'
import { sampler } from '../src/paving.js'
import { depot } from '../src/plazas.js'
import { walker } from '../src/walk.js'
import { standing, walkView } from '../src/walkView.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), H = sampler(readHeights())
const { level, paths, handrails } = approaches(town, H)
const floor = (x, z) => creekFloor(x, z, localFloor(x, z, level(x, z)))
const axis = (x, z, a) => (u, v = 0) => [
  x + u * Math.cos(a) - v * Math.sin(a),
  z + u * Math.sin(a) + v * Math.cos(a),
]
const bridge = paths.find(p => p.bridge), marsh = axis(bridge.x, bridge.z, bridge.angle), creek = axis(...span)

function crossing([x, z], [endX, endZ], push, stopAfter) {
  const yaw = Math.atan2(x - endX, z - endZ), length = Math.hypot(endX - x, endZ - z)
  const s = { mode: 'walk', season: 1, stairStep: 0, pitch: .5, yaw, x: x + Math.sin(yaw), z: z + Math.cos(yaw) }
  const player = walker(town, s, true, floor, H, handrails)
  const play = cyclePlay({ s, player })
  assert.ok(play.match(JSON.stringify([[0, x, z, yaw]])))
  play.visible[0] = true
  assert.ok(play.mount(0, push))
  assert.equal(!!s.seat.cycle.push, push)
  const progress = () => (x - s.seat.cycle.x) * Math.sin(yaw) + (z - s.seat.cycle.z) * Math.cos(yaw)
  function advance(to) {
    for (let i = 0; i < 400 && progress() < to; i++) play.drive(.05, 0, -1, false)
    assert.ok(progress() >= to, `stuck after ${progress()}m of ${length}m from ${x}, ${z}`)
    assert.ok(s.seat.cycle.push)
  }
  function resume() {
    const { x, z } = s.seat.cycle
    assert.ok(play.park())
    assert.ok(!s.seat)
    assert.equal(player.bike.stops(s.x, s.z, player.bike.level(s.x, s.z)), false)
    assert.ok(play.mount(0, true))
    assert.ok(Math.hypot(s.seat.cycle.x - x, s.seat.cycle.z - z) < .01)
  }
  advance(stopAfter ?? length / 2)
  resume()
  advance(length)
  assert.ok(play.push(false))
  assert.ok(!s.seat.cycle.push)
}

test('push, park on the deck, pick up and ride again on the far bank of both footbridges', () => {
  for (const [point, length] of [[marsh, bridge.length], [creek, reach]]) {
    const a = point(-1.6), b = point(length + 1.6)
    crossing(a, b, true)
    crossing(b, a, true)
  }
})

test('an off-centre bike can continue with the walker on the clear side of the frame', () => {
  crossing(marsh(-1.5, -.28), marsh(bridge.length + 1.5, -.28), true)
  crossing(wing.point(footStairs.top + .16, bankStairs.v), wing.point(bankStairs.top - 1, bankStairs.v), true)
})

test('the host can park a guest’s bike when rounding puts one wheel just inside the bridge rail', () => {
  // End of a left turn on the creek bridge. Both the centre and the angle
  // lose precision in the guest's position message.
  const x = 340.23697, z = 10.38139, yaw = -.5166
  const s = { mode: 'walk', season: 1, stairStep: 0, x, z, yaw, pitch: .5, crouch: 0 }
  const player = walker(town, s, true, floor, H, handrails)
  const host = cyclePlay({ s: {}, player })
  const guest = cyclePlay({ s, player, guest: () => true })
  guest.visible[0] = true
  assert.ok(guest.match(JSON.stringify([[0, x, z, yaw]])))
  assert.ok(guest.mount(0, true))
  // Older guests use the rounded riding pose for parking too.
  const pose = JSON.parse(passOn(JSON.stringify(position(s, player))))
  assert.ok(guest.park())
  assert.ok(!wheelFooting(player.bike, { ...pose, yaw: pose.seatYaw }))
  assert.ok(host.requested('0', pose))
  const parked = host.left(0)
  assert.ok(wheelFooting(player.bike, parked))
  assert.ok(Math.hypot(parked.x - x, parked.z - z) < .002)
  assert.ok(!host.requested('0', { ...pose, z: pose.z - .01 }))
  assert.equal(host.left(0), parked)
})

test('a dismount cannot step through the end of either footbridge or stair rails', () => {
  const s = { mode: 'walk', season: 1, stairStep: 0, pitch: .5 }
  const player = walker(town, s, true, floor, H, handrails)
  const play = cyclePlay({ s, player })
  for (const [x, z, yaw] of [
    [1284.54857, 2.52147, -2.21625],
    [278.49729, -105.78509, -1.59366], // The end of the handrail fits between the hub and the midpoint.
  ]) {
    Object.assign(s, { x, z, yaw })
    play.visible[0] = true
    assert.ok(play.match(JSON.stringify([[0, x, z, yaw]])))
    assert.ok(play.mount(0, true))
    assert.ok(play.park())
    assert.equal(play.target()?.id, 0)
    const y = player.bike.level(x, z)
    for (let i = 1; i <= 44; i++) {
      assert.ok(!player.bike.stops(x + (s.x - x) * i / 44, z + (s.z - z) * i / 44, y))
    }
  }
})

test('a guest who parks on the lip of a stair can still take the bike by hand', () => {
  const x = 1470.112985, z = -92.344666, yaw = -.332042
  const s = { mode: 'walk', season: 1, stairStep: 0, x, z, yaw, pitch: .5, crouch: 0 }
  const player = walker(town, s, true, floor, H, handrails)
  const host = cyclePlay({ s: {}, player })
  const guest = cyclePlay({ s, player, guest: () => true, ask: id => {
    const pose = JSON.parse(passOn(JSON.stringify(position(s, player))))
    assert.deepEqual([pose.x, pose.z], [x, z])
    assert.ok(wheelFooting(player.bike, { ...pose, yaw: pose.seatYaw }))
    assert.ok(host.requested(id, pose))
  } })
  guest.visible[0] = true
  assert.ok(guest.match(JSON.stringify([[0, x, z, yaw]])))
  assert.ok(guest.mount(0, true))
  assert.ok(guest.park())
  assert.ok(guest.match(host.row()))
  assert.equal(guest.target()?.id, 0)
  assert.ok(guest.mount(0, true))
  assert.equal(s.seat.cycle.push, -1)
  assert.ok(Math.hypot(s.x - x, s.z - z) < .002)
})

test('resume keeps the same footing after parking close to a creek rail or a stair kerb', () => {
  const s = { mode: 'walk', season: 1, stairStep: 0, pitch: .5 }
  const player = walker(town, s, true, floor, H, handrails)
  const play = cyclePlay({ s, player })
  for (const [x, z, yaw] of [[338.46259, 10.63563, -.0709], [1470.03765, -88.99422, .56995]]) {
    Object.assign(s, { x, z, yaw })
    play.visible[0] = true
    assert.ok(play.match(JSON.stringify([[0, x, z, yaw]])))
    assert.ok(play.mount(0, true))
    assert.ok(play.park())
    const position = standing(s, player)
    const view = walkView(s, player, { position, lens: 65 })
    assert.deepEqual([view.x, view.z], [s.x, s.z])
    assert.equal(player.surface(view.x, view.z), position.y)
    assert.equal(play.target()?.id, 0)
  }
})

test('a saved step does not open a new spawn point, a high rail or a wall', () => {
  const s = { x: 0, z: 0, yaw: 0, pitch: 0 }
  const ring = [[-.3, -.1], [.3, -.1], [.3, .1], [-.3, .1]]
  let height = .25
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 0, undefined, [
    { ring, top: () => height }, ring.map(([x, z]) => [x + 3, z]),
  ])
  const stays = (x, y) => {
    const view = walkView(s, player, { position: { ...s, x, y }, lens: 65 })
    return view?.x === x && view.z === s.z
  }
  assert.ok(stays(0, height))
  assert.ok(!stays(0, undefined))
  assert.ok(!stays(0, 0))
  assert.ok(!stays(3, 0))
  assert.ok(player.start(0, 0, 0, false, true).error)
  height = 1.2
  assert.ok(!stays(0, .25))
  assert.ok(!stays(0, height))
})

test('pedalling into a flight of steps switches to pushing and a bike parked on a tread can continue', () => {
  const f = stairways[0], start = f.length - .5
  crossing(f.point(start, 0), f.point(f.top - 1, 0), false, start - f.top - .35)
})

test('wheel paths clear bridge approaches and outdoor stairs both ways, but avoid handrails and interiors', () => {
  const s = { mode: 'walk', season: 1, stairStep: 0 }
  const { bike } = walker(town, s, true, floor, H, handrails)
  function traverse(point, from, to, v = 0) {
    for (const dir of [1, -1]) {
      let previous
      for (let d = 0; d <= to - from; d += .08) {
        const [x, z] = point(dir > 0 ? from + d : to - d, v)
        const y = bike.level(x, z)
        assert.equal(bike.stops(x, z, previous ?? y), false, `stopped at ${x}, ${z} going ${dir}`)
        previous = y
        s.x = x
        s.z = z
      }
    }
  }
  for (const side of [-.45, .45]) {
    traverse(marsh, -2, bridge.length + 2, side)
    traverse(creek, -2, reach + 2, side)
  }
  for (const p of paths) if (!p.bridge) traverse(axis(p.x, p.z, p.angle), .08, p.length - .08)
  for (const f of stairways) traverse(f.point, f.top - 1, f.length + .3)
  traverse(u => wing.point(u, bankStairs.v), bankStairs.top - 1, footStairs.top + 1.5)
  for (const [x, z] of [marsh(4, -.69), marsh(4, .69), creek(4, .89), wing.point(42, bankStairs.v + .57), [depot.x, depot.z]]) {
    assert.equal(bike.stops(x, z, bike.level(x, z)), true, `parked on a railing or indoors at ${x}, ${z}`)
  }
})

test('wheels can roll up a tread over water, but cannot ride the water, jump a drop or climb a wall', () => {
  const town = { buildings: [[1, [[10, -1], [12, -1], [12, 1], [10, 1]]]],
    lakes: [[5, [[-30, -30], [30, -30], [30, 30], [-30, 30]]]] }
  const s = { x: 0, z: 0, season: 1, seat: { y: 6.2 } }
  const { bike } = walker(town, s, true, x => x < 0 ? 5 : 5.32)
  assert.equal(bike.level(0, 0), 5.32)
  assert.equal(bike.stops(0, 0, 5), false)
  assert.equal(bike.stops(-.05, 0, 5.32), true)
  assert.equal(bike.stops(0, 0, 5.72), true)
  assert.equal(bike.stops(0, 0, 4.92), true)
  assert.equal(bike.stops(11, 0, 5.32), true)
})

test('a bike needs standing clearance and room for another player and a moved load', () => {
  const roof = { ring: [[3, -1], [5, -1], [5, 1], [3, 1]], underside: 1.65 }
  let load = 7
  const loadAt = (x, z) => Math.hypot(x - load, z) < .5
  const movable = { loadAt, stops: loadAt, car() {} }
  const p = walker({ buildings: [], lakes: [] }, { x: 0, z: 0 }, true, () => 0, undefined, [roof], undefined, { movable })
  assert.equal(p.sled.stops(4, 0, 0), false)
  assert.equal(p.bike.stops(4, 0, 0), true)
  const friend = { x: 1, z: .3, y: 0 }
  assert.equal(p.bike.stops(1, 0, 0, [friend]), true)
  assert.equal(p.bike.stops(1, 0, 0, [{ ...friend, x: 2, told: friend }]), true)
  assert.equal(p.bike.stops(1, 0, 0, [{ ...friend, y: 3 }]), false)
  assert.ok(p.start(7, 0, 0).error)
  assert.equal(p.bike.stops(7, 0, 0), true)
  load = 9
  assert.deepEqual(p.start(7, 0, 0), { x: 7, z: 0 })
  assert.equal(p.bike.stops(7, 0, 0), false)
})
