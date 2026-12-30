import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { cyclePlay } from '../src/cycling.js'
import { parked, racks } from '../src/neighbourhood.js'
import { shopLocal, curb } from '../src/shopPlan.js'
import { passOn, position, readPosition } from '../src/walkParty.js'
import { walkFrame } from '../src/walkFrame.js'
import { cycleAt, cycleStands, footingAt } from '../src/cyclePlan.js'
import { footing } from '../src/footing.js'
import { woodSpot } from '../src/lakeWoods.js'
import { terrain, town, visitor } from './land.mjs'

const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
function rider(slot = 0, extra = {}) {
  const { s, player } = visitor(...racks[0])
  const scene = new T.Scene(), show = parked(scene, terrain)
  const heard = [], others = [], sent = [], asked = []
  const play = cyclePlay({ s, player, friends: () => others, slot: () => slot,
    guest: () => slot > 0, send: row => sent.push(row),
    ask: id => asked.push([id, JSON.parse(passOn(JSON.stringify(position(s, player))))]),
    sound: (kind, p) => heard.push([kind, p.id]), empty() { s.food = null }, ...extra,
  })
  const draw = () => show(s, 0, play)
  function approach(id, side = -1) {
    const [x, z, angle] = cycleStands[id]
    s.x = x - side * 1.3 * Math.sin(angle)
    s.z = z + side * 1.3 * Math.cos(angle)
    s.yaw = Math.atan2(s.x - x, s.z - z)
    s.pitch = .6
    player.reset()
    draw()
  }
  return { s, player, scene, draw, approach, play, others, heard, asked, sent }
}

test('the bicycles leave either side of the shop rail or the grocer, park nearby and ride again', () => {
  const { s, player, play, approach, draw, scene, heard } = rider()
  for (const id of racks.keys()) for (const side of id === 2 ? [1] : [-1, 1]) {
    play.fresh()
    approach(id, side)
    assert.ok(scene.children[id].visible)
    s.yaw += Math.PI
    assert.equal(play.target(), undefined)
    s.yaw -= Math.PI
    s.food = 'alenka'
    assert.equal(play.target()?.id, id)
    assert.equal(play.mount(id), true)
    draw()
    assert.ok(!scene.children[id].visible && !play.visible[id])
    assert.equal(s.food, null)
    assert.equal(play.target(), undefined)
    assert.ok(play.occupied(id))
    if (id !== 2) assert.equal(Math.sign(shopLocal(s.x, s.z)[1] - curb), side)
    const [[saved, x, z, yaw]] = JSON.parse(play.row())
    assert.deepEqual([saved, x, z], [id, s.x, s.z])
    assert.ok(Math.abs(yaw) <= Math.PI, 'the rider can be saved before the first turn')
    const start = { x: s.x, z: s.z }
    // Park just over two metres along, while the rail still separates the two sides.
    for (let i = 0; i < 50 && distance(s, start) <= 2; i++) play.drive(.05, 0, -1, false)
    assert.ok(distance(s, start) > 2)
    const { cycle } = s.seat
    assert.ok(cycle.pedalling && cycle.crank > 0 && cycle.wheel > 0)
    assert.equal(distance(cycle, s), 0)
    assert.equal(s.seat.y, cycle.y)
    assert.ok(play.park())
    draw()
    assert.ok(!s.seat && !play.occupied(id))
    assert.ok(!player.start(s.x, s.z, 0).error)
    if (id !== 2) assert.equal(Math.sign(shopLocal(s.x, s.z)[1] - curb), side)
    assert.deepEqual(heard.splice(0), [['mount', id], ['park', id]])
    const at = play.left(id)
    assert.ok(play.visible[id] && !scene.children[id].visible)
    assert.equal(scene.children.filter(m => m.visible && distance(m.position, at) < .01).length, 1)
    assert.ok(at.parked && distance(at, cycle) === 0 && distance(s, cycle) >= .55)
    assert.equal(play.target()?.id, id)
    assert.ok(play.mount(id))
    assert.equal(distance(s, at), 0)
    assert.deepEqual(play.status().parked, [])
    assert.ok(play.park())
    heard.length = 0
  }
})

test('movement during a ride turns the bike without walking, and releasing the brake lets it back up', () => {
  const { s, player, play, approach } = rider(), idle = { step() {} }
  let moves = 0
  const frame = walkFrame({
    s, player, cycling: play, surfaces: { prepareNear() {} },
    friends: { moved() { moves++ }, others: [] }, bag: { earned: new Set() },
    ambience: { footfall: () => assert.fail('footstep on the bicycle') },
    snowmen: {}, helping: idle, teacher: idle, climbing: idle, outing: idle, stepped() {},
  })
  approach(1)
  s.autoLens = true
  assert.ok(play.mount(1))
  const { cycle } = s.seat, yaw = cycle.yaw
  s.yaw += .3
  for (let i = 0; i < 20; i++) frame(.05, .1, -1, true, false)
  assert.ok(s.seat?.cycle && moves && cycle.speed > 2 && cycle.yaw < yaw)
  assert.ok(Math.abs(s.yaw - cycle.yaw - .3) < .001)
  for (let i = 0; i < 40; i++) frame(.05, 0, 1, false, false)
  assert.equal(cycle.speed, 0)
  frame(.05, 0, 0, false, false)
  frame(.05, 0, 1, false, false)
  assert.ok(cycle.speed < 0)
})

test('a bell needs a rider and the spring needs time to reset, even when stopped', () => {
  const { play, approach, heard } = rider()
  approach(1)
  assert.equal(play.ring(), false)
  assert.ok(play.mount(1))
  assert.ok(play.ring())
  assert.equal(play.ring(), false)
  play.drive(.6, 0, 0, false)
  assert.ok(play.ring())
  assert.deepEqual(heard, [['mount', 1], ['ring', 1], ['ring', 1]])
  assert.ok(play.park())
  assert.equal(play.ring(), false)
})

test('a thin wall blocks one parked bike without hiding another on this side', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .2 }
  const player = { surface: () => 0, waterAt: () => null, bike: { level: () => 0, stops: () => false }, sled: { level: () => 0, stops: () => false },
    rest: seat => { s.seat = seat } }
  const play = cyclePlay({ s, player })
  play.visible[0] = play.visible[1] = true
  const far = [0, 0, -2, Math.PI / 2], near = [1, .4, -.55, Math.PI / 2]
  for (const gap of [.9, 1, 1.13]) {
    player.wallAt = (x, y, z) => Math.abs(z + gap) <= .03 && y <= 2
    assert.ok(play.match(JSON.stringify([far])))
    assert.equal(play.target(), undefined)
    assert.ok(!play.mount(0))
    assert.ok(play.match(JSON.stringify([far, near])))
    assert.equal(play.target()?.id, 1)
  }
  assert.ok(play.mount(1))
  assert.equal(s.seat.cycle.id, 1)
})

test('friends see one bicycle per rider and the lower slot settles simultaneous pickups', () => {
  const { play, approach, others, s, draw, scene } = rider(2)
  approach(0)
  others.push({ x: s.x, z: s.z, slot: 3, cycle: { id: 0 } })
  draw()
  assert.ok(!scene.children[0].visible)
  assert.equal(play.target(), undefined)
  assert.equal(play.mount(0), false)
  others[0].cycle.id = 1
  draw()
  assert.ok(play.mount(0))
  others[0].cycle.id = 0
  play.drive(.05, 0, 0)
  assert.ok(s.seat.cycle)
  others[0].slot = 1
  play.drive(.05, 0, 0)
  assert.ok(!s.seat && play.occupied(0))
  assert.equal(play.left(0), undefined)
})

test('three walkers losing the same roadster claim step to different places before updates arrive', () => {
  const bike = { x: 570, z: -118.98, yaw: Math.PI / 2, speed: 1.5 }
  let jacket
  const { play, s, player, others } = rider(1, { slot: () => jacket, npcBike: () => bike })
  const crowd = [bike]
  for (jacket = 1; jacket <= 3; jacket++) {
    others.length = 0
    play.fresh()
    player.reset()
    const x = 569 + jacket * .78
    Object.assign(s, { x, z: -120.6, yaw: Math.atan2(x - bike.x, -1.62), pitch: .48 })
    assert.ok(play.mount(3))
    for (let i = 0; i < jacket; i++) play.drive(.04, .1, -1)
    others.push({ ...bike, slot: 0, cycle: { id: 3 } })
    assert.ok(play.drive(.04, 0, 0))
    assert.ok(!s.seat && !player.start(s.x, s.z, 0).error)
    assert.ok(crowd.every(p => distance(p, s) >= .6), 'a clear exit for jacket ' + jacket)
    crowd.push({ x: s.x, z: s.z })
  }
})

test('a rider leaves room for the latest reported position before a friend finishes moving there', () => {
  const { play, s, others, approach } = rider()
  approach(0, 1)
  assert.ok(play.mount(0))
  assert.ok(play.park())
  const told = { x: s.x, z: s.z }
  play.fresh()
  approach(0, 1)
  assert.ok(play.mount(0))
  others.push({ x: s.x + 3, z: s.z, slot: 1, told })
  assert.ok(play.park())
  assert.ok(distance(told, s) >= .6)
})

test('a guest parks from the last riding pose and only a complete valid row replaces the bikes', () => {
  const host = rider(), guest = rider(1)
  guest.approach(1)
  assert.ok(guest.play.mount(1))
  guest.play.drive(.8, 0, -1)
  assert.ok(guest.play.park())
  assert.equal(guest.sent.length, 0)
  const [[id, pose]] = guest.asked
  assert.equal(id, '1')
  for (const wrong of ['0', '3', '1 100 100', '']) assert.equal(host.play.requested(wrong, pose), false)
  assert.equal(host.play.requested(id, position(guest.s, guest.player)), false)
  assert.equal(host.play.requested(id, { ...pose, x: 9000 }), false)
  assert.equal(host.sent.length, 0)
  assert.ok(host.play.requested(id, pose))
  assert.deepEqual(host.sent, [host.play.row()])
  assert.ok(guest.play.match(host.sent[0]))
  const at = guest.play.left(1)
  assert.equal(distance(at, pose), 0)
  assert.equal(at.yaw, pose.seatYaw)
  const [row] = JSON.parse(host.sent[0])
  for (const bad of ['?', '{}', '[[6,1,1,1]]', '[[0,1,1,7]]', '[[0,8000,1,0]]', JSON.stringify([row, row])]) {
    assert.equal(guest.play.match(bad), false)
    assert.equal(guest.play.left(1), at)
  }
  host.others.push(readPosition(JSON.stringify(pose)))
  assert.deepEqual(host.play.status().parked, [])
  host.others.length = 0
  assert.deepEqual(host.play.status().parked, [host.play.left(1)])
  guest.draw()
  assert.equal(guest.play.target()?.id, 1)
  assert.ok(guest.play.mount(1))
  assert.equal(distance(guest.s, at), 0)
})

const surface = footing(town)
function lakeRide(from, to) {
  const [x, z] = woodSpot(from, 0), [endX, endZ] = woodSpot(to, 0)
  const { s, player } = visitor(x, z, Math.atan2(x - endX, z - endZ))
  const p = cycleAt(0, s, player.sled.level(x, z))
  p.pitch = footingAt(player.sled, x, z, p.yaw, p.level).pitch
  s.seat = { cycle: p, exit: {} }
  const seen = new Set()
  const play = cyclePlay({ s, player, underfoot(x, z, stand) {
    const kind = surface({ x, z, season: s.season }, false, stand)
    seen.add(kind)
    return kind
  } })
  return { p, play, seen, start: { x, z } }
}

test('a light stick starts up the lake road and releasing it on the descent still coasts', () => {
  const up = lakeRide(645, 605), down = lakeRide(605, 645)
  assert.ok(up.p.pitch > .12 && down.p.pitch < -.12)
  down.p.speed = 4
  for (let i = 0; i < 180; i++) {
    up.play.drive(1 / 60, 0, -.35, false)
    down.play.drive(1 / 60, 0, 0, false)
  }
  assert.ok(distance(up.p, up.start) > 2.5 && up.p.speed < 2.5 && up.p.pedalling)
  assert.ok(down.p.speed > 5 && down.p.crank === 0)
})

test('the lake road changes from tarmac to gravel smoothly at different frame rates', () => {
  function cross(fps) {
    const { p, play, seen } = lakeRide(725, 775)
    let peak = 0
    for (let i = 0; i < 5 * fps; i++) {
      const speed = p.speed
      play.drive(1 / fps, 0, -1, true)
      assert.ok(Math.abs(p.speed - speed) < 6 / fps)
      peak = Math.max(peak, p.speed)
    }
    assert.deepEqual([...seen], ['asphalt', 'gravel'])
    assert.ok(peak > p.speed + .3 && p.speed > 9)
    return p
  }
  const low = cross(20), high = cross(120)
  assert.ok(distance(low, high) < .15 && Math.abs(low.speed - high.speed) < .05)
})

// Somebody on the red bike, out on the open street, with something put in their way.
function street(extra) {
  const it = rider(0, extra), { s, player, play } = it, open = player.sled.stops
  it.approach(1)
  assert.ok(play.mount(1))
  for (let i = 0; i < 40; i++) play.drive(.05, 0, -1, false)
  for (let i = 0; i < 40; i++) play.drive(.05, 0, 1, false)
  play.drive(.05, 0, 0, false)
  const p = s.seat.cycle, from = { x: p.x, z: p.z, yaw: p.yaw }
  assert.equal(p.speed, 0)
  // Metres ahead of where it stopped, and to the right.
  it.local = (x, z) => [(from.x - x) * Math.sin(from.yaw) + (from.z - z) * Math.cos(from.yaw), (x - from.x) * Math.cos(from.yaw) - (z - from.z) * Math.sin(from.yaw)]
  it.obstruct = blocks => { player.sled.stops = (x, z, y) => open(x, z, y) || blocks(...it.local(x, z)) }
  it.go = (seconds, right, back, each = () => {}) => {
    for (let i = 0; i < seconds * 60; i++) {
      const { x, z } = p
      play.drive(1 / 60, right, back, false)
      assert.ok(distance(p, { x, z }) < .11, 'it never jumps')
      assert.ok(distance(p, s) === 0 && distance(p, s.seat) === 0)
      assert.equal(readPosition(JSON.stringify(position(s, player)))?.cycle?.id, 1, 'friends can follow it')
      each()
    }
  }
  return Object.assign(it, { p, from })
}

test('stopped by a wall, a rider who keeps pedalling and steers comes round and rides away', () => {
  for (const right of [-1, 1]) {
    const { s, p, from, go, obstruct, heard } = street()
    obstruct(ahead => ahead > .56)
    heard.length = 0
    const looked = s.yaw - p.yaw
    go(3, right, -1, () => assert.ok(!p.lift))
    assert.ok(distance(p, from) > 1.5, `${distance(p, from).toFixed(2)} m`)
    assert.ok(Math.abs(Math.sin((s.yaw - p.yaw - looked) / 2)) < .001, 'the view turns with it')
    assert.deepEqual(heard, [])
  }
})

test('pedalling straight at a wall stays put and says once how to turn', () => {
  let told = 0
  const { p, from, go, obstruct } = street({ blocked: () => told++ })
  obstruct(ahead => ahead > .56)
  go(.3, 0, -1)
  assert.equal(told, 0)
  go(2, 0, -1)
  assert.ok(told === 1 && distance(p, from) < .1 && !p.lift)
  go(.1, 0, 0)
  go(1, 0, 1)
  assert.ok(distance(p, from) > .7 && told === 1)
})

test('wedged at both ends, the bike is lifted out to a place where it can roll', () => {
  for (const [right, back] of [[0, -1], [0, 1], [1, 0], [-1, -1]]) {
    const { p, from, go, obstruct, local, heard, player } = street()
    const wedge = (ahead, side) => Math.abs(ahead) > .54 && Math.abs(ahead) < .9 && Math.abs(side) < .5 || Math.abs(side) > .1 && Math.abs(side) < .5
    obstruct(wedge)
    heard.length = 0
    let lifted = 0
    go(1.6, right, back, () => { if (p.lift) lifted++ })
    assert.ok(lifted > 20 && !p.lift, `${right} ${back}`)
    assert.deepEqual(heard, [['mount', 1], ['park', 1]])
    assert.ok(distance(p, from) < 4 && !wedge(...local(p.x, p.z)))
    assert.ok(footingAt(player.sled, p.x, p.z, p.yaw, p.level))
  }
})

test('a bike wedged inside a thin fence can only be lifted out after a gap opens', () => {
  const { p, from, go, obstruct, local, player } = street()
  obstruct((ahead, side) => {
    const r = Math.hypot(ahead, side)
    return r > .54 && r < 1.15
  })
  const wall = player.wallAt
  player.wallAt = (x, y, z) => Math.abs(Math.hypot(...local(x, z)) - .9) <= .03 || wall(x, y, z)
  go(1.5, 0, -1, () => assert.ok(!p.lift))
  assert.equal(distance(p, from), 0)
  player.wallAt = wall
  go(1.5, 0, -1)
  assert.ok(distance(p, from) > 1.15)
})

test('getting off halfway through a lift sets the bike down where it was going', () => {
  const { s, p, go, obstruct, play, player } = street()
  obstruct((ahead, side) => Math.abs(ahead) > .54 && Math.abs(ahead) < .9 && Math.abs(side) < .5 || Math.abs(side) > .1 && Math.abs(side) < .5)
  for (let i = 0; i < 60 && !p.lift; i++) go(1 / 60, 0, -1)
  assert.ok(p.lift)
  go(.2, 0, -1)
  const { to } = p.lift
  assert.ok(play.park() && !s.seat)
  const at = play.left(1)
  assert.ok(distance(at, to) < 1e-9 && footingAt(player.sled, at.x, at.z, at.yaw, player.sled.level(at.x, at.z)))
})

test('a parked bike that something now stands on is pulled clear on the way into the saddle', () => {
  const { s, p, obstruct, play, player, draw } = street()
  assert.ok(play.park())
  draw()
  const at = play.left(1)
  s.yaw = Math.atan2(s.x - at.x, s.z - at.z)
  obstruct((ahead, side) => Math.hypot(ahead, side) < .4)
  assert.equal(play.target()?.id, 1)
  assert.ok(play.mount(1))
  const now = s.seat.cycle
  assert.ok(now !== p && distance(now, at) > .4 && distance(now, at) < 2.5)
  assert.ok(footingAt(player.sled, now.x, now.z, now.yaw, now.level))
})

test('whatever height a bike is offered at, it can be mounted', () => {
  for (const up of [-.69, -.6, .6, .69]) {
    const { s, player, play, approach } = rider(), { surface } = player
    approach(1)
    player.surface = (...at) => surface(...at) + up
    const offered = !!play.target()
    assert.equal(play.mount(1), offered, `${up}`)
    assert.equal(!!s.seat, offered)
  }
})

test('Kolya’s parked or moving roadster changes hands once, including when a guest takes it', () => {
  for (const speed of [0, 4.2]) {
    const npcBike = () => ({ x: 570, z: -118.98, yaw: Math.PI / 2, speed })
    const host = rider(0, { npcBike }), guest = rider(1, { npcBike })
    for (const { s, player, draw } of [host, guest]) {
      Object.assign(s, { x: 570, z: -120.6, yaw: Math.PI, pitch: .48 })
      player.reset()
      draw()
    }
    const { play, s, asked } = guest
    assert.equal(play.taken(), false)
    assert.ok(play.target()?.steal)
    assert.ok(play.mount(3))
    assert.equal(play.taken(), true)
    assert.equal(s.seat.cycle.speed, Math.min(speed, 3))
    assert.equal(asked[0][0], 'take')
    assert.equal(host.play.requested('take', { ...asked[0][1], x: 100 }), false)
    assert.ok(host.play.requested(...asked[0]))
    assert.equal(host.play.requested(...asked[0]), false)
    assert.equal(host.play.taken(), true)
    host.others.push({ slot: 1, cycle: { id: 3 } })
    host.draw()
    assert.equal(host.play.target(), undefined)
    assert.ok(play.match(host.sent.at(-1)))
    assert.ok(play.park())
    assert.ok(host.play.requested(...asked[1]))
    host.others.length = 0
    host.draw()
    assert.equal(host.play.target()?.id, 3)
    assert.ok(!host.play.target().steal)
    assert.ok(host.scene.children.at(-1).getObjectByName('Frame'))
    host.play.fresh()
    assert.equal(host.play.taken(), false)
  }
})

test('walk a bike out of every stand, back up, pivot, ride and switch back to pushing', () => {
  const { s, play, approach, draw } = rider()
  for (const id of racks.keys()) {
    play.fresh()
    approach(id, id === 2 ? 1 : -1)
    assert.ok(play.mount(id, true), 'stand ' + id)
    const p = s.seat.cycle, start = { ...p }
    assert.ok(p.push)
    play.drive(.55, 0, -1, true)
    assert.ok(distance(p, start) > .65 && distance(p, start) < 1)
    assert.ok(p.wheel > 1 && !p.pedalling && !p.crank)
    play.drive(.7, 0, 1)
    const after = { ...p }
    assert.ok(distance(p, start) < .22)
    play.drive(.12, 1, 0)
    assert.ok(p.yaw !== after.yaw && distance(p, after) === 0)
    assert.ok(play.push(false))
    assert.ok(!p.push)
    assert.ok(play.push(true))
    assert.ok(play.park())
    draw()
    assert.equal(play.target()?.id, id)
  }
})

test('both bicycles by the Milka terrace can be picked out, walked through the rope opening and ridden', () => {
  const { s, play, approach, draw, player } = rider()
  for (const id of [4, 5]) {
    play.fresh()
    approach(id, 1)
    assert.ok(!player.start(s.x, s.z, 0).error)
    assert.equal(play.target()?.id, id)
    assert.ok(play.mount(id, true))
    const from = { x: s.x, z: s.z }
    play.drive(.55, 0, -1, false)
    assert.ok(distance(s, from) > .8)
    assert.ok(play.push(false))
    assert.ok(play.park())
    draw()
    assert.equal(play.target()?.id, id)
    assert.ok(play.mount(id))
    assert.ok(play.park())
  }
})
