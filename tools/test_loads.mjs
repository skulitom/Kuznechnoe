import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { heavyPlay } from '../src/heavy.js'
import { logHome } from '../src/heavyPlan.js'
import { loadHomes } from '../src/loadPlan.js'
import { loadView } from '../src/loadView.js'
import { boxGap, boxOverlap, movables } from '../src/solid.js'
import { tossPlay } from '../src/toss.js'
import { readHeights, readTown } from './townData.mjs'
import { gradeTsentralnaya } from '../src/tsentralnayaPlan.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { indoors } from '../src/ambience.js'

const { cos, sin, hypot, PI } = Math
const barrow = loadHomes.find(b => b.id === 'shopBarrow')
const along = (p, b = barrow) => (p.x - b.x) * cos(b.turn) + (p.z - b.z) * sin(b.turn)
function beside(b, side = 0) {
  const a = b.turn + side * PI / 2, d = .76 + (side % 2 ? b.depth : b.width) / 2
  return { x: b.x + d * cos(a), z: b.z + d * sin(a), yaw: PI / 2 - a, pitch: .65 }
}
function game({ town = false, reduced = true, friends = () => [], guest = false, ...messages } = {}) {
  const s = { mode: 'walk', ...beside(barrow), season: 1, jump: 0, crouch: 0 }
  let heavy, toss, player
  if (town) {
    const raw = readHeights()
    gradeTsentralnaya(raw)
    const H = sampler(raw), movable = movables({ s, heavy: () => heavy, lying: () => toss?.solid, snowmen: () => {}, fort: () => {} })
    player = walker(readTown(), s, true, H, H, [], undefined, { movable, blocked: (x, z, drawn) => !drawn && heavy?.blocks(x, z) })
  } else player = { wallAt: () => false, surface: () => 0, snowGround: () => 0 }
  heavy = heavyPlay({ s, player, reduced, guest: () => guest, friends,
    loads: { indoors, loose: () => toss?.solid, syncSupports: () => toss?.solidify(), ...messages } })
  toss = tossPlay({ s, player, drops: () => new Map(), bases: () => heavy.boxes() })
  toss.step(0)
  const step = dt => { heavy.step(dt); toss.step(dt) }
  const here = (id = barrow.id) => heavy.loads.status().find(q => q.id === id)
  return { s, player, heavy, loads: heavy.loads, here, step, solid: toss.solid }
}

test('the wheel follows the smooth push and its solid support leaves the old footprint', () => {
  const { s, heavy, loads, step, here, solid } = game({ reduced: false })
  const scene = new Scene(), show = loadView(scene, () => 0)
  show(s.heavy.loads, () => true)
  assert.equal(scene.children.length, loadHomes.length)
  const root = scene.children[loadHomes.indexOf(barrow)], wheel = root.children[1]
  const job = heavy.target()
  assert.equal(job.id, barrow.id)
  assert.equal(job.kind, 'barrow')
  assert.equal(job.label[1], 'Push wheelbarrow')
  assert.equal(solid.footing(barrow.x, barrow.z, 1), barrow.h)
  assert.equal(heavy.use(job), true)
  const sent = loads.row()
  step(.2)
  assert.ok(here().moving && along(here()) < -.2 && along(here()) > -.8)
  assert.equal(heavy.use(job), false, 'no second shove in flight')
  show(s.heavy.loads, () => true)
  assert.ok(wheel.rotation.z > 1)
  assert.equal(root.position.x, solid.get(job.id).x)
  assert.ok(solid.get(job.id).sliding)
  step(.4)
  assert.ok(!solid.get(job.id).sliding)
  assert.ok(!here().moving && along(here()) < -1)
  assert.equal(loads.row(), sent)
  assert.equal(solid.footing(barrow.x, barrow.z, 1), -Infinity)
  assert.equal(solid.footing(here().x, here().z, 1), barrow.h)
  Object.assign(s, beside({ ...barrow, ...here() }))
  assert.ok(heavy.use())
  step(1)
  assert.ok(along(here()) < -2)
  heavy.fresh()
  step(0)
  assert.equal(loads.row(), '[]')
  assert.equal(solid.get(job.id).x, barrow.x)
})

test('a runner cannot enter the path of a wheelbarrow after a friend starts pushing', () => {
  const { s, player, loads, step } = game({ town: true, reduced: false })
  const home = loadHomes.find(b => b.id === 'gardenBarrow')
  const cart = s.heavy.loads.find(b => b.id === home.id)
  function run(from, turn, dt) {
    loads.fresh()
    step(0)
    const friend = { ...beside(home), y: cart.y, slot: 1 }
    friend.yaw += turn
    Object.assign(s, from)
    player.reset()
    assert.ok(loads.use(loads.target(friend), friend))
    for (let frame = 0; frame < 20; frame++) {
      player.step(dt, 0, -1, true, () => {}, false, [friend])
      step(dt)
      assert.ok(boxGap(cart, s.x, s.z) >= .19, 'the moving cart has room on every frame')
    }
  }
  const ahead = home.width / 2 + 1.03 + .4
  run({ ...beside(home, 2), x: home.x - ahead * cart.s, z: home.z - ahead * cart.c }, 0, .05)
  assert.ok(along(cart, home) < -1)
  // Run past the corner that sweeps outside both the start and end.
  run({ x: 1.541, z: -209.91, yaw: .994, pitch: .35 }, -.66, 1 / 30)
})

test('a late shove leaves the guest beside the load, including with reduced motion', () => {
  const home = loadHomes.find(b => b.id === 'gardenBarrow')
  const forward = d => ({ x: home.x - d * cos(home.turn), z: home.z - d * sin(home.turn) })
  const end = forward(1.03), row = JSON.stringify([[home.code, Math.round(end.x * 100), Math.round(end.z * 100)]])
  for (const reduced of [false, true]) {
    const { s, player, loads, step } = game({ town: true, guest: true, reduced })
    const start = forward(1.18)
    Object.assign(s, start)
    player.reset()
    assert.equal(loads.blocks(s.x, s.z), false)
    assert.ok(loads.match(row))
    assert.ok(!loads.blocks(s.x, s.z), 'the guest is already clear when the network update returns')
    assert.ok(hypot(s.x - start.x, s.z - start.z) < .65, 'a short step, not a new spawn')
    const safe = { x: s.x, z: s.z }
    assert.ok(loads.match(row))
    assert.deepEqual({ x: s.x, z: s.z }, safe)
    for (let i = 0; i < 12; i++) {
      player.step(.05, 0, 0, false, () => {})
      step(.05)
      assert.ok(!loads.blocks(s.x, s.z))
    }
    assert.equal(loads.row(), row)
  }
})

test('a jumping guest can land on the arriving load or beside it, never through it', () => {
  const home = loadHomes.find(b => b.id === 'gardenBarrow')
  const ahead = d => ({ x: home.x - d * cos(home.turn), z: home.z - d * sin(home.turn) })
  const end = ahead(1.03), row = JSON.stringify([[home.code, Math.round(end.x * 100), Math.round(end.z * 100)]])
  for (const reduced of [false, true]) {
    const { s, player, loads, step, solid } = game({ town: true, guest: true, reduced })
    const b = s.heavy.loads.find(q => q.id === home.id)
    for (const age of [8, 31]) {
      loads.fresh()
      step(0)
      Object.assign(s, ahead(1.18))
      player.reset()
      assert.equal(player.surface(s.x, s.z), player.stand().level, 'no takeoff from the previous cart')
      player.jump()
      for (let i = 0; i < age; i++) player.step(.025, 0, 0, false, () => {})
      assert.ok(s.jump)
      assert.ok(loads.match(row))
      if (reduced) assert.equal(solid.get(b.id).x, b.x, 'instant arrivals support feet immediately')
      for (let i = 0; i < 20; i++) {
        player.step(.05, 0, 0, false, () => {})
        step(.05)
        assert.ok(boxGap(b, s.x, s.z) >= .19 || player.surface(s.x, s.z) + s.jump >= b.top - .01)
      }
      assert.equal(s.jump, 0)
      if (age === 8) assert.equal(player.surface(s.x, s.z), b.top, 'the cart arrived under the jump')
      else assert.ok(boxGap(b, s.x, s.z) >= .19, 'landed too soon to stand on the cart')
    }
  }
})

test('stepping out of a shared load clears a thin rail and both positions of a moving friend', () => {
  const s = { mode: 'walk', season: 1, x: 530, z: -134, yaw: 0, pitch: 0, jump: 0, crouch: 0 }
  const rail = { ring: [[525, -134.79], [535, -134.79], [535, -134.77], [525, -134.77]], height: 1.25 }
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 20, undefined, [rail])
  const friend = { x: s.x, z: s.z + .65, y: 20, told: { x: s.x, z: s.z - .7, y: 20 } }
  const { loads } = heavyPlay({ s, player, reduced: true, friends: () => [friend], guest: () => true })
  const chair = loadHomes.find(b => b.id === 'gardenChair')
  assert.ok(loads.match(JSON.stringify([[chair.code, 53000, -13390]])))
  assert.equal(loads.blocks(s.x, s.z), false)
  assert.ok(s.z > -134.77)
  assert.equal(player.start(s.x, s.z, 0).error, undefined)
  for (const p of [friend, friend.told]) assert.ok(hypot(s.x - p.x, s.z - p.z) >= .6)
})

test('a push stops at a thin fence and cannot go through a person, bike, loose item, water, wall or drop', () => {
  const people = [], parked = []
  const { player, heavy, here, solid, loads } = game({ friends: () => people, bikes: () => ({ status: () => ({ parked }) }) })
  player.wallAt = (x, y, z) => Math.abs(along({ x, z }) + 1.23) < .03
  assert.ok(heavy.use())
  assert.ok(along(here()) < -.33 && along(here()) > -.43)
  heavy.fresh()
  player.wallAt = (x, y, z) => Math.abs(along({ x, z }) - 1) < .03
  assert.equal(heavy.target(), undefined, 'no reaching through the fence')
  player.wallAt = () => false
  const inFront = d => ({ x: barrow.x - cos(barrow.turn) * d, z: barrow.z - sin(barrow.turn) * d, y: 0, yaw: PI / 2 - barrow.turn })
  people.push(inFront(1.1))
  assert.equal(heavy.use(), false)
  people.pop()
  const near = inFront(1.1), far = inFront(2.6)
  for (const [shown, told] of [[near, far], [far, near]]) {
    people.push({ ...shown, told })
    assert.equal(heavy.use(), false, 'leave room for the visible and arriving walker')
    people.pop()
  }
  people.push({ ...inFront(1.8), cycle: { id: 0 }, told: far })
  assert.equal(heavy.use(), false, 'leave room for a moving bicycle')
  people.pop()
  people.push({ ...near, y: 3 })
  assert.ok(heavy.use(), 'a friend on a roof is clear of the wheelbarrow')
  heavy.fresh()
  people.pop()
  parked.push(inFront(1.63))
  assert.equal(heavy.use(), false)
  parked.pop()
  solid.add(35, { ...inFront(.89), s: 1, c: 0, u: .06, v: .06, top: .12 })
  assert.equal(heavy.use(), false)
  solid.remove(35)
  player.waterAt = (x, z) => along({ x, z }) < -.82 ? { depth: 1 } : null
  assert.equal(heavy.use(), false)
  player.waterAt = () => null
  player.snowGround = (x, z) => along({ x, z }) < -.82 ? -2 : 0
  assert.equal(heavy.use(), false)
  assert.equal(loads.row(), '[]')
})

test('simultaneous garden pushes leave room for the barrow corner to pass the chair', () => {
  const friend = { x: -1.652, z: -210.081, yaw: -.956, pitch: .65, y: 0, slot: 1 }
  const { s, loads, step } = game({ reduced: false, friends: () => [friend] })
  assert.ok(loads.match('[[2,-92,-21064],[4,-48,-21192]]'))
  step(1)
  Object.assign(s, { x: -.066, z: -212.6, yaw: -4.628, pitch: .65 })
  const cart = s.heavy.loads.find(b => b.id === 'gardenBarrow')
  const chair = s.heavy.loads.find(b => b.id === 'gardenChair')
  assert.ok(loads.use({ id: cart.id }))
  assert.ok(loads.use({ id: chair.id }, friend))
  for (let i = 0; i < 30; i++) {
    step(1 / 60)
    assert.equal(boxOverlap(cart, chair), undefined)
  }
  assert.equal(cart.x, -1.16)
  assert.ok(chair.x > -.92)
})

test('a guest plays back crossing shoves without passing one prop through the other', () => {
  // The host with reduced motion has already finished both pushes.
  const before = '[[4,110750,-12400],[5,110875,-12345]]'
  const first = '[[4,110759,-12301],[5,110875,-12345]]'
  const after = '[[4,110759,-12301],[5,110852,-12302]]'
  for (const combined of [false, true]) {
    const { s, loads, step } = game({ reduced: false, guest: true })
    assert.ok(loads.match(before))
    step(1)
    if (!combined) {
      assert.ok(loads.match(first))
      step(.03)
    }
    assert.ok(loads.match(after))
    assert.equal(loads.row(), after)
    const cart = s.heavy.loads.find(b => b.id === 'gardenBarrow')
    const drum = s.heavy.loads.find(b => b.id === 'drum')
    for (let i = 0; i < 60; i++) {
      assert.equal(boxOverlap(cart, drum), undefined)
      step(1 / 60)
    }
    assert.equal(loads.row(), after)
    assert.equal(loads.status().some(b => b.moving), false)
  }
})

test('the host validates the player and the old spot, late arrivals share the same destination', () => {
  let ask, sent
  const a = game({ send: row => { sent = row } })
  const b = game({ guest: true, ask: text => { ask = text; return true } })
  const pose = { ...beside(barrow), y: 0 }
  assert.ok(b.heavy.use())
  assert.equal(b.loads.row(), '[]')
  assert.equal(b.loads.requested(ask, pose), false)
  for (const extra of [{ x: 0 }, { y: 30 }, { yaw: pose.yaw + PI }, { jumping: true }, { seatYaw: 0 }, { hold: 'log' }, { busy: 'away' }])
    assert.equal(a.loads.requested(ask, { ...pose, ...extra }), false)
  assert.equal(a.loads.requested(ask + ' 5', pose), false)
  assert.ok(a.loads.requested(ask, pose))
  assert.equal(a.loads.requested(ask, pose), false)
  assert.ok(b.loads.match(sent))
  const late = game({ guest: true })
  assert.ok(late.loads.match(sent))
  assert.deepEqual(b.here(), a.here())
  assert.deepEqual(late.here(), a.here())
  for (const bad of ['oops', 'null', '[[999,1,2]]', '[[9,0,999999]]', '[[6,1,1],[6,2,2]]']) {
    assert.equal(late.loads.match(bad), false)
    assert.equal(late.loads.row(), sent)
  }
})

test('a snapshot of every moved prop fits a single co-op message', () => {
  const { loads } = game()
  const longest = loadHomes.map(({ code }) => [code, -277700, -278600])
  assert.ok(('home loads ' + JSON.stringify(longest)).length <= 440)
  const text = JSON.stringify(loadHomes.map(({ code, x, z }) => [code, Math.round(x * 100) + 1, Math.round(z * 100)]))
  assert.ok(loads.match(text))
  assert.equal(loads.row(), text)
})

test('only the free middle of the log rolls, using the original shared log', () => {
  const people = [], { s, heavy, loads } = game({ friends: () => people })
  const log = { ...logHome, turn: logHome.a, width: 2.34, depth: .3 }
  Object.assign(s, beside(log))
  assert.equal(heavy.target().act, 'log')
  Object.assign(s, beside(log, 1))
  assert.equal(heavy.target().kind, 'log')
  people.push({ ...beside(log), hold: 'log' })
  assert.equal(heavy.target(), undefined)
  people.pop()
  assert.ok(heavy.use())
  assert.ok(hypot(log.x - s.heavy.log.x, log.z - s.heavy.log.z) > .8)
  const late = game()
  assert.ok(late.heavy.match(heavy.row()))
  assert.equal(late.s.heavy.log.x, s.heavy.log.x)
  assert.equal(loads.row(), '[]')
  heavy.fresh()
  s.heavy.log.fire = 1
  assert.equal(heavy.target(), undefined)
})

test('each outdoor prop has a reachable pushing side in town and the original crate site clears', () => {
  const { heavy, player, s, step, here } = game({ town: true, bikes: () => ({ status: () => ({ parked: [] }) }) })
  for (const b of loadHomes) {
    const reachable = [0, 1, 2, 3].some(side => {
      Object.assign(s, beside(b, side))
      if (player.start(s.x, s.z, 0).error || heavy.target()?.id !== b.id || !heavy.use()) return false
      return hypot(b.x - here(b.id).x, b.z - here(b.id).z) > .08
    })
    assert.ok(reachable, b.id)
    heavy.fresh()
  }
  const b = loadHomes[0]
  assert.ok(player.start(b.x, b.z, 0).error)
  for (let i = 0; i < 3; i++) {
    Object.assign(s, beside({ ...b, ...here(b.id) }, 1))
    assert.equal(heavy.target()?.id, b.id)
    assert.ok(heavy.use())
    step(.5)
  }
  assert.equal(player.start(b.x, b.z, 0).error, undefined)
})
