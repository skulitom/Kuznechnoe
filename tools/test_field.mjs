// The wild meadows: where the grass grows, which flowers are open and that everybody sees the same.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blooming, fieldPlan, flowers, houseDistance, landCover, openFlowers, planted, plotGap, plotKey, plotOf, side, tuftsPerPlot, turnOf } from '../src/fieldPlan.js'
import { fieldView, flowerShape, mostWalkers } from '../src/fieldView.js'
import { vergeVisibility } from '../src/verges.js'
import { grassTrail } from '../src/grassTrail.js'
import { stairPoint } from '../src/stairPlan.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { shopPosition } from '../src/marketPlan.js'
import { spareView } from '../src/waterVisibility.js'
import { flowerHeads } from '../src/flowerHeads.js'
import { insects } from '../src/insects.js'
import { kinds } from '../src/wildPlants.js'
import { treeKinds } from '../src/treeKinds.js'
import { hash } from '../src/fallenSticks.js'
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

test('overlapping flower sequences survive pauses, jumps and reuse of their storage', () => {
  const plan = fieldPlan(bare), close = [[-1, -1], [-1, -2], [-2, -1], [0, 0]]
  // Work on neighbouring plots together, leaving one unfinished while the
  // walker goes far enough to replace all the saved flower coordinates.
  for (let n = 0; n < 12; n++) for (const [i, j] of close) plan.further(i, j)
  for (let n = 1; n <= 12; n++) plan.plot(7 * n, -8 * n)
  for (const [i, j] of close) {
    const { blooms } = plan.plot(i, j)
    assert.deepEqual(blooms, fieldPlan(bare).plot(i, j).blooms)
    // Dandelions still appear in the order of the original 1024 draws.
    let next = 0
    for (const [x, , z, , k] of rows(blooms)) if (flowers[k] === 'dandelion') {
      while (next < 1024 && Math.fround(i * side + side * hash(i * 97 + next, j, 50)) !== x) next++
      assert.ok(next < 1024)
      assert.equal(z, Math.fround(j * side + side * hash(i, j * 97 + next, 60)))
      next++
    }
    assert.ok(next > 0)
  }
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
    // Check the four heights of clearance at both ends of the shader's
    // enlargement, with the wind and every walker pushing the same way.
    const { position, hub } = attributes
    for (let i = 0; i < position.count; i++) for (const scale of [1, 1 + .05 * (62 - 6)]) {
      const x = hub.getX(i) + (position.getX(i) - hub.getX(i)) * scale
      const z = hub.getZ(i) + (position.getZ(i) - hub.getZ(i)) * scale
      const bend = (hypot(.3, .13) * 1.35 + mostWalkers * .42) * T.MathUtils.clamp(hub.getY(i), 0, 1) ** 2
      assert.ok(hypot(x, z) + bend < 4, name)
    }
  }
})

test('flowers behind the walker stay off the card until a turn brings them into view or into the lake', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(64, 1.6, .1, 100)
  const season = { value: new T.Vector3() }, plots = new Map(), circle = []
  // Two rings of daisies with a low enough rank to stay in bloom throughout the test.
  for (const radius of [5, 21]) for (let i = 0; i < 96; i++) {
    const angle = i * Math.PI / 48, z = Math.fround(1.5 + radius * Math.cos(angle))
    let x = 1.5 + radius * Math.sin(angle)
    x = Math.fround(x + (.01 - turnOf(x, z)) / 7.13)
    const key = plotKey(...plotOf(x, z))
    if (!plots.has(key)) plots.set(key, [])
    plots.get(key).push(x, 0, z, .45, flowers.indexOf('daisy'))
    circle.push(new T.Vector3(x, .3, z))
  }
  const plan = { further: () => true, plot: (i, j) => ({ tufts: [], blooms: plots.get(plotKey(i, j)) ?? [] }) }
  const field = fieldView(scene, plan, season, { value: 0 }, { value: 0 }, false)
  const beds = scene.children.filter(m => m.name === 'daisy')
  assert.ok(beds.every(m => !m.castShadow))
  const versions = () => beds.map(m => m.geometry.attributes.root.version)
  const sentToCard = new Map()
  const frustum = eye => new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse))
  function look(yaw, pitch = 0, zoom = 1, roll = 0) {
    camera.rotation.set(pitch, yaw, roll, 'YXZ')
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    field.draw(camera)
    const lake = camera.clone()
    lake.position.y *= -1
    lake.rotation.set(-pitch, yaw, -roll, 'YXZ')
    lake.projectionMatrix.elements[0] /= spareView
    lake.projectionMatrix.elements[5] /= spareView
    lake.updateMatrixWorld()
    const direct = frustum(camera), reflected = frustum(lake), shown = new Set()
    for (const { geometry, visible } of beds) if (visible) {
      const { root, rank } = geometry.attributes
      for (const attr of [root, rank]) {
        const count = attr.itemSize * geometry.instanceCount
        const prior = sentToCard.get(attr)
        if (prior?.version === attr.version) {
          // A narrower view can reuse the beginning of the last upload.
          assert.ok(count <= prior.count)
          assert.deepEqual(attr.updateRanges, [])
        } else {
          assert.deepEqual(attr.updateRanges, [{ start: 0, count }])
          sentToCard.set(attr, { version: attr.version, count })
          attr.clearUpdateRanges()
        }
      }
      for (let i = 0; i < geometry.instanceCount; i++) shown.add(root.getX(i) + ',' + root.getZ(i))
    }
    for (const at of circle) {
      const plant = new T.Sphere(at, .7)
      if (direct.intersectsSphere(plant) || reflected.intersectsSphere(plant)) assert.ok(shown.has(at.x + ',' + at.z), 'a visible flower is missing')
    }
    return shown.size
  }
  camera.position.set(.01, 1.7, .01)
  const front = look(0), sent = versions()
  assert.ok(front < circle.length * .75)
  camera.position.set(2.99, 1.7, 2.99)
  look(.13)
  assert.deepEqual(versions(), sent, 'a small turn and a step inside the square need no upload')
  look(Math.PI)
  assert.ok(look(Math.PI, 0, 5) < front)
  for (let i = 0; i < 30; i++) look(.12 * i, Math.sin(.2 * i), 2 - Math.cos(.3 * i), .3)
  assert.equal(look(0, -Math.PI / 2), circle.length)
  camera.position.x += 2
  look(1.6)
  season.value.z = 1
  field.draw(camera)
  assert.ok(beds.every(m => !m.visible))
  season.value.z = 0
  look(1.6)
})

test('a flower fades at its exact distance and the next takes its place in the batch', () => {
  const x = .5, next = .625, rank = turnOf(x, 0)
  const blooms = [x, next].flatMap(at => [at, 0, 0, .45, flowers.indexOf('daisy')])
  const plan = { further: () => true, plot: (i, j) => ({ tufts: [], blooms: i === 0 && j === 0 ? blooms : [] }) }
  for (const small of [false, true]) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(64, 1.6, .1, 100)
    const field = fieldView(scene, plan, { value: new T.Vector3() }, { value: 0 }, { value: 0 }, small)
    const reach = small ? 34 : 62, cutoff = 3 + reach * (1 / rank - 1) ** (1 / 1.7) / 4.5
    // Cross to the other side so the second view repacks the same plot.
    function shown(distance) {
      camera.position.set(x, 1.7, distance)
      camera.rotation.y = distance < 0 ? Math.PI : 0
      field.draw(camera)
      const mesh = scene.children.find(m => m.name === 'daisy' && m.visible)
      const { attributes, instanceCount } = mesh.geometry
      return Array.from({ length: instanceCount }, (_, i) => attributes.root.getX(i))
    }
    assert.deepEqual(shown(cutoff - .0001), [x, next])
    assert.deepEqual(shown(-cutoff - .0001), [next])
    assert.deepEqual(shown(3), [x, next])
  }
})

test('a wider view reveals the new flowers after a season changed out of sight', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(45, 1, .1, 100)
  const season = { value: new T.Vector3() }
  const plant = (x, z, rank) => [Math.fround(x + (rank - turnOf(x, z)) / 7.13), 0, z, .2, flowers.indexOf('buttercup')]
  const front = plant(7, 1.5, .01), summer = plant(8, 14.5, .7), spring = plant(9, 14.5, .01)
  const plan = { further: () => true, plot: (i, j) => ({ tufts: [], blooms: i || j ? [] : [...front, ...summer, ...spring] }) }
  const field = fieldView(scene, plan, season, { value: 0 }, { value: 0 }, false)
  camera.position.set(7.5, 1.7, 7.5)
  function look(pitch) {
    camera.rotation.x = pitch
    field.draw(camera)
    const { instanceCount, attributes: { root } } = scene.children.find(m => m.name === 'buttercup' && m.visible).geometry
    return Array.from({ length: instanceCount }, (_, i) => root.getX(i))
  }
  assert.deepEqual(look(-Math.PI / 2), [front[0], summer[0], spring[0]])
  season.value.x = 1
  assert.deepEqual(look(0), [front[0]])
  // The second row now belongs to another flower.
  assert.deepEqual(look(-Math.PI / 2), [front[0], spring[0]])
})

test('roadside grass skips the empty corners of long tiles and keeps two metres for movement', () => {
  const tiles = [
    { box: [-80, 0, 150, 80, 1, 151] }, // sphere reaches us but the street is too far
    { box: [-80, 0, 141.99, 80, 1, 143] },
    { box: [-160, 0, -160, -101, 1, -101] }, // nearest point is a corner
  ]
  const patches = tiles.map(({ box }) => {
    const bounds = new T.Box3(new T.Vector3().fromArray(box), new T.Vector3().fromArray(box, 3))
    return { geometry: { boundingSphere: bounds.getBoundingSphere(new T.Sphere()) } }
  })
  const season = { value: new T.Vector3() }, camera = { position: new T.Vector3() }
  const update = vergeVisibility(patches, tiles, season)
  const visible = z => {
    camera.position.z = z
    update(camera)
    return patches.map(p => p.visible)
  }
  assert.deepEqual(visible(0), [false, true, false])
  assert.deepEqual(visible(1.999), [false, true, false])
  assert.deepEqual(visible(12), [true, true, false])
  season.value.z = 1
  assert.deepEqual(visible(12), [false, false, false])
  season.value.z = 0
  assert.deepEqual(visible(-10), [false, false, true])
})

test('the loading view has a single grass tuft even when no plots have been planted', () => {
  const scene = new T.Scene(), plan = { tufts: [], flowers: new Map() }
  for (const small of [true, false]) {
    const { sample, plots } = fieldView(scene, plan, { value: new T.Vector3() }, { value: 0 }, { value: 0 }, small)
    assert.equal(plots.size, 0)
    assert.equal(sample.visible, false)
    assert.equal(sample.geometry.instanceCount, 1)
    for (const key of ['root', 'arid', 'rank']) assert.equal(sample.geometry.attributes[key].count, 1)
  }
})

test('grass switches between the same two meshes through steps and reversals', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.5, .1, 100)
  const tufts = [8, 0, 8, 1, .01, 8.5, 0, 8, .5, .5]
  const plan = { further: () => true, plot: (i, j) => ({ tufts: i || j ? [] : tufts, arid: new Float32Array(2), blooms: [] }) }
  const field = fieldView(scene, plan, { value: new T.Vector3() }, { value: 0 }, { value: 0 }, true)
  function look(z, yaw = 0) {
    camera.position.set(8, 1.7, z)
    camera.rotation.y = yaw
    field.draw(camera)
    const { near, far } = field.plots.get(plotKey(0, 0))
    return [near, far].map(m => m?.visible ? m.geometry.instanceCount : 0)
  }
  assert.deepEqual(look(22), [2, 0])
  assert.deepEqual(look(32), [0, 1])
  const { near, far } = field.plots.get(plotKey(0, 0))
  for (const mesh of [near, far]) {
    assert.deepEqual(mesh.geometry.boundingSphere.center.toArray(), [8, 0, 8])
    assert.equal(mesh.frustumCulled, false)
  }
  assert.deepEqual(look(32, Math.PI), [0, 0])
  assert.deepEqual(look(22), [2, 0])
  assert.equal(field.plots.get(plotKey(0, 0)).near, near)
  assert.equal(field.plots.get(plotKey(0, 0)).far, far)
})

test('the grass near the walker is drawn, and gives way round a mushroom', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.5, .1, 300), plan = fieldPlan({ ...bare, soil: () => 0 })
  camera.position.set(40, 1.7, 40)
  camera.updateMatrixWorld()
  const season = { value: new T.Vector3() }, field = fieldView(scene, plan, season, { value: 0 }, { value: 0 }, true)
  for (let i = 0; i < 80; i++) field.draw(camera, [])
  const [i, j] = plotOf(40, 40), plot = field.plots.get(plotKey(i, j))
  assert.ok(plot && plotGap(i, j, 40, 40) === 0)
  assert.deepEqual(plot.near.geometry.boundingSphere.center.toArray(), [40, plot.root.getY(0), 40])
  // Grass and flowers stop looking for walkers at the first empty place.
  const { walkers, pressBounds } = plot.near.material.uniforms
  const bloom = scene.children.find(o => o.name === 'dandelion').material.uniforms
  assert.equal(bloom.walkers, walkers)
  assert.equal(bloom.pressBounds, pressBounds)
  const people = walkers.value.map((_, i) => ({ x: 40 + i, z: 42 - i }))
  field.draw(camera, people)
  assert.deepEqual(walkers.value.map(v => v.toArray()), people.map(p => [p.x, p.z, 1]))
  field.draw(camera, [people[0], null, people[2]])
  assert.deepEqual(walkers.value[1].toArray(), [42, 40, 1])
  assert.equal(walkers.value[2].z, 0)
  assert.deepEqual(pressBounds.value.toArray(), [39.21, 39.21, 42.79, 42.79])
  field.draw(camera, [])
  assert.equal(walkers.value[0].z, 0)
  const near = () => rows(plan.plot(i, j).tufts).filter(([x, , z]) => hypot(x - 40, z - 40) < .5).map(r => r[3])
  const before = Math.max(...near())
  field.part(40, 40, .5)
  assert.ok(!near().length || Math.max(...near()) <= before)
  assert.equal(side, 16)
})

test('grass checks for pressure only around grounded walkers and their fading steps', () => {
  const trail = grassTrail(new T.Scene()), bounds = trail.uniforms.pressBounds.value
  const s = { mode: 'walk', season: 1, x: -2300, z: 1700 }
  const draw = (dt, reduced = false) => {
    trail.step(dt, s, {}, [], reduced)
    trail.draw([s])
  }
  const empty = () => bounds.x > bounds.z && bounds.y > bounds.w
  assert.ok(empty())
  draw(.05)
  s.x++
  s.z--
  draw(.05)
  assert.deepEqual(bounds.toArray(), [-2300.79, 1698.21, -2298.21, 1700.79])
  s.jumping = true
  draw(.1)
  assert.deepEqual(bounds.toArray(), [-2300.79, 1699.21, -2299.21, 1700.79])
  draw(1.3)
  assert.ok(empty())
  s.jumping = false
  draw(.05)
  s.z++
  draw(.05)
  draw(.05, true)
  assert.deepEqual(bounds.toArray(), [-2299.79, 1699.21, -2298.21, 1700.79])
})

test('indoor footsteps leave no grass to spring back, including for a visiting friend', () => {
  for (const path of [d => stairPoint(.7, -.3 - d), d => stairPoint(1.82 + d, -flatDepth), d => shopPosition(4 + d, 3)]) {
    const trail = grassTrail(new T.Scene())
    const s = { mode: 'walk', season: 1, stairStep: flatStep }, friend = {}
    for (const d of [0, .6, 1.2]) {
      const [x, z] = path(d)
      Object.assign(s, { x, z })
      Object.assign(friend, { x, z })
      assert.ok(!trail.step(.1, s, {}, [friend], false))
      trail.draw([s, friend])
      assert.equal(trail.uniforms.walkers.value[0].z, 0)
      assert.equal(trail.uniforms.bends.value[0].z, 0)
    }
    assert.ok(!trail.step(.1, s, {}, [friend], false))
  }
})

test('a step out of the stairwell starts a fresh trail without pressing grass through the door', () => {
  const trail = grassTrail(new T.Scene())
  const s = { mode: 'walk', season: 1 }
  function walk(w) {
    const [x, z] = stairPoint(.7, w)
    Object.assign(s, { x, z })
    trail.step(.1, s, {}, [], false)
    trail.draw([s])
  }
  walk(-.3)
  walk(.3)
  assert.equal(trail.uniforms.walkers.value[0].z, 1)
  assert.equal(trail.uniforms.bends.value[0].z, 0)
  walk(.9)
  assert.equal(trail.uniforms.bends.value[0].z, 1)
  assert.ok(trail.step(.1, s, {}, [], false))
})

test('nearby walkers bend the grass behind them briefly without uprooting the meadow', () => {
  const scene = new T.Scene()
  const trail = grassTrail(scene)
  const s = { mode: 'walk', season: 1, x: 1, z: 1 }
  const friend = { x: 3, z: 2 }
  const { bends, walkers } = trail.uniforms
  const step = (dt = .05, reduced = false) => trail.step(dt, s, {}, [friend], reduced)
  const bent = () => bends.value.filter(p => p.z > 0)
  for (let i = 0; i < 10; i++) step()
  assert.equal(bent().length, 0)
  s.x += .6
  friend.z += .5
  step()
  assert.deepEqual(bent().map(p => p.toArray()), [[1, 1, 1], [3, 2, 1]])
  assert.ok(step(.5))
  assert.ok(bent().every(p => p.z > 0 && p.z < 1))
  assert.ok(step(.9))
  assert.equal(bent().length, 0)
  assert.ok(!step())

  // Neither a jump, climbing nor a warp should trace a path.
  s.jump = .6
  friend.climbing = true
  trail.draw([s, friend])
  assert.equal(walkers.value[0].z, 0)
  step()
  s.x += .6
  friend.z += .5
  s.jump = 0
  friend.climbing = false
  step()
  s.x += 10
  step()
  assert.equal(bent().length, 0)
  const capacity = bends.value.length
  for (let i = 0; i < 50; i++) {
    s.z += .5
    step(.02)
  }
  assert.equal(bent().length, capacity)
  assert.ok(bent()[0].y > 1)
  step(.02, true)
  assert.equal(bent().length, 0)
  assert.notEqual(grassTrail(new T.Scene()), trail)
})
