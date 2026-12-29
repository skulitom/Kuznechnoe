// Butterflies and bees: when they fly, where they land and what they mind.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { periods, skies } from '../src/conditions.js'
import { betweenHouses, flowerHeads } from '../src/flowerHeads.js'
import { abroad, bees, butterflies, flying, mostBees, mostButterflies, pick } from '../src/insectPlan.js'
import { insects, range } from '../src/insects.js'
import { beeGeometry, butterflyGeometry, insectView } from '../src/insectView.js'
import { programKind } from '../src/warmUp.js'
import { kinds } from '../src/wildPlants.js'

const { hypot, sin, cos } = Math
const fair = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, bob: 0, jump: 0 }
const chance = seed => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296

// A level meadow with a flower every couple of metres.
function meadow({ seed = 5, ...more } = {}) {
  const spots = []
  for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) spots.push({ kind: 'clover', x: 2 * i + sin(7 * j), y: .3, z: 2 * j + cos(5 * i) })
  const heads = { around: (x, z, r) => spots.filter(h => hypot(h.x - x, h.z - z) < r), place: (h, t, s, out) => Object.assign(out, { x: h.x, y: h.y, z: h.z }) }
  const s = { ...fair }, life = insects({ heads, ground: () => 0, random: chance(seed), ...more })
  const run = (seconds, others, each) => { for (let t = 0; t < seconds; t += 1 / 60) { life.step(s, 1 / 60, others); each?.() } }
  life.step(s, 1 / 60)
  return { life, s, run, spots, of: kind => life.list.filter(b => b.kind === kind) }
}

test('they fly on mild dry days, never in winter, at night, in rain or in snow', () => {
  for (const kind of ['butterflies', 'bees']) {
    for (const weather of skies) for (const timeOfDay of periods) for (let season = 0; season < 4; season++) {
      const some = flying(kind, { season, weather, timeOfDay })
      assert.ok(some >= 0 && some <= 1)
      if (season === 3 || timeOfDay === 'night' || ['rain', 'thunderstorm', 'snow'].includes(weather)) assert.equal(some, 0, `${kind} ${season} ${weather} ${timeOfDay}`)
    }
    assert.equal(flying(kind, fair), 1)
    assert.ok(flying(kind, { ...fair, weather: 'overcast' }) < 1)
    assert.ok(flying(kind, { ...fair, timeOfDay: 'evening' }) < 1)
  }
  // Fog grounds butterflies. By autumn there is nothing left for the bees.
  assert.equal(flying('butterflies', { ...fair, weather: 'mist' }), 0)
  assert.ok(flying('bees', { ...fair, weather: 'mist' }) > 0)
  assert.equal(flying('bees', { ...fair, season: 2 }), 0)
  assert.ok(flying('butterflies', { ...fair, season: 2 }) > 0)
})

test('each season has its own butterflies, and honeybees wait for the sun', () => {
  const met = conditions => new Set([...Array(400)].map((_, i) => pick('butterflies', { ...fair, ...conditions }, i / 400)?.id))
  assert.ok(met({ season: 0 }).has('orangeTip') && !met({ season: 1 }).has('orangeTip'))
  assert.ok(met({ season: 1 }).has('blue') && !met({ season: 0 }).has('blue') && !met({ season: 2 }).has('blue'))
  assert.ok(met({ season: 2 }).has('admiral') && !met({ season: 2 }).has('white'))
  assert.deepEqual([...met({ season: 3 })], [undefined])
  const working = conditions => new Set([...Array(200)].map((_, i) => pick('bees', { ...fair, ...conditions }, i / 200).id))
  assert.deepEqual(working({}).size, bees.length)
  for (const cool of [{ weather: 'overcast' }, { weather: 'mist' }, { timeOfDay: 'evening' }]) assert.ok(!working(cool).has('honeybee') && working(cool).size === 2)
})

test('no flowers means no bees, and a few flowers only a few visitors', () => {
  assert.deepEqual(abroad(fair, 0), { butterflies: 0, bees: 0 })
  assert.deepEqual(abroad(fair, 1000), { butterflies: mostButterflies, bees: mostBees })
  assert.ok(abroad(fair, 12).bees <= 3)
})

test('they go from flower to flower around the walker without leaps or crowding', () => {
  const { life, s, run, spots, of } = meadow()
  assert.equal(of('butterflies').length, mostButterflies)
  assert.equal(of('bees').length, mostBees)
  const was = new Map(), visited = new Set()
  let flights = 0
  run(60, [], () => {
    const goals = life.list.map(b => b.goal).filter(Boolean)
    assert.equal(new Set(goals).size, goals.length)
    for (const b of life.list) {
      assert.ok(Number.isFinite(b.x + b.y + b.z + b.yaw + b.flap + b.roll))
      assert.ok(b.y > .2 && b.y < 12 && hypot(b.x, b.z) < range[b.kind].keep + .1)
      const old = was.get(b)
      if (old) assert.ok(hypot(b.x - old[0], b.y - old[1], b.z - old[2]) * 60 < 9, `${b.sort.id} ${b.mode}`)
      was.set(b, [b.x, b.y, b.z])
      if (b.mode === 'sit') {
        assert.ok(spots.some(h => hypot(h.x - b.x, h.y - b.y, h.z - b.z) < .01))
        visited.add(b.goal)
      } else flights++
    }
  })
  assert.ok(visited.size > 60 && flights > 1000)
  assert.ok(of('butterflies').length > 6 && of('bees').length > 7)
  // Walking on, they are always the ones nearby.
  for (let i = 0; i < 60 * 5; i++) { s.x += 3.8 / 60; life.step(s, 1 / 60) }
  assert.ok(life.list.length > 8 && life.list.every(b => hypot(b.x - s.x, b.z - s.z) < range[b.kind].keep))
})

test('a butterfly flies off when someone strides up, and lets them creep close', () => {
  const approach = (pace, crouch) => {
    const { life, s, of } = meadow({ seed: 11 })
    const b = of('butterflies').find(b => b.mode === 'sit' && hypot(b.x, b.z) > 4), d = hypot(b.x, b.z), at = { x: b.x, z: b.z }
    b.rest = Infinity
    s.crouch = crouch
    for (let gone = 0; gone < d - .7; gone += pace / 60) {
      s.x = at.x * gone / d
      s.z = at.z * gone / d
      life.step(s, 1 / 60)
      if (b.mode !== 'sit') return hypot(s.x - at.x, s.z - at.z)
    }
    return 0
  }
  const walking = approach(3.8, 0), running = approach(8, 0)
  assert.ok(walking > 1 && walking < 1.5, `${walking}`)
  assert.ok(running > walking)
  assert.equal(approach(1.4, .67), 0)
})

test('friends scare butterflies too, and bees mind nobody', () => {
  const { life, s, of } = meadow({ seed: 3 }), b = of('butterflies').find(b => b.mode === 'sit'), bee = of('bees').find(b => b.mode === 'sit')
  b.rest = bee.rest = Infinity
  for (let i = 60; i >= 0; i--) life.step(s, 1 / 60, [{ slot: 1, x: b.x + i * .07, y: 0, z: b.z, crouch: 0 }, { slot: 2, x: bee.x + i * .07, y: 0, z: bee.z, crouch: 0 }])
  assert.notEqual(b.mode, 'sit')
  assert.equal(bee.mode, 'sit')
})

test('nothing flies into the face of whoever is looking', () => {
  const { life, s, run } = meadow({ seed: 21 })
  run(90, [], () => { for (const b of life.list) if (b.mode !== 'sit') assert.ok(hypot(b.x - s.x, b.y - 1.77, b.z - s.z) > .3) })
})

test('a change of weather clears the air at once, and reduced motion keeps them seated', () => {
  const { life, s } = meadow()
  assert.ok(life.list.length)
  s.weather = 'rain'
  assert.equal(life.step(s, 1 / 60), true)
  assert.equal(life.list.length, 0)
  assert.equal(life.step(s, 1 / 60), false)
  s.weather = 'clear'
  life.step(s, 1 / 60)
  assert.ok(life.list.length)
  s.mode = 'map'
  assert.equal(life.step(s, 1 / 60), false)
  const still = meadow({ reduced: true })
  still.run(40)
  assert.ok(still.life.list.length && still.life.list.every(b => b.mode === 'sit'))
})

test('flowers are found only while they are open and until they are picked', () => {
  const row = (kind, x) => [x, 1, 2, .5, kinds.indexOf(kind)], rows = []
  for (let i = 0; i < 40; i++) rows.push(...row('clover', .3 * i), ...row('cream', .3 * i + .1), ...row('heath', .3 * i + .2), ...row('fern', .3 * i))
  const plant = { kind: 'dandelion', x: 5, y: 1, z: 5, yaw: 1, size: 1, seed: .3, crop: 7 }
  const heads = flowerHeads({ patches: new Map([[0, new Float32Array(rows)]]), cards: [8, 1, 8, .6], wild: [plant], ground: () => 1 })
  const at = season => Object.groupBy(heads.around(6, 6, 20, season), h => h.kind)
  assert.deepEqual(Object.keys(at(0)).sort(), ['cream', 'dandelion', 'ground', 'umbel'])
  const summer = at(1)
  assert.ok(summer.clover && summer.cream && summer.heath && !summer.dandelion && !summer.ground)
  assert.deepEqual(Object.keys(at(2)), ['ground'])
  assert.deepEqual(at(3), Object.assign(Object.create(null), {}))
  for (const h of summer.clover) assert.ok(h.y > 1.05 && h.y < 1.5 && hypot(h.z - 2) < .5)
  // They sway around the place where they stand.
  const out = {}, h = summer.cream[0]
  for (let t = 0; t < 20; t += .3) { heads.place(h, t, fair, out); assert.ok(hypot(out.x - h.x, out.z - h.z) < .06 && out.y === h.y) }

  let mask = 0
  const life = insects({ heads: { around: (x, z, r) => heads.around(6, 6, 20, 0).filter(h => h.kind === 'dandelion' || h.kind === 'umbel'), place: heads.place }, ground: () => 1, random: chance(8) })
  const s = { ...fair, season: 0, x: 11, z: 5 }
  life.step(s, 1 / 60, [], { taken: () => mask })
  for (const b of life.list) b.rest = Infinity
  mask = 7
  life.step(s, 1 / 60, [], { taken: () => mask })
  assert.ok(life.list.every(b => b.mode !== 'sit' || b.goal.kind !== 'dandelion'))
})

test('no way leads through a house', () => {
  const clear = betweenHouses([[1, [[0, 0], [10, 0], [10, 8], [0, 8]]], [2, [[100, 100], [104, 100], [104, 104]]]])
  assert.equal(clear(-2, 4, 12, 4), false)
  assert.equal(clear(5, -1, 5, 2), false)
  assert.equal(clear(-2, -1, 12, -1), true)
  assert.equal(clear(99, 103, 105, 101), false)
  assert.equal(clear(50, 50, 55, 50), true)
})

test('the first daylight after a dark meadow reuses all three hidden insect programs', () => {
  const scene = new T.Scene(), show = insectView(scene), camera = new T.PerspectiveCamera()
  const samples = show.prepare()
  assert.equal(samples.length, 3)
  assert.equal(new Set(samples.map(m => m.material)).size, 3)
  assert.ok(samples.every(m => !m.visible && !m.count))
  camera.position.y = 2
  camera.rotation.x = -Math.PI / 2
  show(meadow().life.list, camera)
  for (const mesh of scene.children[0].children) {
    assert.ok(samples.some(m => m.material === mesh.material && programKind(m) === programKind(mesh)))
  }
  assert.ok(samples.some(m => m.visible))
  show([], camera)
  assert.ok(samples.every(m => !m.visible && !m.count))
})

test('they have their real size up close and vanish from view with the list', () => {
  for (const { id, span } of butterflies) {
    const g = butterflyGeometry(id)
    g.computeBoundingBox()
    assert.ok(Math.abs(g.boundingBox.max.x - 1) < .04 && Math.abs(g.boundingBox.min.x + 1) < .04, id)
    assert.ok(span > .025 && span < .075)
    for (const name of ['position', 'normal', 'color', 'uv', 'wing']) assert.equal(g.attributes[name].count, g.attributes.position.count)
  }
  for (const { id, length } of bees) {
    const g = beeGeometry(id)
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.z > -.55 && g.boundingBox.max.z < .72)
    assert.ok(length > .01 && length < .025)
  }
  const scene = new T.Scene(), show = insectView(scene), { life } = meadow(), group = scene.children[0], size = new T.Vector3()
  const camera = new T.PerspectiveCamera(60, 1.6), look = (x, y, z, pitch = -Math.PI / 2, yaw = 0) => {
    camera.position.set(x, y, z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    return camera
  }
  // Someone who looks straight down could see any of them.
  show(life.list, look(0, 1.77, 0))
  const drawn = () => group.children.filter(m => m.visible).reduce((n, m) => n + m.count, 0)
  assert.equal(drawn(), mostButterflies + 2 * mostBees)
  const one = life.list.find(b => b.kind === 'butterflies'), matrix = new T.Matrix4()
  show([one], look(one.x, one.y + .5, one.z))
  const mesh = group.children.find(m => m.visible)
  mesh.getMatrixAt(0, matrix)
  size.setFromMatrixScale(matrix)
  assert.ok(Math.abs(size.x - one.size * one.sort.span / 2) < 1e-6)
  show([], camera)
  assert.equal(drawn(), 0)
  show([one], look(one.x, one.y + .5, one.z + 3, 0))
  assert.equal(drawn(), 1)
  show([one], look(one.x, one.y + .5, one.z + 3, 0, Math.PI))
  assert.equal(drawn(), 0, 'one behind the walker is not drawn')
})

test('a butterfly leaves a shaken flower while noise overhead passes it by', () => {
  const { life, run, of } = meadow({ seed: 11 })
  const b = of('butterflies').find(b => b.mode === 'sit' && hypot(b.x, b.z) > 4)
  life.disturb({ x: b.x, y: b.y + 65, z: b.z, radius: 80, kind: 'blast' })
  run(.02)
  assert.equal(b.mode, 'sit')
  life.disturb({ x: b.x, y: b.y, z: b.z, radius: 1.2, kind: 'impact' })
  run(.02)
  assert.ok(['fly', 'leave'].includes(b.mode))
})
