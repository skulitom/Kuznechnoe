import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { again, food, mealTime, swallow } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { eyeHeight, walker } from '../src/walk.js'
import { balloons } from '../src/presents.js'
import { pocket } from '../src/pocket.js'
import { tossPlay } from '../src/toss.js'
import { along, readThing, standing, writeThing } from '../src/tossPlan.js'
import { toyPlay } from '../src/toyPlay.js'
import { before, bubbleAt, dollAt, dropAt, topAt, topFalls, topLean } from '../src/toyPlan.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { thingModel } = await import('../src/thingView.js')
const { toyModels } = await import('../src/toyModel.js')
const { toyView } = await import('../src/toyView.js')

const flat = { climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), waterAt: () => {}, snowGround: () => 0, surface: () => 0, wallAt: () => false, snowBlocked: () => false, roofTop: () => -Infinity }

function child(state = {}, ground = {}, friends = [], extra = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1, ...state }, player = { ...flat, ...ground }
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null), lying = new Map(), heard = [], splashes = []
  let id = 0, toss, meals
  const hold = item => { s.food = item; meals.held(); toss.changed() }
  meals = foodPlay({ s, player, bag, inside: () => false, hold, sound: kind => heard.push(kind) })
  toss = tossPlay({ s, player, bag, hold, stop: () => meals.release(), drops: () => lying, send(item) { lying.set(++id, readThing(writeThing(item))); return true }, remove: n => lying.delete(n), sound: kind => heard.push(kind), random: () => .37, bins: [], ...extra })
  const toys = toyPlay({ s, player, friends: () => friends, sound: kind => heard.push(kind), splash: e => splashes.push(e) })
  const run = time => { for (let t = 0; t < time - 1e-9; t += 1 / 60) { toss.step(1 / 60); meals.step(1 / 60); toys.step(1 / 60) } }
  const give = item => { bag.buyFood(item); hold(item) }
  const go = held => { toss.press(); run(held); toss.release(); run(.5); return [...lying.values()].at(-1) }
  return { s, bag, lying, heard, splashes, toys, meals, run, give, go, hold, toss }
}
const flies = item => item.legs[0][6], reach = item => Math.hypot(item.x, item.z)

test('a paper plane and a frisbee ride on the air', () => {
  const thrown = (id, ground) => { const c = child({ pitch: -.05 }, ground); c.give(id); return c.go(1.2) }
  const ball = thrown('myach'), plane = thrown('samolyotik'), plate = thrown('tarelka')
  assert.equal(ball.legs[0].length, 7)
  for (const item of [plane, plate]) {
    assert.equal(item.legs[0].length, 10)
    assert.ok(flies(item) > flies(ball), item.k)
    // The nose points where it goes.
    assert.ok(Math.cos(item.a - Math.atan2(-item.legs[0][3], -item.legs[0][5])) > .999, item.k)
  }
  assert.ok(reach(plane) > 7 && reach(plate) > 16 && reach(plate) < 45, `${reach(plane)} ${reach(plate)}`)
  // Longer from a height, but never for ever.
  const high = thrown('samolyotik', { surface: (x, z) => Math.hypot(x, z) < 1 ? 12 : 0 })
  assert.ok(flies(high) > 2 * flies(plane) && flies(high) < 9, flies(high))
  // It stops at a wall.
  const wall = thrown('samolyotik', { wallAt: (x, y, z) => z < -4 })
  assert.ok(reach(wall) < 4.4, reach(wall))
})

test('a balloon floats through reach and keeps its lift after a tap against a wall', () => {
  for (const k of Object.keys(balloons)) {
    const c = child()
    c.give(k)
    const item = c.go(.78)
    assert.equal(item.k, k)
    assert.equal(item.legs[0].length, 10)
    assert.ok(flies(item) > 1.55 && flies(item) < 2.6)
    const middle = along(item, 1, {})
    assert.ok(middle.y > 1 && middle.y < 1.95 && middle.z < -2.7)
    c.run(5)
    assert.ok(c.heard.includes('balloonTap'))
    const indoor = child({}, { wallAt: (x, y, z) => z < -2 })
    indoor.give(k)
    const bounced = indoor.go(.92)
    assert.equal(bounced.legs[1].length, 10)
    assert.equal(bounced.legs[1][8], item.legs[0][8])
    assert.ok(bounced.legs[1][5] > 0 && bounced.z > -2)
    assert.ok(bounced.time < 6)
  }
})

test('a friend can catch the actual coloured balloon and send it straight back', () => {
  const k = 'balloon-blue'
  const passer = child()
  passer.give(k)
  const flight = passer.go(.7)
  const item = readThing(writeThing({ ...flight, by: 0 }))
  const caught = []
  const friend = child({ z: -3.25, yaw: Math.PI }, {}, [], { self: () => 1, take: id => caught.push(id) })
  friend.lying.set(8, item)
  friend.run(1.08)
  assert.deepEqual(caught, [8])
  assert.ok(friend.heard.includes('balloonTap'))
  assert.equal(friend.bag.portions(k), 0)
  assert.equal(passer.bag.portions(k), 0)
  friend.lying.delete(8)
  friend.hold(friend.toss.collect(item).item)
  assert.equal(friend.bag.portions(k), 1)
  const sent = friend.go(.7)
  assert.equal(sent.k, k)
  assert.ok(sent.legs[0][5] > 0)
  assert.equal(friend.bag.portions(k), 0)
})

test('everyone sees the same flight, without a jump on the way', () => {
  for (const id of ['samolyotik', 'tarelka', ...Object.keys(balloons)]) {
    const c = child()
    c.give(id)
    const item = c.go(.8), at = {}, was = {}
    for (let t = 0; t <= item.time + .1; t += 1 / 60) {
      along(item, t, at)
      if (t) assert.ok(Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) < .45, `${id} at ${t}`)
      Object.assign(was, at)
    }
    assert.ok(Math.hypot(at.x - item.x, at.y - item.y, at.z - item.z) < 1e-6)
  }
  const text = writeThing({ k: 'samolyotik', r: 1, x: 1, y: 2, z: 3, a: 0, s: 5, legs: [[0, 1, 0, 1, 0, 1, 2, 0, -1, 0]] })
  assert.ok(readThing(text))
  for (const n of [8, 9, 11]) assert.ok(!readThing(writeThing({ k: 'samolyotik', r: 1, x: 1, y: 2, z: 3, a: 0, s: 5, legs: [Array(n).fill(1)] })), String(n))
})

test('a page of the notebook becomes a plane, and then it is the next page', () => {
  const c = child()
  c.give('tetrad')
  const { portions } = food('tetrad')
  for (let page = 1; page <= portions; page++) {
    assert.equal(c.s.food, 'tetrad', String(page))
    c.meals.press()
    c.meals.release()
    c.run(mealTime.fold + .1)
    assert.equal(c.s.food, 'samolyotik', String(page))
    assert.equal(c.go(.4).k, 'samolyotik')
    c.run(1)
  }
  assert.equal(c.lying.size, portions)
  assert.equal(c.bag.amount('tetrad'), 0)
  assert.equal(c.bag.amount('samolyotik'), 0)
  assert.ok(c.heard.includes('tear'))
})

test('a roly-poly gets up and a top falls over in the end', () => {
  for (const seed of [0, 77, 4321]) {
    let least = 9, most = -9
    for (let t = 0; t < 8; t += .02) { const { lean } = dollAt(t, seed); least = Math.min(least, lean); most = Math.max(most, lean) }
    assert.ok(most > .3 && most < .7 && least < -.15)
    assert.ok(Math.abs(dollAt(standing.nevalyashka, seed).lean) < 1e-9)
    assert.ok(topAt(1.5, seed).lean < .06 && Math.abs(topAt(topFalls, seed).lean - topLean) < 1e-9)
    assert.deepEqual(topAt(topFalls, seed), topAt(60, seed))
    assert.ok(topAt(1.1, seed).turn > topAt(1, seed).turn)
  }
  // Neither is laid on its side when it is put down.
  for (const id of ['nevalyashka', 'yula']) {
    const box = new T.Box3().setFromObject(thingModel({ k: id }).group ?? thingModel({ k: id })), size = box.getSize(new T.Vector3())
    assert.ok(size.y > .1, `${id}: ${size.toArray()}`)
  }
})

test('bubbles drift off while the button is held and burst on what they meet', () => {
  const c = child()
  c.give('puzyri')
  c.meals.press()
  c.run(4)
  const many = c.toys.status().bubbles
  assert.ok(many > 25, String(many))
  for (const b of c.toys.bubbles) {
    const at = bubbleAt(b, b.life * .98)
    assert.ok(at.z < 0 && Math.hypot(at.x, at.z) < 5 && at.y > -.02 && at.y < 4, JSON.stringify(at))
  }
  c.meals.release()
  c.run(12)
  assert.equal(c.toys.status().bubbles, 0)
  // The bottle does not run out.
  assert.equal(c.bag.amount('puzyri'), 1)
  const wall = child({}, { snowBlocked: (x, y, z) => z < -1 })
  wall.give('puzyri')
  wall.meals.press()
  wall.run(3)
  for (const b of wall.toys.bubbles) assert.ok(bubbleAt(b, b.life).z > -1.25)
  const pops = wall.heard.filter(kind => kind === 'soapPop').length
  assert.ok(pops > 0 && pops <= 17, 'leave space between bursts at a wall')
})

test('only nearby bubbles pop, once at the end of their own flight', () => {
  const { toys, heard } = child()
  const add = (life, x = 1, y = 1.6) => toys.bubbles.push({ x, y, z: 0, born: 0, life, size: .03, seed: 0, vx: 0, vy: 0, vz: 0 })
  add(2)
  add(.2)
  add(.21)
  add(.45, 9)
  add(.52, 0, 6)
  add(.6)
  toys.step(.19)
  assert.deepEqual(heard, [])
  toys.step(.02)
  assert.deepEqual(heard, ['soapPop'])
  toys.step(.25)
  toys.step(.09)
  assert.deepEqual(heard, ['soapPop'])
  toys.step(2)
  assert.deepEqual(heard, ['soapPop'], 'no late pops after missing a frame')
})

test('one pump when a long frame crosses both trigger and repeat', () => {
  const t = child()
  t.give('pistolet')
  t.meals.press()
  t.meals.step(.4)
  assert.deepEqual(t.heard, ['squirt'])
})

test('a water pistol wets the ground, the lake and a friend', () => {
  const shoot = (state, ground, friends) => {
    const c = child(state, ground, friends)
    c.give('pistolet')
    c.meals.press()
    c.run(1.6)
    c.meals.release()
    c.run(3)
    return c
  }
  const dry = shoot({ pitch: .2 })
  assert.ok(dry.heard.includes('squirt') && dry.heard.includes('spatter'))
  assert.equal(dry.splashes.length, 0)
  assert.equal(dry.toys.status().drops, 0)
  assert.equal(dry.bag.amount('pistolet'), 1)
  const lake = shoot({ pitch: .2 }, { surface: (x, z) => z < -1 ? -.3 : 0, waterAt: (x, z) => z < -1 ? { level: -.3 } : undefined })
  assert.ok(lake.splashes.length > 3 && lake.splashes.every(e => Math.abs(e.y + .3) < .2))
  // Someone in the way stops the jet.
  const other = { slot: 1, x: 0, y: 0, z: -2, yaw: Math.PI, pitch: 0, crouch: 0 }, c = child({}, {}, [other])
  c.give('pistolet')
  c.meals.press()
  c.run(.4)
  const jets = c.toys.drops.filter(d => Math.hypot(d.vx, d.vy, d.vz) > 7)
  assert.ok(jets.length > 10 && jets.every(d => d.life < .3))
})

test('a thin wall stops water and bubbles even when the tip of the toy is already through it', () => {
  for (const [food, way] of [['pistolet', 'squirt'], ['puzyri', 'soap']]) {
    for (const d of [.425, .49, .56, .725, .88, 1.24]) {
      const wall = [[-2, -d], [2, -d], [2, -d - .01], [-2, -d - .01]]
      const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, jump: 0, bob: 0, food, mealAge: swallow[way] }
      const player = walker({ buildings: [[1, wall]], lakes: [] }, s, true, () => 0)
      const hits = [], other = { slot: 1, x: 0, y: 0, z: -2.65, crouch: 0 }
      const toys = toyPlay({ s, player, friends: () => [other], impact: h => hits.push(h.on), random: () => .75 })
      toys.step(.07)
      s.mealAge = Infinity
      toys.step(3)
      if (way === 'squirt') {
        assert.deepEqual(hits, ['wall'], 'friend behind wall at ' + d)
        assert.ok(toys.fresh.drops.some(p => p.vz < -6))
        for (const p of toys.fresh.drops) assert.ok(p.z >= -d && dropAt(p, p.life).z >= -d - .01, d)
      } else {
        const [b] = toys.fresh.bubbles
        assert.ok(b.z >= -d && bubbleAt(b, b.life).z >= -d - .01, d)
      }
    }
  }
})

test('a long jet cannot drown out a nearer splash or a friend firing back', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: Math.PI, pitch: -.3, jump: 0, bob: 0, food: 'pistolet', mealAge: swallow.squirt }
  const friend = { slot: 1, x: 0, y: 0, z: -2.5, yaw: Math.PI, pitch: 0, crouch: 0, food: 'pistolet', eating: true, more: true }
  const hits = [], toys = toyPlay({ s, player: flat, friends: () => [friend], impact: h => hits.push(h), random: () => .5 })
  for (let i = 0; i < 40; i++) toys.step(1 / 60)
  assert.ok(toys.status().soaked > 1)
  assert.equal(hits[0].by, 1)
  s.mealAge = Infinity
  friend.eating = false
  toys.step(3)
  assert.equal(hits.at(-1).by, 'me')
  assert.ok(hits.every((h, i) => !i || h.at >= hits[i - 1].at))
})

test('turning towards a nearby wall makes a prompt splash and limits repeats', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: -.4, jump: 0, bob: 0, food: 'pistolet', mealAge: swallow.squirt }
  const wall = (x, y, z) => z > .45, player = { ...flat, wallAt: wall, snowBlocked: wall }, hits = []
  const toys = toyPlay({ s, player, impact: h => hits.push(h), random: () => .5 })
  toys.step(.04)
  s.yaw = Math.PI
  s.pitch = 0
  for (let i = 0; i < 45; i++) toys.step(1 / 60)
  assert.ok(hits.length >= 4 && hits.length <= 6)
  assert.ok(hits[0].at < .15)
  assert.ok(hits.every((h, i) => h.on === 'wall' && (!i || h.at - hits[i - 1].at >= .13)))
})

for (const [food, count] of [['puzyri', 'blown'], ['pistolet', 'squirted']]) {
  test(`a new visitor can use ${food} after the last one's turn has ended`, () => {
    const friends = [], c = child({}, {}, friends)
    const using = () => ({ slot: 2, visit: {}, x: 0, y: 0, z: -3, yaw: Math.PI, pitch: 0, food, eating: true })
    friends[0] = using()
    c.run(1.1)
    const before = c.toys.status()[count]
    assert.ok(before > 0)
    friends[0] = { ...friends[0], pitch: .1 }
    c.run(.2)
    assert.equal(c.toys.status()[count], before)
    friends[0] = using()
    c.run(.5)
    assert.ok(c.toys.status()[count] > before)
  })
}

test('a friend’s bubbles and water need no messages of their own', () => {
  const friend = { slot: 2, x: 0, y: 0, z: -3, yaw: Math.PI, pitch: 0, crouch: 0, food: 'puzyri', eating: true, more: true }, c = child({}, {}, [friend])
  c.run(3)
  assert.ok(c.toys.status().bubbles > 25)
  // Their front, not their back.
  for (const b of c.toys.bubbles) assert.ok(b.z > -2.8)
  friend.food = 'pistolet'
  c.run(1.5)
  assert.ok(c.toys.status().soaked > 2, 'and they can wet you')
  friend.eating = false
  c.run(12)
  assert.deepEqual([c.toys.status().bubbles, c.toys.status().drops], [0, 0])
  // Too far away to see.
  Object.assign(friend, { x: 200, eating: true })
  const { blown } = c.toys.status()
  c.run(2)
  assert.equal(c.toys.status().blown, blown)
  assert.ok(swallow.squirt < mealTime.squirt)
})

test('the front of a toy follows the eyes', () => {
  const eyes = { x: 1, y: 1.7, z: 2, yaw: 0, pitch: 0 }, near = (a, b) => assert.ok(['x', 'y', 'z'].every(k => Math.abs(a[k] - b[k]) < 1e-9), JSON.stringify(a))
  near(before(eyes, .1, .2, .5), { x: 1.1, y: 1.5, z: 1.5 })
  near(before({ ...eyes, yaw: Math.PI / 2 }, .1, .2, .5), { x: .5, y: 1.5, z: 1.9 })
  near(before({ ...eyes, pitch: Math.PI / 2 }, 0, 0, .5), { x: 1, y: 1.2, z: 2 })
})

test('every toy has a model, a grip and a size that fits the hand', () => {
  for (const [id, make] of Object.entries(toyModels)) {
    const { group, hold, lips, show } = make(), size = new T.Box3().setFromObject(group).getSize(new T.Vector3())
    if (id === 'myach') {
      assert.deepEqual(hold, ['ball', .079])
      assert.ok(size.toArray().every(d => Math.abs(d - 2 * hold[1]) < .001), id)
    } else assert.ok(['grip', 'pinch', 'plate', 'wrap'].includes(hold[0]), id)
    assert.ok(Math.max(...size) > .09 && Math.max(...size) < .32, `${id}: ${size.toArray()}`)
    assert.ok(lips.isVector3)
    show(1, true)
  }
  // Drawing them takes in only what is new.
  const scene = new T.Scene(), view = toyView(scene), c = child()
  c.give('puzyri')
  c.meals.press()
  c.run(2)
  view.draw(c.toys, new T.Color(1, 1, 1), 600)
  assert.equal(c.toys.fresh.bubbles.length, 0)
  c.run(.5)
  assert.ok(c.toys.fresh.bubbles.length > 0)
})

test('squeezing the trigger and blowing the film only move the active hand', async () => {
  const { carryView, foodHand } = await import('../src/carryHand.js')
  const camera = new T.PerspectiveCamera(60, 1.6, .02, 50)
  const draw = carryView(camera, new T.Mesh(new T.BufferGeometry()))
  for (const [id, name, at, read] of [
    ['pistolet', 'trigger', .14, mesh => Math.abs(mesh.rotation.x)],
    ['puzyri', 'soap film', .38, mesh => mesh.scale.z],
  ]) {
    const other = foodHand(id).getObjectByName(name)
    function hold(mealAge, reduced = false) {
      draw({ mode: 'walk', food: id, foodLeft: 1, mealAge, fling: Infinity, pitch: 0 },
        { lift: 1, release: 12 }, true, 1, reduced)
      return camera.getObjectByName(name)
    }
    const ours = hold(Infinity), rest = read(ours)
    assert.equal(ours.geometry, other.geometry)
    const glove = ours.parent.parent.children[0], relaxed = glove.geometry
    assert.ok(read(hold(at)) > rest + .4, id)
    if (id === 'pistolet') assert.notEqual(glove.geometry, relaxed)
    assert.equal(read(other), rest)
    assert.equal(read(hold(at, true)), rest)
    assert.equal(glove.geometry, relaxed)
    hold(at)
    assert.equal(read(hold(Infinity)), rest)
  }
})

test('the notebook creases a single sheet without stretching it and closes on interruption', async () => {
  const { foodModel } = await import('../src/foodModel.js')
  const book = foodModel('tetrad'), spare = foodModel('tetrad'), rest = book.lips.clone()
  const sheet = model => model.group.getObjectByName('folding page')
  assert.ok(!sheet(book))
  book.animate(.24)
  const page = sheet(book), point = new T.Vector3()
  // Read each panel in coordinates local to the sheet, independent of the hand.
  function panels() {
    page.updateWorldMatrix(true, true)
    const inverse = page.matrixWorld.clone().invert(), triangles = []
    page.traverseVisible(node => {
      if (!node.isMesh) return
      const p = node.geometry.attributes.position
      const vertex = i => point.fromBufferAttribute(p, i).applyMatrix4(node.matrixWorld).applyMatrix4(inverse).clone()
      triangles.push(new T.Triangle(vertex(0), vertex(1), vertex(2)))
    })
    return triangles
  }
  const area = faces => faces.reduce((value, face) => value + face.getArea(), 0)
  const flat = area(panels())
  assert.ok(flat > .03 && flat < .035)
  for (const at of [.38, .55, .61, .78, .9]) {
    book.animate(at)
    assert.ok(Math.abs(area(panels()) - flat) < .000001)
  }
  // The outer corners now lie underneath the wings, within their outline.
  for (const { a, b, c } of panels()) for (const v of [a, b, c]) {
    assert.ok(Math.abs(v.x) <= -.4 * v.y + .001)
  }
  assert.ok(!sheet(spare))
  book.animate(Infinity)
  assert.ok(!page.visible && book.lips.equals(rest))
  book.animate(.25)
  assert.ok(page.visible && sheet(book) === page)
})

test('the notebook goes below the frame before the plane comes up, except with reduced motion', async () => {
  const { carryView } = await import('../src/carryHand.js')
  for (const aspect of [.55, 1.6]) {
    const camera = new T.PerspectiveCamera(60, aspect, .02, 50)
    const draw = carryView(camera, new T.Mesh(new T.BufferGeometry()))
    function top(reduced) {
      draw({ mode: 'walk', food: 'tetrad', foodLeft: 12, mealAge: mealTime.fold - .001, fling: Infinity, pitch: 0 },
        { lift: 1, release: 12 }, true, 1, reduced)
      camera.updateMatrixWorld(true)
      const book = camera.getObjectByName('folding page').parent
      let high = -Infinity
      const point = new T.Vector3()
      book.traverseVisible(m => {
        if (!m.isMesh) return
        const p = m.geometry.attributes.position
        for (let i = 0; i < p.count; i++) high = Math.max(high, point.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(camera).y)
      })
      return high
    }
    assert.ok(top(false) < -1)
    assert.ok(top(true) > -1)
  }
})

test('a long breath or a repeated squirt stays on the release point and joins up at the wrist', async () => {
  const { carryView } = await import('../src/carryHand.js')
  for (const aspect of [.54, 1.65]) {
    const camera = new T.PerspectiveCamera(60, aspect, .02, 50)
    const draw = carryView(camera, new T.Mesh(new T.BufferGeometry())), [hand] = camera.children
    for (const [id, particles] of [['puzyri', 'bubbles'], ['pistolet', 'drops']]) {
      const { way } = food(id), c = child({ x: 4, z: -2, pitch: .18, yaw: -.6 })
      c.give(id)
      c.meals.press()
      c.run(swallow[way] + .08)
      const { x, y, z } = c.toys[particles][0]
      const source = new T.Vector3(x, y, z)
      camera.position.set(c.s.x, eyeHeight(c.s), c.s.z)
      camera.rotation.set(-c.s.pitch, c.s.yaw, 0, 'YXZ')
      function pose(age, round = 0) {
        draw({ ...c.s, mealAge: age, mealRound: round }, { lift: 1, release: 12 }, true, 1, false)
        camera.updateMatrixWorld(true)
        const item = hand.children.find(o => o.visible && o.userData.lips)
        const tip = item.userData.lips.clone().applyMatrix4(item.matrixWorld)
        assert.ok(tip.distanceTo(source) < .0001, id + ' at ' + age)
        const part = item.getObjectByName(way === 'soap' ? 'soap film' : 'trigger')
        return { turn: hand.quaternion.clone(), part: part.matrix.clone() }
      }
      const first = pose(swallow[way]), middle = pose(way === 'soap' ? .51 : .132)
      assert.ok(middle.turn.angleTo(first.turn) > .05)
      const last = pose(again[way].at), next = pose(swallow[way], 1)
      assert.ok(last.turn.angleTo(next.turn) < .0001)
      assert.ok(last.part.elements.every((v, i) => Math.abs(v - next.part.elements[i]) < .0001))
      pose(way === 'soap' ? 1.04 : .38)
    }
  }
})

test('the fingers follow the page through the tear, crease and handoff', async () => {
  const { carryView } = await import('../src/carryHand.js')
  for (const aspect of [.54, 2.3]) {
    const camera = new T.PerspectiveCamera(60, aspect, .02, 50)
    const draw = carryView(camera, new T.Mesh(new T.BufferGeometry())), [right, other] = camera.children
    for (const age of [.26, .3, .45, .62, .76, .84, .95]) {
      draw({ mode: 'walk', food: 'tetrad', foodLeft: 12, mealAge: age, fling: Infinity, pitch: 0 },
        { lift: 1, release: 12 }, true, 1, false)
      camera.updateMatrixWorld(true)
      const book = right.children.find(o => o.userData.lips)
      const pinch = book.userData.lips.clone().applyMatrix4(book.matrixWorld)
      assert.ok(other.visible && pinch.distanceTo(other.position) < .0001)
      if (age < .84) {
        const nose = book.getObjectByName('folding page').getWorldPosition(new T.Vector3()).project(camera)
        assert.ok(Math.abs(nose.x) < .65 && Math.abs(nose.y) < .6, 'plane visible at ' + age)
      }
    }
  }
})
