// The wild meadows: where the grass grows, which flowers are open and that everybody sees the same.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blooming, fieldPlan, flowers, houseDistance, landCover, openFlowers, planted, plotGap, plotKey, plotOf, side, tuftsPerPlot, turnOf } from '../src/fieldPlan.js'
import { fieldView, flowerShape } from '../src/fieldView.js'
import { flowerHeads } from '../src/flowerHeads.js'
import { insects } from '../src/insects.js'
import { kinds } from '../src/wildPlants.js'
import { treeKinds } from '../src/treeKinds.js'
import * as T from 'three'

const town = JSON.parse(readFileSync('public/geo/town.json'))
const { hypot } = Math
const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
const bare = { kind: () => 8, house: () => 48, taken: () => false, woods: { each() {} }, soil: (x, z) => .01 * x - .02 * z, clear: () => true }
const rows = (list, step = 5) => Array.from({ length: list.length / step }, (_, i) => list.subarray(i * step, i * step + step))

test('the map says what grows where, and the higher kind wins', () => {
  const kind = landCover([[8, square(0, 0, 100)], [1, square(50, 0, 30)], [10, square(-50, 0, 20)]])
  assert.equal(kind(0, 60), 8)
  assert.equal(kind(50, 0), 8)
  assert.equal(kind(-50, 0), 10)
  assert.equal(kind(300, 0), 0)
  const real = landCover(town.areas), met = new Set()
  for (let x = -2500; x < 2500; x += 40) for (let z = -2500; z < 2500; z += 40) met.add(real(x, z))
  assert.ok(met.has(8) && met.has(1) && met.size > 6)
  // Test each square against the original polygons. Only walk the edges
  // of a ring if the square's centre lies within its bounds.
  const areas = town.areas.map(([kind, ring]) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    return { kind, ring, west: Math.min(...xs), east: Math.max(...xs), north: Math.min(...zs), south: Math.max(...zs) }
  })
  const inside = (ring, x, z) => ring.reduce((within, [a, b], i) => {
    const [c, d] = ring[(i || ring.length) - 1]
    return b > z !== d > z && x < a + (z - b) * (c - a) / (d - b) ? !within : within
  }, false)
  for (let x = -2798; x < 2800; x += 52) for (let z = -2798; z < 2800; z += 52) {
    let most = 0
    for (const { kind, ring, west, east, north, south } of areas) {
      if (kind <= most || x < west || x > east || z < north || z > south) continue
      if (inside(ring, x, z)) most = kind
    }
    assert.equal(real(x, z), most, x + ' ' + z)
  }
})

test('it knows how far the next house is', () => {
  const far = houseDistance([['a', square(0, 0, 10), 'house']])
  assert.equal(far(0, 0), 0)
  assert.ok(Math.abs(far(30, 0) - 20) < 6)
  assert.equal(far(500, 500), 48)
})

test('ground that was planted by hand is left alone', () => {
  const taken = planted([[1, 0, 1, .5, 2, 0, 2, .5, 3, 0, 3, .5], [90, 0, 90, .5]])
  assert.ok(taken(4, 4) && !taken(90, 90) && !taken(20, 4))
})

test('everybody sees the same meadow', () => {
  const a = fieldPlan(bare).plot(3, -4), b = fieldPlan(bare).plot(3, -4)
  assert.deepEqual(a, b)
  assert.ok(a.tufts.length / 5 > 300 && a.tufts.length / 5 <= tuftsPerPlot && a.blooms.length > 0 && a.herbs.length > 0)
  let last = -1
  for (const [x, y, z, high, rank] of rows(a.tufts)) {
    assert.ok(x >= 48 && x <= 64 && z >= -64 && z <= -48)
    assert.ok(Math.abs(y + .03 - bare.soil(x, z)) < .02 && high > .05 && high < 1.2)
    // The first part of the list covers the whole plot, so the far ones can be left out.
    assert.ok(rank > last && rank < 1)
    last = rank
  }
  const first = rows(a.tufts).slice(0, 80)
  for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 1]]) assert.ok(first.filter(([x, , z]) => x > 48 + 8 * i && x < 56 + 8 * i && z > -64 + 8 * j && z < -56 + 8 * j).length > 6)
  for (const r of rows(a.herbs)) assert.ok(['mugwort', 'clover', 'cream', 'grass'].includes(kinds[r[4]]) && r[3] > .1 && r[3] < 1.2)
  for (const r of rows(a.blooms)) assert.ok(flowers[r[4]])
})

test('nothing grows on rock, in the quarry, by the houses or where something is in the way', () => {
  const empty = more => {
    const { tufts, blooms, herbs } = fieldPlan({ ...bare, ...more }).plot(0, 0)
    return tufts.length + blooms.length + herbs.length === 0
  }
  for (const kind of [4, 5, 6, 9, 10, 11, 12]) assert.ok(empty({ kind: () => kind }), 'kind ' + kind)
  // Glades have thinner grass, and none right under the trees.
  assert.ok(fieldPlan({ ...bare, kind: () => 1 }).plot(0, 0).tufts.length < .7 * fieldPlan(bare).plot(0, 0).tufts.length)
  assert.ok(empty({ woods: { each: (x, z, r, visit) => { visit(x, z); visit(x + 1, z) } } }))
  assert.ok(empty({ house: () => 10 }) && empty({ taken: () => true }) && empty({ clear: () => false }))
  const path = fieldPlan({ ...bare, clear: (x, z, r) => Math.abs(x - 8) > 1 + r }).plot(0, 0)
  for (const list of [path.tufts, path.blooms, path.herbs]) for (const [x] of rows(list)) assert.ok(Math.abs(x - 8) > 1)
  assert.ok(path.tufts.length)
})

test('a gap between the trees of a wood is no meadow', () => {
  // A tree every four metres round an opening nine metres wide.
  const trees = []
  for (let a = -40; a <= 56; a += 4) for (let b = -40; b <= 56; b += 4) if (hypot(a - 8, b - 8) > 4.5) trees.push([a, b])
  const wood = kind => ({
    kinds: trees.map(() => kind),
    each(x, z, r, visit) { trees.forEach(([a, b], n) => { if (hypot(a - x, b - z) < r) visit(a, b, 15, kind & 1, n) }) },
  })
  const plot = woods => fieldPlan({ ...bare, woods }).plot(0, 0), open = plot(bare.woods)
  for (const kind of [treeKinds.pine, treeKinds.spruce, treeKinds.birch]) {
    const { tufts, blooms, herbs } = plot(wood(kind))
    assert.equal(blooms.length + herbs.length, 0)
    // Some grass comes up where light falls in, and least of all among spruces.
    assert.ok(tufts.length < .2 * open.tufts.length)
    if (kind === treeKinds.spruce) assert.equal(tufts.length, 0)
    else assert.ok(tufts.length > 0)
  }
  // Two or three trees on a meadow leave it a meadow.
  const few = plot({ each: (x, z, r, visit) => { for (const a of [2, 14]) if (hypot(a - x, 2 - z) < r) visit(a, 2) } })
  assert.ok(few.blooms.length > .6 * open.blooms.length)
})

test('each season has its own flowers', () => {
  const plan = fieldPlan(bare), all = []
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) all.push(plan.plot(i, j).blooms)
  const open = season => new Set(all.flatMap(rows => openFlowers(rows, season).map(f => f.kind)))
  assert.ok(open(0).has('dandelion') && !open(0).has('daisy'))
  for (const kind of ['buttercup', 'daisy', 'knapweed']) assert.ok(open(1).has(kind), kind)
  assert.ok(open(2).has('tansy') && !open(2).has('lupin'))
  for (const kind of flowers) assert.ok(blooming[kind].length === 4 && blooming[kind].every(v => v >= 0 && v <= 1))
  for (let i = -30; i < 30; i++) assert.ok(turnOf(3.7 * i, -9.1 * i) >= 0 && turnOf(3.7 * i, -9.1 * i) < 1)
})

test('an open flower is where the shader draws it', () => {
  const [x, y, z, high] = [120.5, 3, -44.25, .5], [f] = openFlowers([x, y, z, high, flowers.indexOf('buttercup')], 1)
  const seed = Math.fround(Math.fround(x * Math.fround(41.17)) + Math.fround(z * Math.fround(29.83))), a = 2 * Math.PI * (seed - Math.floor(seed))
  // The first head of the drawn plant, before it is turned.
  const { hub } = flowerShape('buttercup', true).attributes, tops = rows(hub.array, 3).filter(p => p[1] > .999)
  assert.ok(tops.length)
  const [u, , v] = tops[0], X = x + high * (Math.cos(a) * u + Math.sin(a) * v) + .3 * .35 * high, Z = z + high * (-Math.sin(a) * u + Math.cos(a) * v) + .13 * .35 * high
  assert.ok(hypot(f.x - X, f.z - Z) < .02, hypot(f.x - X, f.z - Z))
  assert.ok(Math.abs(f.y - y - high) < .02)
})

test('butterflies and bees come to the wild meadow', () => {
  const plan = fieldPlan({ ...bare, soil: () => 0 })
  const heads = flowerHeads({ patches: new Map(), field: (i, j, season) => openFlowers(plan.plot(i, j).blooms, season), ground: () => 0 })
  assert.ok(heads.around(200, 200, 20, 1).length > 60)
  let seed = 3
  const life = insects({ heads, ground: () => 0, random: () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296 })
  const s = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', x: 200, z: 200, yaw: 0, pitch: 0, crouch: 0, bob: 0, jump: 0 }
  for (let t = 0; t < 20; t += 1 / 30) life.step(s, 1 / 30)
  assert.ok(life.list.some(b => b.kind === 'bees') && life.list.some(b => b.kind === 'butterflies'))
})

test('every flower has a sound shape, near and far', () => {
  for (const name of flowers) for (const rich of [true, false]) {
    const { attributes, index } = flowerShape(name, rich)
    for (const a of Object.values(attributes)) assert.ok(a.array.every(Number.isFinite), name)
    assert.ok(index.count > 0 && Math.max(...index.array) < attributes.position.count, name)
    assert.ok(attributes.position.array.filter((_, i) => i % 3 === 1).every(y => y > -.1 && y < 1.3), name)
  }
})

test('the grass near the walker is drawn, and gives way round a mushroom', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.5, .1, 300), plan = fieldPlan({ ...bare, soil: () => 0 })
  camera.position.set(40, 1.7, 40)
  camera.updateMatrixWorld()
  const season = { value: new T.Vector3() }, field = fieldView(scene, plan, season, { value: 0 }, { value: 0 }, true)
  for (let i = 0; i < 80; i++) field.draw(camera, [])
  const [i, j] = plotOf(40, 40), plot = field.plots.get(plotKey(i, j))
  assert.ok(plot && plotGap(i, j, 40, 40) === 0)
  // Grass and flowers stop looking for walkers at the first empty place.
  const { walkers } = plot.near.material.uniforms
  assert.equal(scene.children.find(o => o.name === 'dandelion').material.uniforms.walkers, walkers)
  const people = walkers.value.map((_, i) => ({ x: 40 + i, z: 42 - i }))
  field.draw(camera, people)
  assert.deepEqual(walkers.value.map(v => v.toArray()), people.map(p => [p.x, p.z, 1]))
  field.draw(camera, [people[0], null, people[2]])
  assert.deepEqual(walkers.value[1].toArray(), [42, 40, 1])
  assert.equal(walkers.value[2].z, 0)
  field.draw(camera, [])
  assert.equal(walkers.value[0].z, 0)
  const near = () => rows(plan.plot(i, j).tufts).filter(([x, , z]) => hypot(x - 40, z - 40) < .5).map(r => r[3])
  const before = Math.max(...near())
  field.part(40, 40, .5)
  assert.ok(!near().length || Math.max(...near()) <= before)
  assert.equal(side, 16)
})
