// What lies in the forest, and walking among the trees: round the trunks, over
// the fallen ones, up the boulders and across the brooks.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Scene, Vector3 } from 'three'
import { eastGrade } from '../src/eastRidge.js'
import { readTown } from './townData.mjs'
import { treeIndex } from '../src/fallenSticks.js'
import { groveGround } from '../src/groveGround.js'
import { drawnKinds } from '../src/treeKinds.js'
import { sampler } from '../src/paving.js'
import { surveyWoods } from '../src/mushroomPlan.js'
import { openGround } from '../src/outskirts.js'
import { roadIndex } from '../src/roads.js'
import { channels } from '../src/streams.js'
import { walker } from '../src/walk.js'
import { floorGeometry, woodFloorView } from '../src/woodFloorModel.js'
import { anthill, anthillTop, boulderShapes, boulderTop, logShapes, stumpShapes, trunkRadius, woodFloor } from '../src/woodFloorPlan.js'

const bytes = path => {
  const raw = readFileSync(path)
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)
}
const { hypot, sin, cos, max, abs, PI } = Math
const woods = surveyWoods(new Uint16Array(bytes('public/geo/trees.bin')))
const town = readTown()
const grid = new Int16Array(bytes('public/geo/height.bin'))
eastGrade(grid, town)
const H = sampler(grid), roads = roadIndex(town.roads), streams = channels(town, H, roads)
const soil = (x, z) => streams.floor(x, z, H(x, z))
const clear = (x, z, r) => !roads.blocked(x, z, null, r + .35) && !streams.inside(x, z, r + .1)
const plan = () => woodFloor(woods, soil, clear, streams.lines)
// Only what stands where one can walk.
const things = plan(), all = things.near(0, 0, 2800).filter(p => openGround(p.x - 6, p.z - 6) && openGround(p.x + 6, p.z + 6)), bridges = all.filter(p => p.bridge)
const kinds = kind => all.filter(p => p.kind === kind)

// A walker in the open with only the forest around, W held down along `heading`.
function hike(x, z, dx, dz, seconds, { floor = (a, b) => things.level(a, b, soil(a, b)), round = things.solid, run = false } = {}) {
  const s = { mode: 'walk', x, z, yaw: Math.atan2(-dx, -dz), pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1 }
  const player = walker({ buildings: [], lakes: [], roads: [] }, s, true, floor, soil, undefined, undefined, { round, rests: things.seats, beneath: (a, b) => things.beneath(a, b, soil(a, b)) })
  const track = []
  for (let i = 0; i < seconds * 60; i++) {
    player.step(1 / 60, 0, -1, run)
    track.push([s.x, s.z, player.surface(s.x, s.z)])
  }
  return { s, player, track }
}

test('the same things lie in the same places for everybody', () => {
  const other = plan()
  // This one comes from the other side of the forest.
  for (const [x, z] of [[1600, 400], [1530, 330], [1480, 280]]) other.near(x, z, 15)
  const name = p => `${p.kind}${p.shape} ${p.x} ${p.z} ${p.y} ${p.yaw}`
  assert.deepEqual(other.near(1500, 300, 60).map(name).sort(), things.near(1500, 300, 60).map(name).sort())
  assert.ok(things.near(1500, 300, 60).length > 30)
})

test('there is plenty of each kind, and none of it lies on a road or through a tree', () => {
  for (const [kind, least] of [['log', 3000], ['boulder', 3000], ['stump', 1500], ['anthill', 500]]) assert.ok(kinds(kind).length > least, `${kind} ${kinds(kind).length}`)
  for (const p of all) {
    assert.ok([p.x, p.y, p.z, p.yaw, p.size, p.reach].every(Number.isFinite))
    assert.ok(!roads.blocked(p.x, p.z, null, .3), `${p.kind} on a road at ${p.x} ${p.z}`)
  }
  for (const p of kinds('log')) for (let i = 0; i <= 8; i++) {
    const t = i / 8 - .5, x = p.x + p.dx * p.length * t, z = p.z + p.dz * p.length * t
    assert.ok(woods.trunk(x, z, 1) >= 0)
    woods.each(x, z, 1, (a, b, tall) => assert.ok(hypot(a - x, b - z) > .012 * tall + .05, `through a tree at ${x} ${z}`))
  }
})

test('a fallen trunk lies on the ground from end to end and can be stepped over', () => {
  for (const p of kinds('log')) {
    let highest = -9
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, x = p.x + p.dx * p.length * (t - .5), z = p.z + p.dz * p.length * (t - .5), r = p.foot + (p.tip - p.foot) * t, gap = p.from + (p.to - p.from) * t - r - soil(x, z)
      highest = max(highest, gap)
      assert.ok(gap > -2 * r - .02 || p.bridge, `buried at ${x} ${z}: ${gap}`)
    }
    if (!p.bridge) assert.ok(highest < .4, `in the air at ${p.x} ${p.z}: ${highest}`)
  }
})

test('dozens of brooks have a trunk to cross on, and it holds you above the water', () => {
  assert.ok(bridges.length > 20, `${bridges.length}`)
  let crossed = 0
  for (const p of bridges) {
    const water = streams.nearest(p.x, p.z, 3)
    assert.ok(p.y - water.level > .1, `under water at ${p.x} ${p.z}`)
    // From the tip towards the foot, starting on the trunk.
    const x = p.x + p.dx * (p.length / 2 - .3), z = p.z + p.dz * (p.length / 2 - .3), { track } = hike(x, z, -p.dx, -p.dz, .74 * p.length / 3.2)
    if (track.every(([a, b, y]) => y > water.level - .05)) crossed++
  }
  assert.ok(crossed > .9 * bridges.length, `${crossed} of ${bridges.length}`)
})

test('the models are as high as the ground you walk on', () => {
  const highest = (kind, shape, x, z, r) => {
    const at = floorGeometry(kind, shape).attributes.position
    let top = -9
    for (let i = 0; i < at.count; i++) if (hypot(at.getX(i) - x, at.getZ(i) - z) < r) top = max(top, at.getY(i))
    return top
  }
  for (let shape = 0; shape < boulderShapes; shape++) for (const [u, v] of [[0, 0], [.4, .2], [-.3, .4], [.1, -.5]]) {
    const top = boulderTop(shape, u, v)
    assert.ok(top > .2 && top < 1.35)
    assert.ok(abs(highest('boulder', shape, u, v, .09) - top) < .13, `boulder ${shape} at ${u} ${v}`)
  }
  for (const [shape, { height }] of stumpShapes.entries()) assert.ok(abs(highest('stump', shape, 0, 0, .3) - height) < .02)
  for (const [shape, { length, foot }] of logShapes.entries()) assert.ok(abs(highest('log', shape, -.4 * length, 0, .45) - foot) < .13, `log ${shape}`)
  assert.ok(abs(highest('anthill', 0, 0, 0, .1) - anthill.height) < .05)
  assert.equal(anthillTop(1), 0)
  for (const kind of ['log', 'stump', 'boulder', 'anthill']) for (const small of [false, true]) {
    const g = floorGeometry(kind, 0, small)
    assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite))
    assert.ok(g.index.count / 3 < (small ? 900 : 1500), `${kind} has ${g.index.count / 3} triangles`)
  }
})

test('boots meet the rendered sides of narrow and broad boulders, even after turning', () => {
  const stones = kinds('boulder')
  const samples = Array.from({ length: boulderShapes }, (_, shape) =>
    [.7, .98].map(ratio => stones.find(p => p.shape === shape && p.size > 1 && abs(p.depth / p.size - ratio) < .02)))
  assert.ok(samples.flat().every(Boolean))
  for (const small of [false, true]) {
    const scene = new Scene(), ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    woodFloorView(scene, { position: new Vector3() }, { near: () => samples.flat() }, { value: new Vector3() }, small).draw(0)
    const batches = scene.children.filter(m => m.name === 'boulder')
    assert.equal(batches.length, boulderShapes)
    for (const [shape, pair] of samples.entries()) for (const p of pair) {
      const c = cos(p.yaw), s = sin(p.yaw)
      for (const [u, v] of [[0, 0], [-.37, .44], [.63, -.2], [.1, .55]]) {
        const x = p.x + u * p.size * c + v * p.depth * s, z = p.z - u * p.size * s + v * p.depth * c
        ray.ray.origin.set(x, p.y + 3, z)
        const [hit] = ray.intersectObject(batches[shape])
        assert.ok(hit && abs(hit.point.y - things.level(x, z, -Infinity)) < .07, `shape ${shape} at ${u} ${v}`)
        assert.ok(abs(batches[shape].geometry.attributes.trait.getZ(hit.instanceId) - p.mineral) < 1e-6)
      }
    }
  }
})

test('trunks are solid, and you slide round one even when you walk straight at it', () => {
  const flat = () => 0
  for (const tall of [8, 16, 26]) for (const aside of [0, .05, -.12, .3]) for (const run of [false, true]) {
    const r = trunkRadius(tall), round = (x, z, visit) => visit(0, 0, r)
    const { s, track } = hike(aside, 4, 0, -1, 4.5, { floor: flat, round, run })
    assert.ok(track.every(([x, z]) => hypot(x, z) > r - .02), `inside a tree of ${tall} m`)
    assert.ok(s.z < -2, `stuck in front of a tree of ${tall} m, ${aside} aside: ${s.x} ${s.z}`)
  }
})

test('a corner between two trunks does not trap you, and neither does standing inside one', () => {
  const pair = (x, z, visit) => {
    visit(-.42, 0, .4)
    visit(.42, 0, .4)
  }
  const { s } = hike(0, 2, 0, -1, 2, { floor: () => 0, round: pair })
  const back = hike(s.x, s.z, 0, 1, 1, { floor: () => 0, round: pair })
  assert.ok(back.s.z > s.z + 1.5)
  const within = hike(.1, .05, 1, 0, 1, { floor: () => 0, round: (x, z, visit) => visit(0, 0, .45) })
  assert.ok(within.s.x > 1.5)
})

test('the trunks in the farthest villages are known too', () => {
  assert.equal(treeIndex(new Float32Array([-2790, 0, 2790, 20]), 1).trunk(-2790, 2790, 1), 0)
})

test('the forest can still be crossed on foot in every direction', () => {
  const round = (x, z, visit) => {
    woods.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
    things.solid(x, z, visit)
  }
  let reached = 0, tried = 0
  for (const [x, z] of [[1500, 300], [0, 1300], [-1100, -500], [700, 1500]]) for (let i = 0; i < 8; i++) {
    const dx = cos(i * PI / 4), dz = sin(i * PI / 4), { s } = hike(x, z, dx, dz, 20, { round, run: true })
    tried++
    if ((s.x - x) * dx + (s.z - z) * dz > 60) reached++
  }
  assert.ok(reached >= tried - 3, `${reached} of ${tried}`)
})

test('big stones are climbed, anthills are walked round, and a step on wood sounds of wood', () => {
  const stone = kinds('boulder').find(p => p.size > 1.2), over = hike(stone.x + 3, stone.z, -1, 0, 3)
  assert.ok(max(...over.track.map(([, , y]) => y)) > stone.y + .5 * stone.height)
  const hill = kinds('anthill').find(p => p.size > .9), round = hike(hill.x + 3, hill.z + .05, -1, 0, 3)
  assert.ok(round.track.every(([x, z]) => hypot(x - hill.x, z - hill.z) > .8 * hill.radius))
  assert.ok(round.s.x < hill.x - 1)
  const log = kinds('log').find(p => p.foot > .18 && !p.bridge), mid = [log.x - .2 * log.length * log.dx, log.z - .2 * log.length * log.dz]
  assert.equal(things.beneath(...mid, soil(...mid)), 'wood')
  assert.equal(things.beneath(stone.x, stone.z, soil(stone.x, stone.z)), 'stone')
  assert.equal(things.beneath(mid[0] + 40, mid[1], 1e3), undefined)
})

test('a trunk, a stump and a low stone are good to sit on', () => {
  for (const kind of ['log', 'stump', 'boulder']) {
    const p = kinds(kind).find(p => things.seats(p.x, p.z).some(r => hypot(r.x - p.x, r.z - p.z) < 3 && Number.isFinite(r.y)))
    const [seat] = things.seats(p.x, p.z).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z)), { s, player } = hike(seat.x - sin(seat.a) * 1.2, seat.z + cos(seat.a) * 1.2, sin(seat.a), -cos(seat.a), .01)
    assert.ok(player.seatAction(), `no seat on a ${kind}`)
    player.toggleSeat()
    assert.ok(s.seat, kind)
    assert.ok([s.x, s.z, s.yaw, s.pitch, s.seat.y].every(Number.isFinite), `nothing to see from a ${kind}`)
  }
})

test('the ground knows how thick the woods around it are', () => {
  const rows = []
  woods.each(1500, 300, 60, (x, z, tall) => rows.push(x, 0, z, tall))
  const dim = 1401, { thick } = groveGround(new Float32Array(rows), rows.length / 4, dim)
  const at = (x, z) => thick[Math.round((z + 2800) / 4) * dim + Math.round((x + 2800) / 4)]
  assert.ok(at(1500, 300) > 150)
  assert.equal(at(890, 90), 0)
})

test('it also knows whether pines, spruces or leafy trees stand there', () => {
  // A row of ten trees of each sort, 200 m from the next.
  const sorts = [drawnKinds.pine, drawnKinds.youngPine, drawnKinds.closedSpruce, drawnKinds.birch, drawnKinds.aspen], rows = [], species = []
  sorts.forEach((kind, k) => { for (let i = 0; i < 10; i++) { rows.push(200 * k, 0, 4 * i, 12); species.push(kind, .5, .5, .5) } })
  const dim = 1401, { thick, leafy, spruce } = groveGround(new Float32Array(rows), 50, dim, 1, new Float32Array(species))
  const at = (list, k) => list[(700 + 4) * dim + 700 + 50 * k]
  sorts.forEach((_, k) => assert.ok(at(thick, k) > 100))
  assert.deepEqual(sorts.map((_, k) => at(leafy, k)), [0, 0, 0, 255, 255])
  assert.deepEqual(sorts.map((_, k) => at(spruce, k)), [0, 0, 255, 0, 0])
  // One of three.
  const mixed = groveGround(new Float32Array([0, 0, 0, 9, 1, 0, 0, 9, 0, 0, 1, 9]), 3, dim, 1, new Float32Array([0, 0, 0, 0, 1, 0, 0, 0, 5, 0, 0, 0]))
  for (const part of [mixed.leafy, mixed.spruce]) assert.ok(Math.abs(part[700 * dim + 700] - 85) < 2)
})

test('leaves lie under trees planted by hand too, and no line parts two kinds of floor', () => {
  // Pines in the west and planted birches in the east. The last row is a spray of leaves on a branch.
  const rows = [], species = [], dim = 1401
  for (let x = -60; x < 0; x += 5) for (let z = -40; z <= 40; z += 5) { rows.push(x, 0, z, 14); species.push(drawnKinds.pine, 0, 0, 0) }
  const count = rows.length / 4
  for (let x = 2; x < 60; x += 5) for (let z = -40; z <= 40; z += 5) { rows.push(x, 0, z, 9); species.push(drawnKinds.birch, 0, 0, 0) }
  rows.push(400, 0, 0, 9)
  species.push(9, 0, 0, 0)
  const { thick, leafy } = groveGround(new Float32Array(rows), count, dim, 1, new Float32Array(species), rows.length / 4)
  const at = (list, x) => list[700 * dim + 700 + x / 4]
  assert.ok(at(thick, -32) > 200 && at(thick, 32) === 0)
  assert.equal(at(leafy, -32), 0)
  assert.equal(at(leafy, 32), 255)
  assert.equal(at(leafy, 400), 0)
  for (let x = -40; x < 40; x += 4) assert.ok(Math.abs(at(leafy, x) - at(leafy, x + 4)) < 110)
})
