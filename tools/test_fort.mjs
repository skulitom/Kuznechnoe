import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flatStep } from '../src/flatPlan.js'
import { restingPlaces } from '../src/flatSeats.js'
import { forageSounds } from '../src/forageSound.js'
import { apply, blocks, canLift, carried, count, dens, fits, flatAt, fresh, heldBy, homes, inFront, joints, level, long, pose, readDeed, readFort, span, thick, wide, writeDeed, writeFort } from '../src/fortPlan.js'
import { fortPlay } from '../src/fortPlay.js'
import { sofaCushions } from '../src/fortView.js'
import { batch } from '../src/shopBatch.js'
import { softShapes } from '../src/flatSoft.js'
import { cast, surfaces } from '../src/surfaces.js'
import { spot } from '../src/teaPlan.js'

const floor = spot([0, 0]).y
const up = (x, d, turn) => ({ at: 'up', x, d, turn })
// Takes the ones behind off first, as anybody has to.
function build(...pieces) {
  const list = fresh(), order = [3, 0, 4, 1, 5, 2]
  pieces.forEach((piece, k) => {
    assert.ok(apply(list, { act: 'lift', n: order[k] }, 0), 'lift ' + order[k])
    assert.ok(apply(list, { act: 'put', n: order[k], piece }, 0), JSON.stringify(piece))
  })
  return list
}
const walls = [up(1.55, 4.5, 2), up(1.55, 4.5 + span, 2)], roof = { at: 'roof', x: 1.55, d: 4.5 + span / 2, turn: 2 }

test('six cushions come off the sofa, and those behind go first', () => {
  const list = fresh()
  assert.equal(count, 6)
  assert.ok(!canLift(list, 0) && canLift(list, 3))
  assert.ok(!apply(list, { act: 'lift', n: 0 }, 0))
  assert.ok(apply(list, { act: 'lift', n: 3 }, 0))
  assert.ok(!apply(list, { act: 'lift', n: 0 }, 0), 'both arms are full')
  assert.ok(!apply(list, { act: 'lift', n: 3 }, 1), 'nobody pulls it out of my arms')
  assert.ok(apply(list, { act: 'lift', n: 4 }, 1), 'a friend takes the next')
  assert.ok(apply(list, { act: 'home', n: 3 }, 0) && !apply(list, { act: 'home', n: 4 }, 0))
  assert.equal(heldBy(list, 1), 4)
})

test('two walls carry a roof, and it comes down flat when one is taken away', () => {
  const list = build(...walls)
  assert.ok(!fits(list, { ...roof, d: 5.6 }), 'a roof needs something under both ends')
  const list2 = build(...walls, roof)
  assert.equal(level(list2, 4), long + thick / 2)
  assert.equal(dens(list2).length, 1)
  apply(list2, { act: 'lift', n: 0 }, 0)
  assert.equal(list2[4].at, 'flat')
  assert.equal(level(list2, 4), thick / 2)
  assert.equal(dens(list2).length, 0)
  // A wall and an end do as well.
  assert.ok(carried(build(walls[0], up(1.55 - (wide + thick) / 2, 4.5 + span / 2, 3)), roof).holds)
})

test('a falling roof clears the wall left standing, whichever support is lifted', () => {
  for (const n of [0, 3]) {
    const list = build(...walls, roof)
    assert.ok(apply(list, { act: 'lift', n }, 0))
    assert.equal(list[4].at, 'flat')
    assert.ok(fits(list, list[4], 4))
    assert.deepEqual(readFort(writeFort(list)), list)
    assert.deepEqual(list[n === 0 ? 3 : 0], walls[n === 0 ? 0 : 1])
  }
})

test('a falling roof finds the narrow landing in the kitchen or returns to the sofa if boxed in', () => {
  const near = build(up(2.8, -3.6, 1), up(2.05, -3.6, 1), { at: 'roof', x: 2.425, d: -3.6, turn: 1 })
  assert.ok(apply(near, { act: 'lift', n: 3 }, 2))
  assert.equal(near[4].at, 'flat')
  assert.ok(fits(near, near[4], 4))
  assert.deepEqual(readFort(writeFort(near)), near)
  const tight = build(up(.8, -4.4, 1), up(1.55, -4.4, 1), { at: 'roof', x: 1.175, d: -4.4, turn: 1 },
    up(.8, -3.74, 1), up(1.925, -4.005, 2), up(1.265, -4.005, 2))
  assert.ok(apply(tight, { act: 'lift', n: 3 }, 2))
  assert.equal(tight[4].at, 'home')
  assert.equal(heldBy(tight, 2), 3)
})

test('a corner can support a roof only where there is room for the whole cushion', () => {
  const list = build(up(.05, 1.65, 0), up(-.345, 2.025, 1))
  const cramped = { at: 'roof', x: .05, d: 2.025, turn: 0 }
  assert.ok(carried(list, cramped).holds)
  assert.ok(!fits(list, cramped))
  assert.ok(!joints(list, 4).some(p => p.at === 'roof' && p.x === cramped.x && p.d === cramped.d && p.turn === cramped.turn))
})

test('everything next to a wall that is offered really fits, and makes a closed house', () => {
  const list = build(...walls, roof), spots = joints(list, 1)
  assert.ok(spots.length > 5 && spots.every(p => fits(list, p, 1)))
  const end = spots.find(p => p.at === 'up' && p.turn % 2 && Math.abs(p.d - roof.d) < 0.01 && p.x < 1.55)
  assert.ok(end, 'the end of the house')
  const bed = joints(build(...walls), 5).find(p => p.at === 'flat' && Math.abs(p.d - roof.d) < 0.01)
  assert.ok(bed && bed.turn % 2, 'a floor lies lengthways between the walls')
  const shut = build(...walls, roof, end)
  assert.deepEqual(dens(shut)[0].ways.map(w => w.shut), [true, false])
  // One more roof lengthens it.
  const longer = build(...walls, up(1.55 - wide, 4.5, 2), up(1.55 - wide, 4.5 + span, 2), roof, { ...roof, x: 1.55 - wide })
  assert.equal(dens(longer).length, 2)
})

test('nothing is put into furniture, walls or each other', () => {
  const list = build(...walls)
  for (const [x, d] of [[0.85, 6.1], [2.8, 3.8], [-0.3, 6], [3.2, 5], [1.55, 4.55], [9, 9]]) assert.ok(!fits(list, up(x, d, 0)), `${x} ${d}`)
  assert.ok(!fits(list, { at: 'flat', x: 1.55, d: 4.5, turn: 0 }), 'not through a wall')
  const me = { x: 1.5, d: 3.7, fx: 0, fd: 1 }, stands = inFront(fresh(), 3, me), lies = inFront(fresh(), 3, { ...me, down: true })
  assert.deepEqual([stands.at, stands.turn, lies.at], ['up', 2, 'flat'])
  assert.ok(stands.d > 4.5 && lies.d < 4.5)
})

test('a cushion spanning two neighbours rests on the highest support and settles when it moves', () => {
  const flat = x => ({ at: 'flat', x, d: 4.5, turn: 0 })
  // Cushion 4 bridges two side by side. Then it rests on the upper
  // end of a staircase where it only overlaps cushion 3.
  const bridge = build(flat(.95), flat(1.95), flat(1.45))
  assert.equal(level(bridge, 4), thick / 2 + thick)
  const stairs = build(flat(1.45), flat(.95), flat(1.95))
  assert.equal(level(stairs, 3), thick / 2 + thick)
  assert.equal(level(stairs, 4), thick / 2 + 2 * thick)
  assert.ok(apply(stairs, { act: 'lift', n: 0 }, 0))
  assert.equal(level(stairs, 3), thick / 2)
  assert.equal(level(readFort(writeFort(stairs)), 4), thick / 2 + thick)
})

test('walls and roofs are in the way, a cushion on the floor is not', () => {
  const list = build(...walls, roof)
  assert.ok(blocks(list, 1.55, 4.5) && blocks(list, 1.55, 4.87) && blocks(list, 1.3, 4.35))
  assert.ok(!blocks(list, 1.55, 4.2) && !blocks(list, 2.2, 4.9))
  assert.ok(!blocks(build({ at: 'flat', x: 1.5, d: 4.2, turn: 0 }), 1.5, 4.2))
})

test('the state survives the wire, and nonsense does not', () => {
  const list = build(...walls, roof)
  apply(list, { act: 'lift', n: 5 }, 2)
  assert.deepEqual(readFort(writeFort(list)), list)
  assert.ok(writeFort(list).length < 100)
  for (const bad of [undefined, 4, '', 'h h h', 'h h h h h x', 'h h h h h c4', 'h h h h h u1,2,9', 'h h h h h u99999,2,1', 'h '.repeat(300)]) assert.equal(readFort(bad), undefined, String(bad))
  for (const deed of [{ act: 'lift', n: 3 }, { act: 'home', n: 0 }, { act: 'put', n: 2, piece: up(-0.12, 4.5, 3) }]) assert.deepEqual(readDeed(writeDeed(deed)), deed)
  for (const bad of ['lift', 'lift 6', 'lift 1 u1,2,3', 'put 1', 'put 1 x1,2,3', 'burn 1']) assert.equal(readDeed(bad), undefined, bad)
})

// Somebody in the lounge, by default alone.
function builder({ slot = 0, mates = [], ...links } = {}) {
  const heard = [], sent = [], s = { mode: 'walk', yaw: 0, pitch: 0, stairStep: flatStep, seat: null, eye: 1.6 }
  const offBy = p => {
    const dx = p.x - s.x, dy = p.y - floor - s.eye, dz = p.z - s.z, far = Math.hypot(dx, dy, dz)
    return Math.acos(Math.min(1, (Math.cos(s.pitch) * (-Math.sin(s.yaw) * dx - Math.cos(s.yaw) * dz) - Math.sin(s.pitch) * dy) / far))
  }
  const player = { toggleSeat(_, seat) { if (seat) Object.assign(s, { seat, x: seat.x, z: seat.z, yaw: seat.yaw }); else { Object.assign(s, seat ?? s.seat.exit); s.seat = null } } }
  const play = fortPlay({ s, player, offBy, friends: () => mates, slot: () => slot, sound: (kind, where) => { assert.ok([where.x, where.z].every(Number.isFinite), kind); heard.push(kind) }, send: text => sent.push(text), ...links })
  const look = (from, to, y) => {
    const a = spot(from), b = spot(to, y)
    Object.assign(s, { x: a.x, z: a.z, yaw: Math.atan2(a.x - b.x, a.z - b.z), pitch: Math.atan2(floor + s.eye - b.y, Math.hypot(a.x - b.x, a.z - b.z)) })
  }
  return { s, play, look, heard, sent, act: () => play.target()?.act }
}
const back = [[0.8, 5.4], [-0.44, 5.77], 0.72], seat = [[0.75, 5.45], [-0.12, 5.77], 0.45], back2 = [[0.47, 5.5], [-0.44, 6.65], 0.72]

test('one person builds a house and crawls into it', () => {
  const me = builder()
  me.look([1.5, 4.6], [1.5, 6], 1.6)
  assert.equal(me.act(), undefined, 'nothing is offered to somebody who only looks round')
  me.look(...back)
  assert.equal(me.play.use(), 'lift')
  assert.ok(me.play.carrying())
  me.look([1.55, 3.45], [1.55, 4.5], 0.4)
  assert.equal(me.play.use(), 'put')
  me.look(...seat)
  assert.equal(me.play.use(), 'lift')
  me.look([2.05, 5.4], [1.55, 5.25], 0.4)
  assert.equal(me.play.use(), 'put')
  assert.ok(Math.abs(me.s.fort.list[0].d - me.s.fort.list[3].d - span) < 0.002, 'it went to the other side of the room for a roof')
  me.look(...back2)
  assert.equal(me.play.use(), 'lift')
  me.look([2.1, 5.8], [1.55, 4.875], 0.95)
  assert.equal(me.play.target().piece.at, 'roof')
  assert.equal(me.play.use(), 'put')
  me.look([2.45, 5], [1.55, 4.875], 0.42)
  assert.equal(me.act(), 'in')
  me.play.use()
  assert.equal(me.s.seat.den, 4)
  assert.ok(me.s.seat.y - floor + me.s.seat.eye < long, 'the head fits under the roof')
  const inside = flatAt(me.s.x, me.s.z), out = flatAt(me.s.x - Math.sin(me.s.yaw), me.s.z - Math.cos(me.s.yaw))
  assert.ok(out.x > inside.x + 0.9, 'looking out of the end I came in by')
  me.play.step(0.05)
  assert.ok(me.s.seat)
  // A friend pulls out a wall.
  assert.ok(me.play.requested('lift 3', { ...spot([1.6, 3.9]) }, 1))
  me.play.step(0.05)
  assert.equal(me.s.seat, null)
  assert.ok(me.heard.every(kind => forageSounds.includes(kind)))
})

test('a crawl uses the latest seat even if the invitation is still on screen', () => {
  const mates = [], me = builder({ mates })
  me.s.fort.list = build(...walls, roof)
  me.look([2.45, 5], [1.55, 4.875], .42)
  const offer = me.play.target()
  assert.equal(offer.act, 'in')
  const sitting = { ...spot([roof.x, roof.d], .02), low: true, seatYaw: 0 }
  mates.push({ slot: 1, ...spot([2.45, 5]), told: sitting })
  assert.notEqual(me.act(), 'in')
  assert.ok(!me.play.use(offer))
  assert.equal(me.s.seat, null)
  Object.assign(mates[0], sitting, { told: { ...sitting, y: floor - 3 } })
  assert.equal(me.play.use(), 'in')
})

test('when two friends crawl in together only one stays under that roof', () => {
  for (const slot of [1, 3]) {
    const mates = [], me = builder({ slot, mates, guest: () => true })
    me.s.fort.list = build(...walls, roof)
    me.look([2.45, 5], [1.55, 4.875], .42)
    const { x, z } = me.s
    assert.equal(me.play.use(), 'in')
    mates.push({ slot: 2, x, z, told: { ...spot([roof.x, roof.d], .02), low: true, seatYaw: 0 } })
    me.play.step(.05)
    if (slot === 1) assert.equal(me.s.seat.den, 4)
    else {
      assert.equal(me.s.seat, null)
      assert.deepEqual([me.s.x, me.s.z], [x, z])
    }
  }
})

test('moving a roof to the next bay between updates uncovers the original seat', () => {
  const me = builder()
  me.s.fort.list = build(...walls, roof)
  me.look([2.45, 5], [1.55, 4.875], .42)
  const offer = me.play.target()
  assert.equal(me.play.use(offer), 'in')
  const moved = build(...walls.map(p => ({ ...p, x: p.x - wide })), { ...roof, x: roof.x - wide })
  assert.ok(me.play.match(writeFort(moved)))
  me.play.step(.05)
  assert.equal(me.s.seat, null)
  assert.ok(!me.play.use(offer))
})

test('a cushion goes back to the sofa when its bearer leaves the flat, sits down or goes home', () => {
  const me = builder()
  me.look(...back)
  me.play.use()
  me.s.stairStep = 3
  me.play.step(0.05)
  assert.equal(me.s.fort.list[3].at, 'home')
  const mates = [{ slot: 1, ...spot([1.5, 4.5]), yaw: 0 }], host = builder({ mates })
  assert.ok(host.play.requested('lift 3', { ...spot([0.8, 5.4]) }, 1))
  assert.equal(host.play.hands(mates[0]).length, 2)
  host.play.step(0.05)
  assert.equal(host.s.fort.list[3].at, 'held')
  mates.length = 0
  host.play.step(0.05)
  assert.equal(host.s.fort.list[3].at, 'home')
})

test('a guest can return their cushion after their first step downstairs has already arrived', () => {
  const asked = [], near = spot([0.8, 5.4]), mate = { slot: 1, ...near, yaw: 0 }
  const host = builder({ mates: [mate] }), guest = builder({ slot: 1, guest: () => true, ask: text => asked.push(text) })
  assert.ok(host.play.requested('lift 3', near, 1))
  guest.play.match(host.sent.at(-1))
  guest.s.stairStep--
  mate.y -= 3
  guest.play.step(.05)
  assert.equal(asked[0], 'home 3')
  assert.equal(host.play.requested('lift 4', mate, 2), false)
  assert.equal(host.play.requested('put 3 u1550,4500,2', { ...spot([1.55, 3.45]), y: mate.y }, 1), false)
  assert.equal(host.play.requested(asked[0], mate, 2), false, 'only the guest holding it can return it')
  assert.equal(host.play.requested(asked[0], mate, 1), true)
  assert.equal(host.play.requested(asked[0], mate, 1), false)
  guest.play.match(host.sent.at(-1))
  guest.play.step(1)
  assert.equal(guest.play.carrying(), false)
  assert.equal(host.s.fort.list[3].at, 'home')
  assert.deepEqual(asked, ['home 3'])
})

test('friends build together and the host decides', () => {
  const asked = [], host = builder({ mates: [{ slot: 1, ...spot([0.8, 5.4]), yaw: 0 }] }), guest = builder({ slot: 1, guest: () => true, ask: text => asked.push(text) })
  guest.look(...back)
  assert.equal(guest.play.use(), 'lift')
  assert.deepEqual(asked, ['lift 3'])
  assert.equal(guest.s.fort.list[3].at, 'home', 'only once the host agrees')
  const near = spot([0.8, 5.4])
  assert.ok(!host.play.requested('lift 3', { ...near, x: near.x + 9 }, 1) && !host.play.requested('lift 3', { ...near, y: near.y - 3 }, 1))
  assert.ok(host.play.requested('lift 3', near, 1))
  assert.ok(guest.play.match(host.sent.at(-1)))
  assert.ok(guest.play.carrying() && !host.play.carrying())
  guest.look([1.55, 3.45], [1.55, 4.5], 0.4)
  guest.play.use()
  assert.match(asked.at(-1), /^put 3 u/)
  assert.ok(host.play.requested(asked.at(-1), spot([1.55, 3.45]), 1))
  assert.ok(!host.play.requested('put 3 u1550,4500,2', spot([1.55, 3.45]), 1), 'not twice')
})

test('a late lift cannot take a cushion in use by the host or another guest', () => {
  const mates = [], { s, play } = builder({ mates })
  const near = spot([0.8, 5.4]), seated = { ...spot([-0.145, 5.77], .5), seatYaw: 0 }
  s.seat = { ...seated, exit: near }
  assert.equal(play.requested('lift 3', near, 1), false)
  s.seat = null
  mates.push({ slot: 2, ...near, told: seated })
  assert.equal(play.requested('lift 3', near, 1), false, 'use the latest seat even during the sitting animation')
  assert.equal(play.requested('lift 4', near, 1), true, 'the adjoining cushion is free')
  mates[0].told = { ...seated, y: seated.y - 3 }
  assert.equal(play.requested('lift 3', near, 3), true)
})

test('a late seat yields when the cushion under it has already been taken', () => {
  const { s, play } = builder({ slot: 1, guest: () => true })
  const exit = spot([.8, 5.4])
  s.seat = { ...spot([-.145, 5.77], .5), yaw: 0, exit }
  play.match('h h h c0 h h')
  play.step(.05)
  assert.ok(s.seat, 'taking away the back alone still leaves the seat')
  play.match('c2 h h c0 h h')
  play.step(.05)
  assert.equal(s.seat, null)
  assert.deepEqual([s.x, s.z], [exit.x, exit.z])
})

test('nobody sits where the seat has gone', () => {
  const s = { ...spot([1.2, 5]), stairStep: flatStep }, all = restingPlaces(s).couches
  s.fort = { list: fresh() }
  assert.deepEqual(restingPlaces(s).couches, all)
  s.fort.list = build(...walls)
  const left = restingPlaces(s).couches
  assert.equal(left.length, all.length)
  assert.ok(left.some(c => c.name === 'sofa' && c.width < 1))
  apply(s.fort.list, { act: 'lift', n: 4 }, 0); apply(s.fort.list, { act: 'home', n: 4 }, 0)
  s.fort.list[1] = { at: 'held', by: 1 }
  assert.ok(!restingPlaces(s).couches.some(c => c.name === 'sofa'))
})

test('the cushions are drawn where they are, in one piece and without holes in the count', () => {
  const root = new T.Group(), map = new T.Texture()
  const make = group => {
    const b = batch(group), print = () => [map, [0, 0, 1, 1]], flat = { ...b, print, rod: b.cylinder, oval: b.produce }
    return { ...flat, ...softShapes(flat), box: b.box, finish: b.finish }
  }
  const show = sofaCushions(root, make), mesh = root.children.find(m => m.geometry), at = mesh.geometry.attributes.position, before = at.array.slice()
  const list = fresh(), fort = { list, shown: i => pose(list, i) }
  show(fort, 0)
  const scene = new T.Scene().add(root), index = surfaces(scene)
  while (!index.ready) index.prepare(50)
  // A ball that comes along the middle of the lounge, half a metre up.
  const ball = () => cast(index.collect(1, 0, -6, 2, 1, -3), 1.55, 0.5, -3.6, 0, 0, -1, 2)
  assert.equal(ball(), undefined)
  assert.ok(before.every((v, i) => Math.abs(v - at.array[i]) < 1e-4), 'nothing moves while all are at home')
  apply(list, { act: 'lift', n: 3 }, 0)
  apply(list, { act: 'put', n: 3, piece: up(1.55, 4.5, 2) }, 0)
  show(fort, 0)
  const box = new T.Box3(), p = new T.Vector3()
  let moved = 0
  for (let i = 0; i < at.count; i++) if (Math.abs(at.getX(i) - before[3 * i]) > 0.01) { moved++; box.expandByPoint(p.fromBufferAttribute(at, i)) }
  assert.ok(moved > 100 && moved < at.count / 3)
  const size = box.getSize(new T.Vector3())
  assert.ok(box.min.y > -0.02 && Math.abs(size.y - long) < 0.03 && Math.abs(size.x - wide) < 0.06 && size.z < 0.24, JSON.stringify(size))
  assert.ok(Math.abs(-(box.min.z + box.max.z) / 2 - 4.5) < 0.06)
  assert.equal(homes.length, 6)
  const hit = ball()
  assert.ok(Math.abs(hit.distance - 0.83) < 0.06 && !hit.holds, 'what is thrown meets the cushion where it stands now, and paint does not stay on it')
})
