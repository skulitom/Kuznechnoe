import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { holds, openings, restIn } from '../src/bins.js'
import { food, foodIds, isFood, isRest, remainder } from '../src/foodPlan.js'
import { nearbyThing } from '../src/fireworks.js'
import { blow, emptyBottles, glassKind, isGlass, pieces, withstands } from '../src/glassPlan.js'
import { newOpenings } from '../src/litterPlan.js'
import { bottleSpots } from '../src/partField.js'
import { pocket } from '../src/pocket.js'
import { drawnGround, faceFields, impactGround, surfaces } from '../src/surfaces.js'
import { flight, tossPlay } from '../src/toss.js'
import { along, readThing, writeThing } from '../src/tossPlan.js'
import { deckId } from '../src/tapeList.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { glassSamples, glassView, lyingBottle } = await import('../src/glassView.js')
const { thingView } = await import('../src/thingView.js')

const open = { surface: () => 0, wallAt: () => false, roofTop: () => -Infinity }
const wall = { ...open, wallAt: (x, y, z) => z < -2 }
const urn = { i: 2, x: 0, y: .6, z: -1.6, r: .3, deep: .25, wide: .1 }, skip = { i: 5, x: 0, y: 1.2, z: -2.2, r: .7, deep: .55, wide: .5 }

function thrower({ ground = open, bins = [], on = 'asphalt', random, friends = () => [], ...state } = {}) {
  const lying = new Map(), heard = [], bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .5, crouch: 0, jump: 0, bob: 0, season: 1, fling: Infinity, ...state }
  let seed = 3, id = 0
  const player = { climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), waterAt: () => {}, ...ground }
  const toss = tossPlay({
    s, player, bag, bins, friends, stop() {}, hold: item => { s.food = isFood(item) ? item : undefined }, drops: () => lying, strength: () => withstands(on, s.season === 3),
    random: random ?? (() => (seed = seed * 16807 % 2147483647) / 2147483647), sound: (kind, at, hard) => heard.push(kind), remove: id => lying.delete(id),
    send(item) {
      const thing = readThing(writeThing(item))
      assert.ok(thing, writeThing(item))
      lying.set(++id, { ...thing, by: 0 })
      return true
    },
  })
  const run = time => { for (let t = 0; t < time - 1e-9; t += 1 / 30) toss.step(1 / 30) }
  const go = (k, held) => {
    if (!bag.portions(k)) bag.buyFood(k)
    Object.assign(s, { food: k, foodLeft: food(k).portions, fling: Infinity })
    toss.changed()
    toss.press()
    run(held)
    toss.release()
    return [...lying.values()].at(-1)
  }
  return { s, bag, toss, lying, heard, run, go }
}

test('bottles, jars and tumblers are glass, and plastic, cans and paper are not', () => {
  const kinds = Object.groupBy(foodIds.filter(isGlass), glassKind)
  for (const kind of ['bottle', 'jar', 'tumbler']) assert.ok(kinds[kind]?.length > 4, kind)
  for (const id of ['pepsi', 'steklo', 'rest-buratino', 'jam']) assert.ok(isGlass(id), id)
  for (const id of ['baikal', 'rest-baikal', 'alenka', 'myach', 'sgush', undefined, 'rocket']) assert.ok(!isGlass(id), id)
  // What is left of something made of glass is glass too.
  for (const id of foodIds) if (!isRest(id) && isGlass(id) && remainder(id)) assert.equal(glassKind(remainder(id)), glassKind(id), id)
  for (const id of emptyBottles) assert.equal(glassKind(id), 'bottle')
})

test('a bottle that slips from the hand survives, and a hard throw at the road breaks it', () => {
  for (const [on, held, broken] of [['asphalt', .05, false], ['asphalt', 1.4, true], ['tile', 1.4, true], ['grass', 1.4, false], ['sand', 1.4, false]]) for (let n = 1; n < 9; n++) {
    let seed = n * 977
    const { go, run, heard } = thrower({ on, pitch: .45, random: () => (seed = seed * 16807 % 2147483647) / 2147483647 }), item = go('pepsi', held)
    assert.equal(!!item.g, broken, `${on}, held for ${held}`)
    run(4)
    assert.equal(heard.filter(k => k === 'shatter').length, +broken)
  }
  assert.ok(!thrower({ season: 3, on: 'asphalt', pitch: .3 }).go('pepsi', .6).g, 'snow on the road is softer')
  assert.ok(!thrower({ pitch: .45 }).go('baikal', 1.4).g, 'plastic only bounces')
  assert.ok(withstands('grass') > withstands('asphalt') && withstands('asphalt', true) > withstands('asphalt'))
  assert.ok(blow(5, 0) > blow(0, 5))
})

test('a wall breaks a bottle, and the pieces drop down in front of it', () => {
  const item = thrower({ ground: wall, pitch: 0 }).go('rest-borjomi', 1.4)
  assert.ok(item.g && item.crash < item.time, 'they fall after it has broken')
  assert.ok(item.z > -2 && item.z < -1.5 && Math.abs(item.y) < .05, `${item.z}, ${item.y}`)
  assert.ok(along(item, item.crash, {}).y > 1)
  assert.ok(!thrower({ ground: wall, pitch: 0 }).go('rest-borjomi', .1).g, 'a light toss does not')
})

test('the walk reports broken glass at impact, never while the bottle is still leaving the hand', () => {
  const { go, run, toss, heard } = thrower({ pitch: 1.15 })
  for (const [index, id] of ['pepsi', 'rest-pepsi'].entries()) {
    go(id, 1.6)
    const broken = () => toss.status().lying.filter(item => item.broken)
    assert.equal(broken().length, index)
    run(2)
    assert.equal(heard.filter(sound => sound === 'shatter').length, index + 1)
    assert.equal(broken().length, index + 1)
    assert.equal(broken().at(-1).k, id)
  }
  go('rest-pepsi', .1)
  run(2)
  assert.ok(!toss.status().lying.at(-1).broken)
})

test('friends are told where a thing broke, and only glass can', () => {
  const leg = [0, 1, 0, 1, 0, 0, .4], thing = more => readThing(JSON.stringify({ x: 800, y: 12, z: 1000, k: 'pepsi', r: food('pepsi').portions, s: 7, a: 0, ...more }))
  assert.equal(thing({ legs: [leg, leg], g: 1 }).crash, .4)
  assert.equal(readThing(writeThing(thing({ legs: [leg, leg], g: 1 }))).g, 1)
  // Somebody who comes later finds the pieces without the throw.
  assert.equal(thing({ g: 1 }).crash, 0)
  for (const g of [0, -1, 1.5, 99, 'x']) assert.equal(thing({ legs: [leg], g }), undefined, `${g}`)
  assert.equal(readThing(JSON.stringify({ x: 800, y: 12, z: 1000, k: 'myach', r: 1, s: 7, a: 0, g: 1 })), undefined)
  // Pieces scatter the same way for everybody, and nobody picks them up.
  assert.deepEqual(pieces({ s: 41 }, 30), pieces({ s: 41 }, 30))
  assert.notDeepEqual(pieces({ s: 41 }, 30), pieces({ s: 42 }, 30))
  const s = { mode: 'walk', x: 800, z: 1000, yaw: 0, jump: 0 }, player = { surface: () => 11.4 }
  assert.equal(nearbyThing(new Map([[1, { ...thing({ g: 1 }), age: 9, time: 1 }]]), s, player), undefined)
})

test('a throw that nearly goes into a bin does, from every side, and what is thrown stays in sight', () => {
  for (const b of [urn, skip]) for (let n = 0; n < 8; n++) {
    const a = n * Math.PI / 4, x = b.x + 1.7 * Math.sin(a), z = b.z + 1.7 * Math.cos(a), { go } = thrower({ bins: [b], x, z, yaw: a, pitch: Math.atan2(1.62 - b.y, 1.7) }), item = go('rest-alenka', .05)
    assert.equal(item.b, b.i)
    assert.ok(item.y < b.y && item.y >= b.y - b.deep - .01, `${item.y}`)
    assert.ok(Math.hypot(item.x - b.x, item.z - b.z) < b.r)
  }
  // Nobody helps a throw that goes somewhere else.
  assert.equal(thrower({ bins: [urn], yaw: Math.PI / 2 }).go('rest-alenka', .05).b, undefined)
  assert.equal(thrower({ bins: [urn], pitch: 0 }).go('rest-alenka', 1.4).b, undefined)
})

test('a full bin holds no more: things tumble off the heap back to whoever threw them', () => {
  for (const b of [urn, skip]) {
    const { go, lying, run, bag, toss, s } = thrower({ bins: [b], z: b.z + 1.7, pitch: Math.atan2(1.62 - b.y, 1.7) }), room = holds(b)
    assert.ok(room >= 8 && room < 80)
    for (let n = 0; n < room; n++) assert.equal(go('rest-alenka', .05).b, b.i, `${n} of ${room}`)
    for (let n = 0; n < 3; n++) {
      const item = go('rest-alenka', .05)
      assert.equal(item.b, undefined)
      assert.ok(item.z > b.z + b.r && item.y < .1, `${item.z}, ${item.y}`)
    }
    run(2)
    // E fills it no further either, and nothing is lost.
    const before = lying.size
    s.food = undefined
    s.z = b.z + 1
    s.pitch = .8
    for (let n = 0; n < 3; n++) bag.buyFood('rest-kefirchik')
    const rests = toss.empties()
    assert.ok(toss.tidy())
    assert.equal(lying.size, before + rests)
    assert.equal([...lying.values()].filter(item => item.b === b.i).length, room)
    // Every place is inside, and none is the same as another.
    const places = Array.from({ length: room }, (_, n) => restIn(b, n))
    assert.equal(new Set(places.map(p => [p.x, p.y, p.z].map(v => v.toFixed(3)).join())).size, room)
    for (const p of places) assert.ok(Math.hypot(p.x - b.x, p.z - b.z) < b.r && p.y < b.y)
  }
})

test('what lies on top of a bin can be taken out by looking down into it', () => {
  const { go, run, toss, s, lying } = thrower({ bins: [urn], z: -.6, pitch: 0 })
  Object.assign(s, { z: .1, pitch: .55 })
  go('rest-pepsi', .05)
  go('rest-alenka', .05)
  s.food = undefined
  Object.assign(s, { z: -.7, pitch: .85 })
  run(2)
  assert.equal(toss.top(), undefined, 'your own throw is left alone at first')
  run(6)
  assert.equal(lying.get(toss.top())?.k, 'rest-alenka')
  s.pitch = 0
  assert.equal(toss.top(), undefined, 'not while looking ahead')
  Object.assign(s, { pitch: .55, z: 1.4 })
  assert.equal(toss.top(), undefined, 'not from afar')
})

test('bins are emptied and glass is swept up while nobody is there to see it', () => {
  const near = [], { go, run, s, lying } = thrower({ bins: [urn], friends: () => near, pitch: .5 })
  go('rest-pepsi', .05)
  go('pepsi', 1.4)
  go('mishka', .05)
  const kinds = () => [...lying.values()].map(item => item.k + (item.b ?? '') + (item.g ? ' broken' : ''))
  assert.deepEqual(kinds().slice(0, 2), ['rest-pepsi2', 'pepsi broken'])
  for (const item of lying.values()) item.age = 900
  run(6)
  assert.equal(lying.size, 3, 'somebody is still here')
  s.x = 80
  near.push({ x: 3, y: 0, z: 3 })
  run(6)
  assert.equal(lying.size, 3, 'and so is a friend')
  near.length = 0
  run(6)
  assert.deepEqual(kinds(), ['mishka2'], 'nobody throws away what can still be eaten')
})

test('broken glass is drawn once for everybody, lies on the ground you see, and is cleared away', () => {
  const scene = new T.Scene(), draw = glassView(scene, false, () => () => .07), items = new Map(), at = new T.Matrix4()
  const lie = (id, k, more) => items.set(id, { x: 0, y: 0, z: 0, k, r: isRest(k) ? 1 : food(k).portions, s: 50 + id, a: 0, g: 1, legs: [[0, 1.4, 2, 0, -6, -8, .2]], crash: .2, time: .2, age: 0, ...more })
  const shown = () => {
    const mesh = scene.getObjectByName('broken glass'), all = []
    for (let i = 0; i < (mesh?.count ?? 0); i++) {
      mesh.getMatrixAt(i, at)
      if (Math.hypot(...at.elements.slice(0, 3)) > .001) all.push(at.elements.slice(12, 15))
    }
    return all
  }
  lie(1, 'pepsi')
  draw(items, { x: 0, z: 0 })
  assert.equal(shown().length, 0, 'it has not come down yet')
  items.get(1).age = .3
  draw(items, { x: 0, z: 0 })
  assert.ok(shown().length > 20)
  items.get(1).age = 3
  items.get(1).seen = .07
  draw(items, { x: 0, z: 0 })
  for (const [x, y, z] of shown()) assert.ok(Math.abs(y - .07) < .02 && Math.hypot(x, z) < 3.2, `${x}, ${y}, ${z}`)
  for (const [n, id] of foodIds.filter(isGlass).entries()) lie(10 + n, id, { age: 3, seen: .07, x: 4 * n })
  draw(items, { x: 0, z: 0 })
  scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh) for (const v of o.geometry.attributes.position.array) assert.ok(Number.isFinite(v)) })
  assert.ok(shown().length <= 1600)
  items.clear()
  draw(items, { x: 0, z: 0 })
  assert.equal(shown().length, 0)
  assert.equal(scene.children.filter(o => o.isGroup).length, 0)
  for (const id of emptyBottles) {
    const g = lyingBottle(id)
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.y > -.003 && g.boundingBox.max.y < .12 && g.boundingBox.max.z - g.boundingBox.min.z > .15, id)
  }
})

test('the hidden warm-up covers the three shader variants used by a full bottle', async () => {
  const { programKind } = await import('../src/warmUp.js')
  const sample = glassSamples(), scene = new T.Scene()
  assert.equal(sample.visible, false)
  assert.equal(sample.children.length, 3)
  const key = mesh => {
    const m = mesh.material
    return [programKind(mesh), mesh.receiveShadow, m.type, m.side, m.forceSinglePass, m.vertexColors, m.transparent, m.flatShading, m.userData.late].join()
  }
  const expected = new Set(sample.children.map(key)), drawn = new Set()
  glassView(scene, false)(new Map([[1, { x: 0, y: 0, z: 0, s: 1, k: 'pepsi', g: 1, r: 1, age: 1, crash: 0 }]]))
  scene.traverseVisible(o => { if (o.isMesh) drawn.add(key(o)) })
  assert.equal(drawn.size, 3)
  assert.deepEqual(expected, drawn)
})

test('one ground search serves a full bottle, with a fresh height after settling', () => {
  const scene = new T.Scene(), slope = new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshLambertMaterial())
  slope.rotation.x = -Math.PI / 2 + .04
  scene.add(slope)
  const ground = surfaces(scene), { collect } = ground
  let visits = 0
  ground.collect = (...args) => { visits++; return collect(...args) }
  assert.equal(impactGround(ground, 0, .12, 0), undefined)
  ground.prepare(Infinity)
  const draw = glassView(scene, false, (x, y, z) => impactGround(ground, x, y, z))
  const item = { k: 'pepsi', x: 0, y: 0, z: 0, s: 51, r: 1, g: 1, crash: 0, age: 3 }
  const items = new Map([[1, item]])
  draw(items)
  const shards = scene.getObjectByName('broken glass')
  assert.equal(visits, 1)
  assert.equal(shards.count, 30)
  item.seen = 0
  draw(items)
  draw(items)
  assert.equal(visits, 2)
  const at = new T.Matrix4()
  for (let i = 0; i < shards.count; i++) {
    shards.getMatrixAt(i, at)
    const [x, y, z] = at.elements.slice(12, 15)
    assert.ok(Math.abs(y - .004 - drawnGround(ground, x, .12, z)) < 1e-6)
  }
  items.clear()
  draw(items)
  assert.equal(shards.count, 0)
  // A neck or shard from a high wall can land outside the first patch.
  const height = impactGround(ground, 0, .12, 0), before = visits
  for (const x of [6, 6.2, -5, -5.1, 0]) {
    assert.equal(height(x, 1), drawnGround({ready: true, collect}, x, .12, 1))
  }
  assert.equal(visits - before, 2)
})

test('spilled drink and glass hit the same faces without checking a whole furnished room per drop', () => {
  const scene = new T.Scene()
  const rug = new T.Mesh(new T.PlaneGeometry(6, 6, 96, 96).rotateX(-Math.PI / 2 + .05), new T.MeshLambertMaterial())
  const shelf = new T.Mesh(new T.PlaneGeometry(.6, 1).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ side: T.DoubleSide }))
  shelf.position.set(.24, .2, .13)
  scene.add(rug, shelf)
  const ground = surfaces(scene)
  ground.prepare(Infinity)
  // Each exact ray test reads the face normal at least once. The broad
  // phase can inspect the corners and discard whole groups of faces.
  let reads = 0
  const height = impactGround({ ready: true, collect(...args) {
    const { data, count } = ground.collect(...args)
    const observed = new Proxy(data, { get(array, key) {
      if (key % faceFields === 18) reads++
      return array[key]
    } })
    return { data: observed, count }
  } }, 0, .12, 0)
  const spots = [-1, -.5, -.25, -.01, 0, .25, .5, 1, 1.01, -2.4]
  for (const x of spots) for (const z of spots) {
    assert.equal(height(x, z), drawnGround(ground, x, .12, z), `${x}, ${z}`)
  }
  assert.ok(reads < spots.length ** 2 * 800, reads + ' normal reads')
})

test('empty bottles lie among the litter to be picked up, thrown away or broken', () => {
  const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))), spots = bottleSpots(town)
  assert.ok(spots.length > 8 && spots.length < 30, `${spots.length}`)
  assert.equal(new Set(spots.map(p => p.x.toFixed(2) + p.z.toFixed(2))).size, spots.length)
  for (const { food: id } of spots) assert.ok(emptyBottles.includes(id))
  assert.ok(new Set(spots.map(p => p.food)).size > 3, 'not all the same')
  // Every bin has a number of its own, and the numbers fit what is sent to friends.
  const all = openings(() => 10, town.roads, newOpenings(town))
  assert.equal(new Set(all.map(b => b.i)).size, all.length)
  for (const b of all) assert.ok(b.i <= 400 && b.r > .15 && holds(b) >= 6, `${b.i}`)
})

test('nothing in a bin sticks out through its wall', () => {
  // The narrowest bins are 14 cm from the middle to the wall, and square, with more room in the corners.
  const b = { x: 800, y: 12, z: 1000, i: 3, r: .3, deep: .25, wide: .1 }, v = new T.Vector3()
  function check(k, n, encode = JSON.stringify) {
    const p = restIn(b, n % holds(b)), scene = new T.Scene(), a = Math.atan2(p.x - b.x, p.z - b.z) + Math.PI / 2
    const item = readThing(encode({ ...p, k, b: 3, s: n, a, ...(isFood(k) && { r: food(k).portions }) }))
    assert.ok(item, k)
    thingView(scene, false)(new Map([[1, { ...item, age: 50 }]]), null, 0)
    scene.updateMatrixWorld(true)
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return
      for (let up = o; up; up = up.parent) if (!up.visible) return
      const at = o.geometry.attributes.position
      for (let i = 0; i < at.count; i++) {
        v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld)
        assert.ok(v.y > b.y || Math.hypot(v.x - b.x, v.z - b.z) < .155, `${k}: ${Math.hypot(v.x - b.x, v.z - b.z)}`)
      }
    })
  }
  const items = [...foodIds.filter(id => food(id).way !== 'sled' && id !== deckId), 'sticks', 'lens', 'snowball']
  items.forEach((k, n) => check(k, n))
  // The truck tips about its other axis and a balloon stands on its knot.
  // Check both sides of every layer after the shared message rounds the pose.
  for (const k of ['truck-red', 'balloon-red']) for (let i = 0; i < holds(b); i++) check(k, i, writeThing)
})
