// The birds: where and when they are about, what frightens them and what brings them closer.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { periods, skies } from '../src/conditions.js'
import { birdIds, birds, crew, crumbIds, crumbs, cranePair, groundFlock, gulls, inWedge, isAbout, roofPigeons, swifts, underRoof, waterFlocks, wedge } from '../src/birdPlan.js'
import { roofField } from '../src/roofWalk.js'
import { nestView } from '../src/nestView.js'
import { treeIndex } from '../src/fallenSticks.js'
import { play } from '../src/gameMode.js'
import { flocks, sight } from '../src/birds.js'
import { birdGeometry, birdShapes, birdView } from '../src/birdView.js'
import { calls } from '../src/farCalls.js'
import { foodIds, isFood } from '../src/foodPlan.js'
import { waterField } from '../src/swimming.js'

const { hypot, sin, cos, abs } = Math
const town = JSON.parse(readFileSync('public/geo/town.json')), water = waterField(town.lakes)
const fair = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', x: 0, z: 0, yaw: 0, crouch: 0 }
const chance = seed => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296

// A round pond of forty metres with a flat square beside it.
const pond = (x, z) => hypot(x, z) < 40 ? { level: -.4, depth: 1 } : null
const swimmers = { x: 30, z: 0, level: -.4, id: 'w0.0', size: 5000 }
function scene({ x = 60, z = 0, seed = 5, season = 1, flock = { ...swimmers, seed: .2 }, where = (a, b) => pond(a, b) ? undefined : 'square', ...more } = {}) {
  const s = { ...fair, x, z, season }, life = flocks({ ponds: flock ? [flock] : [], where, water: pond, ground: () => 0, random: chance(seed), ...more })
  const run = (seconds, others, each) => { for (let t = 0; t < seconds; t += 1 / 30) { life.step(s, 1 / 30, others, 0); each?.(life.list) } }
  life.step(s, 1 / 30, [], 0)
  return { s, life, run, of: (...kinds) => life.list.filter(b => kinds.includes(b.kind)) }
}
const nearest = (list, s) => Math.min(...list.map(b => hypot(b.x - s.x, b.z - s.z)))

test('each kind keeps to its season, hour and weather', () => {
  for (const kind of birdIds) for (let season = 0; season < 4; season++) for (const weather of skies) for (const timeOfDay of periods)
    assert.equal(typeof isAbout(kind, { season, weather, timeOfDay }), 'boolean')
  const kinds = more => birdIds.filter(k => isAbout(k, { ...fair, ...more }))
  // The lakes are frozen in winter.
  for (const k of ['drake', 'duck', 'duckling', 'swan', 'gull', 'swift', 'wagtail', 'crane']) assert.ok(!kinds({ season: 3 }).includes(k), k)
  assert.ok(kinds({ season: 3 }).includes('bullfinch') && kinds({ season: 3 }).includes('tit') && !kinds({}).includes('bullfinch'))
  assert.ok(kinds({}).includes('swift') && !kinds({ season: 0 }).includes('swift') && !kinds({ season: 2 }).includes('swift'))
  assert.deepEqual(kinds({ weather: 'thunderstorm' }), [])
  // At night only the water birds are still out.
  assert.ok(kinds({ timeOfDay: 'night' }).every(k => birds[k].on === 'water'))
})

test('flocks lie on open water of every larger lake, and there is one pair of swans', () => {
  const all = waterFlocks(town.lakes, water)
  assert.ok(all.length > 50)
  for (const f of all) {
    assert.equal(water(f.x, f.z)?.level, f.level)
    assert.ok(all.every(o => o === f || hypot(o.x - f.x, o.z - f.z) >= 60))
  }
  assert.equal(all.filter(f => f.swans).length, 1)
  assert.deepEqual(waterFlocks(town.lakes, water), all)
  assert.equal(new Set(all.map(f => f.id)).size, all.length)
  assert.ok(gulls(town.lakes).length > 10)
  const roofs = swifts([[0, 0], [50, 0], [400, 0]])
  assert.equal(roofs.length, 2)
})

test('pigeons rise in a staggered group from a real roof, out of reach of cats and crumbs below', () => {
  const roof = roofField(), ring = [[50, 0], [70, 0], [70, 10], [50, 10]]
  const blocks = [['home', ring, 'apartments']]
  assert.deepEqual(roofPigeons(blocks, roof), [])
  roof.face(ring.map(([x, z]) => [x, 13, z]))
  const ledges = roofPigeons(blocks, roof), count = ledges[0].ledge.length
  const townLedges = roofPigeons(town.buildings, { height: () => 10 })
  assert.ok(townLedges.length > 5)
  for (const p of townLedges) assert.ok(townLedges.every(q => p === q || hypot(p.x - q.x, p.z - q.z) >= 90))
  const options = { ledges, spots: [], where: () => undefined, flock: null }
  const { life, s, run } = scene(options)
  s.food = 'borodinsky'
  run(2)
  assert.equal(life.prey(60, 0, 5), null)
  assert.equal(life.company, 0)
  assert.equal(life.list.length, count)
  assert.ok(life.list.every(b => b.mode === 'perch' && b.y === 13 && roof.height(b.x, b.z) === 13))
  let stagger = false, high = false, calls = 0
  run(17, [], list => {
    const flying = list.filter(b => b.mode === 'fly')
    stagger ||= flying.length > 0 && flying.length < count && flying.length < list.length
    high ||= flying.length === count && flying.every(b => b.y > 16 && b.z < 0)
    calls += life.calls.filter(c => c.wings && c.count === count).length
  })
  assert.ok(stagger && high && calls === 1)
  const quiet = scene({ ...options, reduced: true })
  quiet.run(20)
  assert.ok(quiet.life.list.every(b => b.mode === 'perch'))
  quiet.life.disturb({ kind: 'paper', x: 60, y: 13, z: 0, radius: 2 })
  quiet.run(1)
  assert.ok(quiet.life.list.every(b => b.mode === 'fly'))
})

test('in spring a magpie takes fallen sticks to a fork and leaves a woven nest', () => {
  const trees = { woods: treeIndex([60, 0, -11, 12], 1), stems: () => () => ({ x: 60, z: -11, r: .16 }) }
  const options = { trees, flock: null, season: 0, spots: [], where: (x, z, kind) => kind === 'magpie' && 'yard' }
  const { life, run, of } = scene(options), { nest } = life, [builder] = of('magpie')
  assert.ok(nest && nest.sticks.length === 4)
  const group = new T.Group(), draw = nestView(group), [mesh] = group.children
  draw(nest)
  const start = mesh.count, carried = new Set(), matrix = new T.Matrix4()
  run(35, [], () => {
    draw(life.nest)
    if (!nest.carrier || builder.mode !== 'fly') return
    carried.add(nest.built)
    assert.equal(nest.carrier, builder)
    mesh.getMatrixAt(mesh.count - 2, matrix)
    const bill = new T.Vector3().setFromMatrixPosition(matrix)
    assert.ok(bill.distanceTo(builder) < .38)
  })
  assert.equal(carried.size, 4)
  assert.ok(nest.built === 4 && mesh.count > start + 30 && !nest.carrier)
  assert.ok(builder.mode === 'weave' && builder.y > 2)
  let glance = 0
  run(4, [], () => { glance = Math.max(glance, abs(builder.glance)) })
  assert.ok(glance > .35)
  life.disturb({ kind: 'blast', x: builder.x, y: builder.y, z: builder.z, radius: 2 })
  run(.5)
  assert.ok(builder.mode === 'fly' && life.nest === nest && mesh.count > start)
  draw(null)
  assert.ok(!mesh.visible)
  for (const more of [{ season: 1 }, { reduced: true }, { clear: () => false }]) assert.ok(!scene({ ...options, ...more }).life.nest)
})

test('a shower draws sparrows down to a puddle, their bills ripple the water and a cat scatters them', () => {
  const drops = [], pool = { x: 60, y: .08, z: -7, dx: .6, dz: .8, long: 1.4, wide: .34, level: () => .08 }
  const puddles = { sites: [pool], ripple(at, power) { drops.push({ ...at, power }) } }
  const options = { puddles, spots: [], where: () => undefined, flock: null }
  const { s, life, run } = scene(options)
  run(3)
  assert.equal(life.list.length, 0)
  s.weather = 'rain'
  run(3)
  assert.equal(life.list.length, 0)
  s.weather = 'clear'
  run(1)
  assert.equal(life.list.length, 3)
  assert.ok(life.list.every(b => b.kind === 'sparrow' && b.mode === 'fly' && b.y > 5))
  let low = false, swallow = false
  run(14, [], list => {
    low ||= list.some(b => b.lean < -.65)
    swallow ||= list.some(b => b.bow < -.3)
  })
  assert.ok(low && swallow && drops.length >= 3 && drops.length < 13)
  for (const d of drops) {
    const a = d.x - pool.x, b = d.z - pool.z
    assert.ok(hypot((a * pool.dx + b * pool.dz) / pool.long, (a * pool.dz - b * pool.dx) / pool.wide) < .65)
    assert.ok(d.power > 0 && d.power < 1 && d.y === pool.y)
  }
  const prey = life.prey(pool.x, pool.z, 1), count = drops.length
  assert.ok(prey && prey.y === pool.y)
  life.step(s, .04, [], 0, [{ x: prey.x, z: prey.z, pace: 1 }])
  run(1)
  assert.ok(life.list.every(b => b.mode === 'fly' && !b.flock.pool))
  assert.equal(drops.length, count)
  for (const more of [{ season: 3 }, { reduced: true }, { clear: () => false }]) {
    const other = scene({ ...options, ...more })
    other.s.weather = 'thunderstorm'
    other.run(1)
    other.s.weather = 'overcast'
    other.run(12)
    assert.equal(other.life.list.length, 0)
  }
})

test('ducklings only in summer, behind their mother', () => {
  for (let n = 0; n < 20; n++) {
    const flock = { seed: n / 20 }
    for (const season of [0, 2]) assert.ok(!crew(flock, season).includes('duckling') && crew(flock, season).includes('drake'))
    const summer = crew(flock, 1)
    if (summer.includes('duckling')) assert.ok(summer[0] === 'duck' && summer.length >= 6 && summer.filter(k => k !== 'duckling').length === 1)
  }
  const { run, of, s } = scene({ x: 75 })
  run(40)
  const [mother] = of('duck'), brood = of('duckling')
  assert.ok(brood.length >= 5)
  for (const d of brood) assert.ok(hypot(d.x - mother.x, d.z - mother.z) < 4)
  assert.ok(nearest(brood, s) > 5)
})

test('a duckling slips twice, scrambles up a low bank and slides back when alarmed', () => {
  for (const fright of [false, true]) {
    const { life, run, of } = scene({ x: 46, ground: () => -.34, where: () => undefined })
    const [chick] = of('duckling'), mother = of('duck')[0]
    let high = false, ashore = false, slips = 0, after = 0
    run(32, [], () => {
      if (ashore && chick.mode === 'climb') after += 1 / 30
      if (chick.mode !== 'climb') return
      assert.ok(hypot(mother.x - chick.x, mother.z - chick.z) < 2)
      if (chick.pitch > .45) high = true
      if (high && chick.climb.up < .05) { slips++; high = false }
      if (!ashore && chick.climb.up > .99) {
        ashore = true
        assert.ok(!pond(chick.x, chick.z) && chick.y > -.34)
        if (fright) life.disturb({ kind: 'blast', x: chick.x, y: chick.y, z: chick.z, radius: 4 })
      }
    })
    assert.ok(ashore && slips >= 2 && chick.mode === 'swim' && pond(chick.x, chick.z))
    assert.ok(fright ? after < 1 : after > 1.2)
  }
})

test('everybody meets the same flocks on the ground, and not everywhere', () => {
  let met = 0
  for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) for (const place of ['square', 'yard', 'meadow', 'shore', 'wood']) {
    const flock = groundFlock(i, j, fair, () => place)
    assert.deepEqual(groundFlock(i, j, fair, () => place), flock)
    if (!flock) continue
    met++
    assert.ok(flock.count > 0 && flock.count < 12 && birds[flock.kind].on === 'ground' && isAbout(flock.kind, fair))
    if (flock.kind === 'pigeon') assert.equal(place, 'square')
  }
  assert.ok(met > 800 && met < 5000)
  assert.equal(groundFlock(0, 0, fair, () => undefined), undefined)
  const pair = cranePair((x, z) => hypot(x + 400, z - 300) < 150 ? 1 : 0)
  assert.ok(pair && hypot(pair.x + 400, pair.z - 300) < 130)
  assert.equal(cranePair(() => 0), null)
})

test('only possible flocks ask about the ground and a pigeon spot is checked on approach', () => {
  const spot = { kind: 'pigeon', id: 'east', x: sight.ground, z: 0, count: 3, seed: .3 }
  let checks = 0, visits = 0
  const life = flocks({ spots: [spot], ground: () => 0, random: chance(5), where(x, z, kind) {
    checks++
    if (kind !== 'pigeon') return
    if (x === spot.x && z === spot.z) visits++
    return 'square'
  } })
  const step = more => life.step({ ...fair, ...more }, 1 / 60, [], 0)
  step({ timeOfDay: 'night' })
  step({ weather: 'thunderstorm' })
  assert.equal(checks, 0)
  step({ x: 0 })
  assert.equal(visits, 0, 'just outside the open radius')
  assert.ok(checks > 0 && checks < 5 * 16, 'some of the sixteen squares in reach cannot have a flock')
  step({ x: 6 })
  assert.equal(life.list.length, spot.count)
  step({ x: 12 })
  assert.equal(visits, 1, 'the flock is already here')
  step({ x: -100 })
  step({ x: 12 })
  assert.equal(visits, 2, 'the spot is checked again on a return visit')
  assert.equal(life.list.length, spot.count)
})

test('no bird stands inside a house', () => {
  const roofed = underRoof([['a', [[0, 0], [30, 0], [30, 10], [10, 10], [10, 30], [0, 30]]]])
  assert.ok(roofed(5, 5) && roofed(5, 25) && roofed(25, 5) && roofed(30.4, 5))
  assert.ok(!roofed(20, 20) && !roofed(32, 5) && !roofed(-2, 5) && !roofed(500, 500))
  const real = underRoof(town.buildings)
  assert.ok(town.buildings.filter(([, ring]) => ring.length > 3).every(([, ring]) => ring.every(([x, z]) => real(x, z))))
})

test('water birds stay on the water, the others on the ground', () => {
  for (const season of [0, 1, 2]) {
    const { run, life } = scene({ season, seed: 7 + season })
    run(90, [], list => {
      for (const b of list) {
        assert.ok([b.x, b.y, b.z, b.yaw, b.pitch, b.roll, b.flap].every(Number.isFinite), b.kind)
        if (b.mode === 'swim') assert.ok(pond(b.x, b.z), 'aground')
        if (b.mode === 'stand') assert.ok(!pond(b.x, b.z) && b.y >= 0 && b.y < .1, b.kind + ' ' + b.y)
      }
    })
    assert.ok(life.list.some(b => b.mode === 'swim') && life.list.some(b => b.mode === 'stand'))
  }
})

const square = { kind: 'pigeon', id: 'square', x: 60, z: -13, count: 8, seed: .31 }
test('quiet pigeons preen one shoulder at a time with their feet planted, and mallards preen afloat', () => {
  const { run } = scene({ spots: [square] })
  const starts = new Map(), sides = new Set()
  let duck = false, strokes = 0
  run(60, [], list => {
    for (const b of list) {
      if (!b.preen) continue
      if (b.mode === 'swim') {
        assert.ok(b.kind !== 'duckling' && b.dip < 0 && b.speed < .15)
        if (abs(b.glance) > 2) duck = true
      }
      if (b.kind !== 'pigeon') continue
      assert.ok(!b.speed && b.mode === 'stand' && !b.stride)
      if (!starts.has(b.preen)) starts.set(b.preen, [b.x, b.z, b.yaw])
      assert.deepEqual([b.x, b.z, b.yaw], starts.get(b.preen))
      if (abs(b.glance) > 2.2 && b.bow > .35) {
        sides.add(Math.sign(b.glance))
        strokes++
      }
    }
  })
  assert.ok(duck && strokes > 30 && sides.size === 2)
  const quiet = scene({ reduced: true, spots: [square] })
  quiet.run(20, [], list => assert.ok(list.every(b => !b.preen)))
})

test('preening stops for a nearby walker, food or a sudden alarm', () => {
  for (const cause of ['person', 'food', 'blast']) {
    const { life, s, run } = scene({ spots: [{ ...square, count: 1 }], flock: null, where: (x, z, kind) => kind === 'pigeon' && 'square' })
    const [b] = life.list
    for (let i = 0; i < 1200 && abs(b.glance) < 2.3; i++) life.step(s, 1 / 30)
    assert.ok(b.preen && abs(b.glance) >= 2.3)
    if (cause === 'blast') life.disturb({ kind: 'blast', x: b.x, y: b.y, z: b.z, radius: 3 })
    if (cause === 'food') s.food = 'nareznoy'
    run(cause === 'food' ? 1.4 : .4, cause === 'person' ? [{ slot: 1, x: b.x + 1.4, z: b.z }] : [])
    assert.ok(!b.preen && abs(b.glance) < .1, cause)
    assert.equal(b.mode === 'fly', cause === 'blast')
  }
})

test('a flock flies up from somebody running, and settles somewhere else', () => {
  const { s, life, run, of } = scene({ flock: null })
  const [first] = life.list.filter(b => b.mode === 'stand')
  assert.ok(first)
  const { flock } = first, count = flock.members.length, from = { x: flock.x, z: flock.z }
  let wings = 0, high = 0
  for (let i = 0; i < 400 && !wings; i++) {
    const d = hypot(first.x - s.x, first.z - s.z)
    s.x += (first.x - s.x) / d * .2
    s.z += (first.z - s.z) / d * .2
    life.step(s, 1 / 30, [], 0)
    wings += life.calls.length
  }
  assert.equal(wings, 1)
  assert.ok(hypot(first.x - s.x, first.z - s.z) > .8, 'nobody treads on them')
  run(1.2, [], () => { high = Math.max(high, ...flock.members.map(b => b.y)) })
  assert.ok(high > .8)
  assert.ok(flock.members.some(b => b.mode === 'fly' && b.open > .9))
  run(16)
  assert.ok(flock.members.every(b => b.mode === 'stand'))
  assert.ok(!flock.members.length || flock.members.length === count && hypot(flock.x - from.x, flock.z - from.z) > 8)
  assert.ok(of(...birdIds).every(b => b.mode !== 'fly'))
})

test('Lightfoot softens approach to a flock, but stepping right up to it still frightens the birds', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const spot = { kind: 'pigeon', id: 'square', x: 60, z: 0, count: 1, seed: .3 }
  for (const lightfoot of [0, 20]) {
    const { s, life } = scene({ x: 50, flock: null, spots: [spot], where: (x, z, kind) => kind === 'pigeon' && 'square' })
    const bird = life.list.find(b => b.kind === 'pigeon')
    Object.assign(s, { lightfoot, x: bird.x + 1.5, z: bird.z })
    life.step(s, 1 / 30)
    assert.ok(!bird.flock.fled)
    s.x -= .12
    life.step(s, 1 / 30)
    assert.equal(!!bird.flock.fled, !lightfoot)
    if (lightfoot) {
      for (let i = 0; i < 5; i++) {
        s.x -= .12
        life.step(s, 1 / 30)
      }
      assert.ok(bird.flock.fled)
    }
  }
})

test('thunder sends a flock already in view into the tree canopy', () => {
  const tree = { x: 51, y: 9, z: -12 }
  const { life, s, run } = scene({ spots: [square], where: (_, z, k) => k === 'pigeon' && 'square', crown: () => tree, flock: null })
  const flock = life.list.slice()
  assert.ok(flock.length)
  s.weather = 'thunderstorm'
  run(.9)
  assert.ok(flock.every(b => b.mode === 'fly' && b.y > 0 && hypot(b.to.x - tree.x, b.to.z - tree.z) < 1 && b.to.hide))
  run(4)
  assert.equal(life.list.length, 0)
  s.weather = 'clear'
  run(1)
  assert.equal(life.list.length, flock.length)
})

test('a blast lifts the adult ducks, but swans and broods paddle away together', () => {
  for (const flock of [{ ...swimmers, seed: .8 }, { ...swimmers, seed: .2 }, { ...swimmers, seed: .4, swans: true }]) {
    const { life, run, of } = scene({ flock, where: () => undefined })
    const [lead] = of('duck', 'drake', 'swan'), group = lead.flock.members
    const blast = { kind: 'blast', x: lead.x + 4, y: lead.y, z: lead.z, radius: 8 }
    life.disturb(blast)
    if (group.every(b => birds[b.kind].pace)) {
      run(.8)
      assert.ok(group.every(b => b.mode === 'fly' && b.y > blast.y))
    } else {
      run(3.8)
      assert.ok(group.every(b => b.mode === 'swim' && pond(b.x, b.z) && hypot(b.x - lead.x, b.z - lead.z) < 4))
      assert.ok(nearest([lead], blast) > 5.4)
      run(2)
      assert.ok(lead.speed < .6)
    }
  }
})

test('whoever is startled flies past a house and not through it', () => {
  let through = 0, flights = 0
  for (let seed = 1; seed < 25; seed++) {
    // A long house behind the birds, and a tree to hide in on the other side of it.
    let wall = Infinity, dx = 1, dz = 0
    const clear = (ax, az, bx, bz) => {
      const a = ax * dx + az * dz - wall, b = bx * dx + bz * dz - wall
      return a * b >= 0 || wall === Infinity || abs((az * b - bz * a) / (b - a) * dx - (ax * b - bx * a) / (b - a) * dz) > 40
    }
    const { s, life } = scene({ flock: null, seed, clear, crown: (x, z) => ({ x: x + 20 * dx, z: z + 20 * dz, y: 7 }) }), first = life.list.find(b => b.mode === 'stand')
    if (!first) continue
    const d = hypot(first.x - s.x, first.z - s.z)
    dx = (first.x - s.x) / d
    dz = (first.z - s.z) / d
    wall = Math.max(...first.flock.members.map(b => b.x * dx + b.z * dz)) + 1.5
    for (let i = 0; i < 5 * d + 30; i++) {
      if (first.mode === 'stand') Object.assign(s, { x: s.x + .2 * dx, z: s.z + .2 * dz })
      const was = first.flock.members.map(b => [b, b.x, b.z])
      life.step(s, 1 / 30, [], 0)
      for (const [b, x, z] of was) if (b.mode === 'fly' && ++flights && !clear(x, z, b.x, b.z)) through++
    }
  }
  assert.ok(flights > 500 && !through, `${through} of ${flights}`)
})

test('standing quietly with bread brings the ducks over, and crumbs feed them', () => {
  const met = food => {
    const { s, life, run, of } = scene({ x: 42.5, food })
    s.food = food
    let eaten = 0, crumb = new Set()
    run(70, [], () => {
      for (const c of life.scraps) crumb.add(c)
    })
    eaten = [...crumb].filter(c => c.eaten).length
    return { near: nearest(of('duck', 'duckling'), s), crumbs: crumb.size, eaten }
  }
  const fed = met('nareznoy'), without = met(undefined)
  assert.ok(fed.near < 5 && fed.crumbs > 6 && fed.eaten > 3, JSON.stringify(fed))
  assert.ok(without.near > fed.near && without.crumbs === 0)
  for (const id of foodIds) assert.equal(typeof crumbs(id), 'boolean')
  // Everything on the list can be held, and no kind of loaf is left out.
  for (const id of crumbIds) assert.ok(isFood(id), id)
  for (const id of ['borodinsky', 'darnitsky', 'nareznoy', 'kirpich', 'fire-bread', 'bublik', 'semechki']) assert.ok(crumbs(id), id)
  assert.ok(!crumbs('kvas') && !crumbs(undefined))
})

test('a pair of pigeons tussle over a crumb, one backs off and the winner eats it', () => {
  const spots = [{ kind: 'pigeon', x: 60, z: -6, seed: .4, count: 8, id: 'bread' }]
  const { run, s, life, of } = scene({ spots, flock: null })
  s.food = 'borodinsky'
  let crumb, jumped = false, lunged = false, heard = 0
  run(12, [], () => {
    heard += life.calls.filter(c => c.wings).length
    const pair = of('pigeon').filter(b => b.squabble)
    if (!pair.length) return
    assert.equal(pair.length, 2)
    const winner = pair.find(b => b.bite), other = winner.squabble.rival
    crumb ??= winner.bite
    assert.equal(winner.bite.by, winner)
    assert.equal(other.squabble.rival, winner)
    jumped ||= other.open > .8 && other.y > .06
    lunged ||= winner.lean < -.35
  })
  assert.ok(crumb?.eaten && jumped && lunged && heard)
})

test('friends frighten and feed them too', () => {
  const { life, run, of, s } = scene({ x: 75 })
  run(20, [{ slot: 2, x: 42, z: 0, yaw: Math.PI / 2, food: 'nareznoy' }])
  run(30, [{ slot: 2, x: 42, z: 0, yaw: Math.PI / 2, food: 'nareznoy' }])
  assert.ok(nearest(of('duck'), { x: 42, z: 0 }) < 6)
  assert.ok(life.company > 0 && nearest(of('duck'), s) > 20)
})

test('nothing moves on the map, and the birds come afresh after a jump', () => {
  const { s, life } = scene()
  s.mode = 'map'
  assert.equal(life.step(s, 1, [], 0), false)
  Object.assign(s, { mode: 'walk', x: 5000, z: 5000 })
  life.step(s, 1 / 30, [], 0)
  assert.ok(life.list.every(b => hypot(b.x - s.x, b.z - s.z) < sight.air + 60))
  assert.ok(!life.list.some(b => b.mode === 'swim'))
})

test('cranes cross the sky in a wedge in autumn and in spring, the same one for everybody', () => {
  const seen = season => [...Array(840)].filter((_, t) => wedge(t, { ...fair, season })).length
  assert.ok(seen(2) > 100 && seen(2) < 420 && seen(0) > 100)
  assert.equal(seen(1) + seen(3), 0)
  assert.equal(wedge(10, { ...fair, season: 2, weather: 'mist' }), undefined)
  const a = scene({ season: 2 }), b = scene({ season: 2, seed: 99 })
  for (const { life, s } of [a, b]) life.step(s, 1 / 30, [], 47)
  const wedges = [a, b].map(({ life }) => life.list.filter(b => b.high).map(({ x, y, z }) => [x, y, z]))
  assert.ok(wedges[0].length >= 13)
  assert.deepEqual(wedges[0], wedges[1])
  assert.ok(wedges[0].every(p => p[1] > 80))
  // No two fly in one place.
  const spots = [...Array(24)].map((_, i) => inWedge(i, 5))
  for (const [i, p] of spots.entries()) for (const q of spots.slice(i + 1)) assert.ok(hypot(p[0] - q[0], p[1] - q[1]) > 1.5)
})

test('every bird has the size of its kind and wings on both sides', () => {
  for (const id of birdShapes) {
    const g = birdGeometry(id), { position, color, part } = g.attributes
    for (const a of [position, color, part, g.attributes.normal]) assert.ok(a.array.every(Number.isFinite), id)
    assert.ok(position.count / 3 < 1300, id)
    g.computeBoundingBox()
    const { min, max } = g.boundingBox, kind = birds[id === 'craneFlying' ? 'crane' : id]
    assert.ok(abs(min.x + max.x) < .01 * kind.length, id)
    if (id !== 'craneFlying') assert.ok((max.z - min.z) / kind.length > .85 && (max.z - min.z) / kind.length < 1.1, id)
    if (kind.pace && id !== 'crane') assert.ok(part.array.includes(3) && part.array.includes(-3), id)
    if (kind.on === 'ground' && id !== 'craneFlying') assert.ok(part.array.includes(5) && min.y > -.01 && min.y < .01, id)
  }
})

test('drawing passes on every bird in sight and none behind', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.5, .1, 500), draw = birdView(scene)
  camera.updateMatrixWorld()
  const bird = (kind, x, z, more) => ({ kind, x, y: 0, z, yaw: 0, pitch: 0, roll: 0, head: 0, flap: 0, open: 0, legs: 1, size: 1, tone: 1, mode: 'stand', speed: 0, ...more })
  draw([bird('crow', 0, -8, { glance: -2.5, bow: .25 }), bird('crow', 0, 30), bird('crane', 0, -9, { open: 1 }), bird('drake', 1, -5, { mode: 'swim', speed: .5 })], [], camera)
  const crow = scene.getObjectByName('birds').children[birdShapes.indexOf('crow')]
  assert.equal(crow.look.getY(0), -2.5)
  assert.equal(crow.look.getW(0), .25)
  const shown = scene.getObjectByName('birds').children.filter(m => m.visible).map(m => m.count)
  // One crow with its shadow, a crane on the wing with its own, and a drake with its wake.
  assert.equal(shown.reduce((a, b) => a + b), 6)
  draw([], [], camera)
  assert.ok(scene.getObjectByName('birds').children.every(m => !m.visible))
})

test('the voices belong to birds that are there', () => {
  for (const kind of ['duck', 'crane', 'sparrow', 'pigeon']) assert.equal(calls[kind].site(), null)
  const { life } = scene({ season: 2 })
  assert.equal(life.heard('duck').length, life.list.filter(b => b.kind === 'duck' || b.kind === 'drake').length)
  assert.ok(life.heard('duck').every(p => p.length === 2))
})
