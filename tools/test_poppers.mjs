import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { food, foodIds, mealPose, mealTime, remainder, swallow } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { pocket } from '../src/pocket.js'
import { aimOf, burst, fallsTo, flakeAt, flakes, links, popperId, popperPack, streamers } from '../src/popperPlan.js'
import { popperPlay } from '../src/popperPlay.js'
import { drawnRooms } from '../src/rooms.js'
import { surfaces } from '../src/surfaces.js'
import { popperStand, sunAction } from '../src/sunPlan.js'
import { shopPoint } from '../src/shopPlan.js'
import { tossPlay } from '../src/toss.js'
import { along, readThing, writeThing } from '../src/tossPlan.js'
import { crackerLevel, crackerNoise } from '../src/crackerSound.js'
import { eyeHeight } from '../src/walk.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { popperView } = await import('../src/popperView.js')
const { foodModel } = await import('../src/foodModel.js')
const { thingModel } = await import('../src/thingView.js')
const { trailWalker } = await import('../src/trailWalker.js')
const { carried } = await import('../src/items.js')

const dice = (seed = 7) => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const flat = { climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), waterAt: () => {}, surface: () => 0, wallAt: () => false, snowBlocked: () => false, room: () => null, roofTop: () => -Infinity }
function party(state = {}, ground = {}, friends = [], more = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1, ...state }, player = { ...flat, ...ground }
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null), lying = new Map(), heard = [], clung = [], startled = []
  let id = 0, toss, meals, poppers
  const hold = item => { s.food = item; meals.held(); toss.changed() }
  meals = foodPlay({ s, player, bag, inside: () => false, hold, sound: kind => heard.push(kind), pop: () => poppers.pop() })
  toss = tossPlay({ s, player, bag, hold, stop: () => meals.release(), drops: () => lying, send(item) { lying.set(++id, readThing(writeThing(item))); return true }, remove: n => lying.delete(n), sound: kind => heard.push(kind), random: () => .37, bins: [] })
  poppers = popperPlay({ s, player, friends: () => friends, sound: (kind, at) => heard.push([kind, at]), cling: (...hit) => clung.push(hit), heard: (at, who) => startled.push(who), random: dice(), ...more })
  const run = time => { for (let t = 0; t < time - 1e-9; t += 1 / 60) { toss.step(1 / 60); meals.step(1 / 60); poppers.step(1 / 60) } }
  const give = (n = 1) => { for (let i = 0; i < n; i++) bag.buyFood(popperId); hold(popperId) }
  return { s, bag, lying, heard, clung, startled, poppers, meals, toss, run, give, bangs: () => heard.filter(([kind]) => kind === 'popper').length }
}

test('the upstairs till has them at the left end of the row, from wherever there is room to stand', () => {
  for (const [u, d] of [[popperStand.x, 3.9], [popperStand.x - .4, 4.1], [popperStand.x + .5, 3.7]]) {
    const [x, z] = shopPoint(u, -d), [tx, tz] = shopPoint(popperStand.x - .02, -popperStand.d)
    const s = { mode: 'walk', x, z, yaw: Math.atan2(x - tx, z - tz), pitch: .3, sunUpper: true, jump: 0 }
    assert.equal(sunAction(s), 'poppers', `${u} ${d}`)
    assert.notEqual(sunAction({ ...s, yaw: s.yaw + Math.PI }), 'poppers')
    assert.notEqual(sunAction({ ...s, sunUpper: false }), 'poppers')
  }
})

test('one press pulls the string of one, and the next comes to hand by itself', () => {
  const c = party()
  c.give(popperPack)
  assert.equal(c.bag.amount(popperId), popperPack)
  assert.ok(c.meals.press())
  c.meals.release()
  c.run(swallow.pop - .05)
  assert.equal(c.bangs(), 0, 'the hand has to get to the string first')
  c.run(.1)
  assert.equal(c.bangs(), 1)
  assert.equal(c.bag.amount(popperId), popperPack - 1)
  c.run(5)
  assert.equal(c.bangs(), 1)
  assert.equal(c.s.food, popperId)
  assert.equal(c.s.foodLeft, 1)
  // Holding on goes through the rest of them, and the empty tube is what remains.
  c.meals.press()
  c.run(5 * (mealTime.pop + .5) + 1)
  assert.equal(c.bangs(), popperPack)
  assert.equal(c.bag.amount(popperId), 0)
  assert.equal(c.s.food, remainder(popperId))
  assert.equal(c.bag.amount(remainder(popperId)), popperPack)
  c.run(3)
  assert.equal(c.bangs(), popperPack)
})

test('putting it away before the pull keeps it whole', () => {
  const c = party()
  c.give()
  c.meals.press()
  c.run(.3)
  c.s.swimming = true
  c.run(1)
  assert.equal(c.bangs(), 0)
  assert.equal(c.bag.amount(popperId), 1)
})

test('paper flies ahead, up and out, and every piece ends on the ground', () => {
  const eyes = { yaw: .7, pitch: 0 }, aim = aimOf(eyes), out = burst({ x: 0, y: 1.6, z: 0 }, aim, dice(), { wind: [0, 0] })
  assert.ok(Math.abs(Math.hypot(aim.x, aim.y, aim.z) - 1) < 1e-9 && aim.y > .2)
  assert.equal(out.flakes.length, flakes)
  assert.equal(out.streamers.length, streamers)
  assert.ok(out.streamers.every(r => r.links.length === links))
  for (const p of out.flakes) {
    const t = fallsTo(p, 0), at = flakeAt(p, t)
    assert.ok(Math.abs(at.y) < .01, `${at.y}`)
    assert.ok(t > .8 && t < 6, `${t}`)
    const ahead = at.x * -Math.sin(eyes.yaw) + at.z * -Math.cos(eyes.yaw)
    assert.ok(ahead > .4 && ahead < 4.6, `${ahead}`)
  }
  // Looking straight up it comes down around you, and looking down it goes down.
  assert.ok(aimOf({ yaw: 0, pitch: -1.5 }).y > .99)
  assert.ok(aimOf({ yaw: 0, pitch: 1.4 }).y < -.9)
})

test('walls, ceilings, floors, water and snow stop the paper where they are', () => {
  const pop = (state, ground) => { const c = party(state, ground), p = c.poppers.pop(); c.run(.2); return p }
  const all = p => [...p.flakes, ...p.streamers.flatMap(r => r.links)], end = p => flakeAt(p, p.lands)
  // Also a wall that is no thicker than a plank.
  for (const p of all(pop({}, { wallAt: (x, y, z) => z < -1.6 && z > -1.85 }))) for (let t = 0; t < p.lands; t += .05) assert.ok(flakeAt(p, t).z > -1.85)
  const room = { room: (x, y, z) => Math.abs(x) < 2 && Math.abs(z) < 2 ? { name: 'room', floor: 3, ceiling: 5.5 } : null, snowBlocked: (x, y, z) => Math.abs(x) > 2 || Math.abs(z) > 2, surface: () => 3 }
  for (const p of all(pop({ pitch: -1.2 }, room))) {
    for (let t = 0; t < p.lands; t += .05) assert.ok(flakeAt(p, t).y < 5.5)
    const { x, y, z } = end(p)
    assert.ok(Math.abs(x) < 2.2 && Math.abs(z) < 2.2 && y >= 3 && y < 3.03, `${x} ${y} ${z}`)
  }
  for (const p of all(pop({}, { waterAt: () => ({ level: .4, depth: 2 }), surface: () => -1.6 }))) assert.ok(p.land >= .4 && p.land < .42)
})

// A flat with a wall across it, a doorway in the wall and a table in front. Its
// carpet has as many threads as a real one here has faces.
function flatScene({ threads = 0 } = {}) {
  const scene = new T.Scene(), skin = new T.MeshLambertMaterial(), box = (w, h, d, x, y, z) => scene.add(new T.Mesh(new T.BoxGeometry(w, h, d).translate(x, y, z), skin))
  box(8, .2, 8, 0, 2.9, 0)
  box(8, .2, 8, 0, 5.8, 0)
  box(3, 2.6, .1, -1.6, 4.3, -2)
  box(2.6, 2.6, .1, 2.6, 4.3, -2)
  box(1, .75, .8, -.7, 3.375, -1.2)
  if (threads) scene.add(new T.Mesh(new T.PlaneGeometry(6, 6, threads, threads).rotateX(-Math.PI / 2).translate(0, 3.01, 0), skin))
  scene.updateMatrixWorld()
  const index = surfaces(scene)
  while (!index.prepare(20));
  return { index, rooms: drawnRooms(index), ground: { room: (x, y, z) => Math.abs(x) < 4 && Math.abs(z) < 4 ? { name: 'flat', floor: 3, ceiling: 5.7 } : null, surface: () => 3 } }
}

test('in a furnished room it stops at the drawn walls, flies through a doorway and lands on the table', () => {
  const { rooms, ground } = flatScene(), end = p => flakeAt(p, p.lands), fly = state => {
    const c = party(state, ground, [], { rooms }), p = c.poppers.pop()
    c.run(.3)
    return [...p.flakes, ...p.streamers.flatMap(r => r.links)]
  }
  const ahead = fly({ x: -1 })
  assert.ok(ahead.every(p => end(p).z > -2.02), 'nothing comes through the wall')
  const table = ahead.filter(p => p.land > 3.74 && p.land < 3.77)
  assert.ok(table.length > 6, `${table.length} on the table`)
  assert.ok(table.every(p => Math.abs(end(p).x + .7) < .52 && Math.abs(end(p).z + 1.2) < .42))
  assert.ok(ahead.every(p => table.includes(p) || p.land < 3.03))
  assert.ok(fly({ x: .6, z: -.4 }).filter(p => end(p).z < -2.1).length > 60, 'the doorway is open')
  // With a wall right in front of the hand it does not start behind it.
  assert.ok(fly({ x: -1, z: -1.7 }).every(p => end(p).z > -2.02))
})

test('a room full of detail is looked at in small steps, and in time', () => {
  // Time goes by with the columns that are gathered, half a millisecond for each.
  let time = 0, sets = 0
  const { index, ground } = flatScene({ threads: 260 }), slow = { get ready() { return true }, collect(...box) { time += .5; return index.collect(...box) } }, rooms = drawnRooms(slow)
  const c = party({ x: .6 }, ground, [], { clock: () => time, rooms: { columns: (...where) => { sets++; return rooms.columns(...where) } } })
  c.give()
  c.meals.press()
  let last = 0, most = 0, pop
  for (let t = 0; t < 2; t += 1 / 60) {
    c.run(1 / 60)
    most = Math.max(most, time - last)
    last = time
    pop ??= c.poppers.fresh[0]
    if (pop) for (const p of pop.flakes) assert.ok(p.lands < Infinity || flakeAt(p, c.poppers.now - pop.born).y > 3.05, 'it is known before it gets there')
  }
  assert.equal(sets, 1)
  assert.ok(time > 12, `${time}`)
  assert.ok(most <= 5, `${most} at once`)
  assert.ok(pop.flakes.every(p => p.lands < Infinity))
})

test('friends see and hear it from the pose they are sent anyway', () => {
  const friend = { slot: 2, x: 0, y: 0, z: -3, yaw: Math.PI, pitch: 0, crouch: 0, food: popperId, left: 1, eating: true }, c = party({}, {}, [friend])
  c.run(swallow.pop - .05)
  assert.equal(c.bangs(), 0)
  c.run(.1)
  assert.equal(c.bangs(), 1)
  // It flies the way they look, and they do not jump at their own bang.
  assert.ok(c.poppers.fresh[0].z > -3 && c.poppers.fresh[0].aim.z > .8)
  assert.deepEqual(c.startled, [2])
  friend.left = 0
  c.run(2)
  assert.equal(c.bangs(), 1)
  friend.eating = false
  c.run(.4)
  Object.assign(friend, { eating: true, left: 1 })
  c.run(1)
  assert.equal(c.bangs(), 2)
  // Somebody who comes into sight afterwards has pulled it already.
  const late = party({}, {}, [{ ...friend, slot: 3, left: 0 }])
  late.run(2)
  assert.equal(late.bangs(), 0)
})

test('two friends who pull a string in the same slot each have their own timing', () => {
  const pulling = () => ({ slot: 2, visit: {}, x: 0, y: 0, z: -3, yaw: Math.PI, pitch: 0, food: popperId, left: 1, eating: true })
  const friends = [pulling()], c = party({}, {}, friends)
  c.run(.4)
  friends[0] = pulling()
  c.run(.2)
  assert.equal(c.bangs(), 0)
  friends[0] = { ...friends[0], pitch: .1 }
  c.run(.4)
  assert.equal(c.bangs(), 1)
  friends[0] = pulling()
  c.run(.6)
  assert.equal(c.bangs(), 2)
})

test('confetti in flight cannot follow someone home or catch the next visitor', () => {
  for (const change of [null, { visit: {} }, { x: 8 }, { y: 4 }, { swimming: true }, { yaw: 0 }]) {
    const near = { slot: 1, visit: {}, x: 0, y: 0, z: -2, yaw: Math.PI, pitch: 0 }
    const friends = [near], c = party({}, {}, friends)
    c.poppers.pop()
    if (change) friends[0] = { ...near, ...change }
    else friends.pop()
    c.run(4)
    assert.equal(c.clung.length > 0, change?.yaw === 0, JSON.stringify(change))
  }
})

test('confetti stays on whoever it was meant for, and drops off after a while', () => {
  const near = { slot: 1, x: 0, y: 0, z: -2, yaw: Math.PI, pitch: 0, crouch: 0 }, behind = { ...near, slot: 2, z: 2 }, c = party({}, {}, [near, behind])
  c.poppers.pop()
  c.run(4)
  assert.ok(c.clung.length >= 4 && c.clung.length <= 14, `${c.clung.length}`)
  assert.ok(c.clung.every(([slot, color]) => slot === 1 && Number.isInteger(color)))
  const walker = trailWalker(new T.Scene(), 0x445566, false), p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0 }
  walker.update(p, 1 / 60, 1, undefined, true)
  const mesh = () => { const list = []; walker.root.traverse(o => o.isInstancedMesh && list.push(o)); return list }, showing = () => mesh().some(o => o.visible), random = dice(3)
  let missed = 0
  // Shot from in front, for somebody who looks along -z.
  const from = { x: .1, y: 1.6, z: -2.5 }
  for (let i = 0; i < 40; i++) if (!walker.dust(0xff0000, from, random)) missed++
  assert.ok(missed < 4, `${missed}`)
  assert.ok(mesh().length > 1 && mesh().length <= 4, 'the hat, the coat and the sleeves')
  // Every piece lies on top of something, for each of the hats.
  const m = new T.Matrix4(), v = new T.Vector3(), n = new T.Vector3()
  let facing = 0, all = 0
  walker.root.updateMatrixWorld(true)
  for (const set of mesh()) for (let i = 0; i < 14; i++) {
    set.getMatrixAt(i, m)
    if (!m.elements[0] && !m.elements[5] && !m.elements[10]) continue
    all++
    v.setFromMatrixPosition(m).applyMatrix4(set.matrixWorld)
    if (n.setFromMatrixColumn(m.premultiply(set.matrixWorld), 2).normalize().dot(new T.Vector3(.1, 1.6, -2.5).sub(v).normalize()) > .1) facing++
    assert.ok(v.y > 1.1 && v.y < 2.15 && Math.hypot(v.x, v.z) < .36, `${v.x} ${v.y} ${v.z}`)
  }
  walker.update(p, 20, 1)
  assert.ok(showing())
  walker.update(p, 90, 1)
  assert.ok(!showing())
  assert.ok(facing > .7 * all, `${facing} of ${all} can be seen from there`)
  walker.dust(0xff0000, from, random)
  walker.dust(0xff0000, from, random)
  walker.update({ ...p, swimming: true, depth: 1.5 }, 1 / 60, 1)
  assert.ok(!showing(), 'the lake washes it off')
  walker.update(p, 1 / 60, 1)
  for (let i = 0; i < 8; i++) walker.dust(0xff0000, from, random)
  assert.ok(showing())
  walker.update(null)
  walker.update(p, 1 / 60, 1)
  assert.ok(!showing(), 'the next visitor wears a clean hat')
})

test('it can be handed over, thrown and picked up unused', () => {
  const c = party()
  c.give(2)
  c.toss.press()
  c.run(.5)
  c.toss.release()
  c.run(.6)
  const [item] = c.lying.values()
  assert.equal(item.k, popperId)
  assert.equal(item.r, 1)
  assert.equal(c.bag.amount(popperId), 1)
  assert.equal(c.bangs(), 0)
  assert.ok(Number.isFinite(along(item, 1, {}).y))
  const lying = thingModel(item)
  assert.ok(lying.userData.half < .05, 'it lies on its side')
})

test('the string and the frill change with the bang', () => {
  const parts = model => model.group.children.map(o => o.visible)
  const whole = foodModel(popperId), spent = foodModel(remainder(popperId))
  whole.show(1, false)
  assert.deepEqual(parts(whole), [true, true, false, true])
  whole.show(0, true)
  assert.deepEqual(parts(whole), [true, false, true, false])
  assert.deepEqual(parts(spent), parts(whole))
  // The hand is on the string before it comes out, and has gone at the end.
  const pull = mealPose('pop', swallow.pop), rest = mealPose('pop', mealTime.pop)
  assert.ok(pull.reach > .95 && pull.raise > .95 && pull.twist > .8)
  assert.ok(rest.reach === 0 && rest.raise === 0)
})

test('the tab follows the string and each torn rim settles independently', () => {
  const one = foodModel(popperId), other = foodModel(popperId)
  const cord = one.group.getObjectByName('string'), rim = one.group.getObjectByName('torn')
  const rest = one.lips.clone(), tab = new T.Vector3(0, rest.y - cord.position.y, 0)
  one.animate(swallow.pop - .01)
  assert.ok(one.lips.x < -.03)
  assert.ok(cord.localToWorld(tab).distanceTo(one.lips) < 1e-6)
  assert.deepEqual(other.lips, rest)
  one.animate(swallow.pop + .01)
  one.show(0, true)
  assert.ok(rim.visible && rim.scale.y > 1 && !cord.visible)
  assert.equal(other.group.getObjectByName('torn').scale.y, 1)
  one.animate(Infinity)
  one.show(1)
  assert.equal(rim.scale.y, 1)
  assert.ok(one.lips.distanceTo(rest) < 1e-6 && cord.visible)
})

test('confetti is drawn in one piece and the oldest makes room', () => {
  const scene = new T.Scene(), draw = popperView(scene, false), c = party()
  for (let i = 0; i < 40; i++) {
    c.poppers.pop()
    c.run(.25)
    draw(c.poppers)
  }
  c.run(9)
  draw(c.poppers)
  const [paper, ribbons] = draw.group.children.filter(o => o.name !== 'x' && (o.isInstancedMesh || o.geometry.index?.count > 100))
  assert.equal(paper.count, 3000)
  const m = new T.Matrix4(), v = new T.Vector3()
  for (let i = 0; i < paper.count; i++) {
    paper.getMatrixAt(i, m)
    v.setFromMatrixPosition(m)
    assert.ok(v.y >= 0 && v.y < .02 && Math.hypot(v.x, v.z) < 7, `${v.x} ${v.y} ${v.z}`)
  }
  const { position, normal } = ribbons.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    assert.ok(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)))
    assert.ok(Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 1e-3)
    assert.ok(position.getY(i) >= 0 && position.getY(i) < .03)
  }
  assert.equal(c.poppers.step(1 / 60), false, 'nothing moves any more, so nothing has to be drawn')
})

test('with less motion the paper simply lies there, as soon as it is known where', () => {
  const { rooms, ground } = flatScene(), scene = new T.Scene(), draw = popperView(scene, true)
  // Every look takes so long that only a few pieces are found in one step.
  let time = 0
  const c = party({ x: .6 }, ground, [], { rooms, clock: () => time += .3 })
  c.poppers.pop()
  const [paper, ribbons] = draw.group.children.filter(o => o.isInstancedMesh || o.geometry.index?.count > 100), m = new T.Matrix4(), v = new T.Vector3()
  const check = () => {
    const { position } = ribbons.geometry.attributes
    assert.ok(position.array.every(Number.isFinite), 'streamers have a place')
    if (!paper.visible) return false
    for (let i = 0; i < paper.count; i++) {
      paper.getMatrixAt(i, m)
      v.setFromMatrixPosition(m)
      assert.ok(v.y >= 3 && v.y < 3.8, `${v.x} ${v.y} ${v.z}`)
    }
    return true
  }
  let seen = 0
  for (let i = 0; i < 400; i++) {
    c.run(1 / 60)
    draw(c.poppers)
    if (check()) seen ||= i + 1
  }
  assert.ok(seen > 1 && seen < 400, `${seen}`)
  assert.equal(paper.count, flakes)
})

test('a small soft clap, much quieter than a banger', () => {
  for (const kind of ['popper', 'popperInside']) {
    const wave = crackerNoise(kind), rate = 32000, loud = (a, b) => Math.sqrt(wave.slice(a * rate, b * rate).reduce((n, v) => n + v * v, 0) / ((b - a) * rate))
    assert.ok(wave.every(Number.isFinite))
    assert.ok(loud(0, .03) > 4 * loud(.2, .4), kind)
    assert.ok(loud(.03, .2) > .004, 'and the paper after it')
  }
  assert.ok(crackerLevel('popper', 1) < .7 * crackerLevel('pop', 1))
  assert.equal(crackerLevel('popper', 200), 0)
})

test('the bag names it, says how it works and keeps it behind everything that was there before', () => {
  const c = party()
  c.give(3)
  const [item] = carried(c.s, c.bag).filter(i => i.id === popperId)
  assert.equal(item.count, 3)
  assert.match(item.use, /верёвочку|string/)
  assert.ok(item.held && item.key)
  // Friends with an older page know every other number. Whatever is new goes behind it.
  assert.deepEqual(foodIds.slice(475, 478), [popperId, 'rest-' + popperId, 'verevka'])
  assert.equal(food(popperId).price, 0)
  assert.equal(eyeHeight(c.s) > 1.5, true)
})
