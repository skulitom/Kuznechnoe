import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { eastMap } from '../src/eastRidge.js'
import { footing } from '../src/footing.js'
import {
  alongWood, birchLog, lakeHeath, lakeRoad, lakeView, lakeWood, lakeWoods, laneHalf, surfaceAt, woodBox, woodClearing,
  woodLength, woodSpot, woodSurface,
} from '../src/lakeWoods.js'
import { sampler } from '../src/landscape.js'
import { onNorthRoad } from '../src/northRoad.js'
import { vergePoint } from '../src/okunovkaVerge.js'
import { roadIndex } from '../src/roads.js'
import { beachClearing } from '../src/shoreAccess.js'
import { walker } from '../src/walk.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const file = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(file.buffer, file.byteOffset, file.length / 2))
const lanes = roadIndex(town.roads)
const wood = lakeWood(town)
const all = [...wood.stems, ...wood.trees]

test('the wood follows the mapped lake road', () => {
  const legs = town.roads.filter(([p, w, dirt]) => !dirt && w > 6 && onNorthRoad(p[0])).sort((a, b) => b[0][0][1] - a[0][0][1])
  assert.deepEqual(lakeRoad, legs.flatMap(([line], i) => (i ? line.slice(1) : line)))
  assert.ok(woodLength > 1280 && woodLength < 1300)
})

test('the trees stand close together on both sides, as in the views of 2025', () => {
  const counts = []
  for (let s = 200; s < 1260; s += 40) for (const side of [-1, 1]) {
    const middle = woodSpot(s + 20, side * 9)
    if ([0, 20, 40].some((d) => lakeView(...woodSpot(s + d, side * 6))) || beachClearing(...middle, 9)) continue
    if (side < 0 && s > 970 && s < 1165) continue
    const near = wood.stems.filter((t) => { const [a, off] = alongWood(t.x, t.z); return a >= s && a < s + 40 && off * side > 0 && Math.abs(off) < 11 })
    // Fewer only where a side track leaves.
    assert.ok(near.length >= 5, `${near.length} trunks by the road at ${s}, side ${side}`)
    counts.push(near.length)
  }
  assert.ok(counts.length > 30 && counts.filter((n) => n >= 7).length > counts.length * .9, counts.join(' '))
  // Pines, spruces and birches together, and nothing taller than a grown pine.
  const share = (test) => all.filter(test).length / all.length
  assert.ok(share((t) => t.k === -4) > .25 && share((t) => t.k < 0 && t.k > -4) > .2 && share((t) => t.k === 0 || t.k === 1) > .1)
  assert.ok(all.every((t) => t.h > 1.5 && t.h < 22.1 && t.r < .21))
})

test('no tree stands on a road, on the beach, in the car park or in front of the lake', () => {
  for (const { x, z } of all) {
    assert.ok(!lanes.blocked(x, z, null, 1.7), [x, z])
    assert.ok(!beachClearing(x, z, 1.5) && !lakeView(x, z), [x, z])
    assert.ok(woodClearing(x, z) || Math.abs(alongWood(x, z)[1]) > 25.9 || alongWood(x, z)[0] < 101, [x, z])
  }
  for (const [x, z, h] of wood.saplings) assert.ok(!lanes.blocked(x, z, null, 1.2) && h < 4.7, [x, z])
  for (const [x, z] of [...wood.tufts, ...wood.ferns]) assert.ok(!lanes.blocked(x, z, null, .1), [x, z])
  for (const u of [-20, 0, 40, 80]) for (const w of [-12, 8, 30]) assert.ok(!woodClearing(...vergePoint(u, w)), [u, w])
  // The garages by the first bend keep their yards.
  for (const [, ring] of town.buildings) for (const [a, b] of ring)
    if (a > -380 && a < -280 && b < -640 && b > -740) assert.ok(all.every((t) => Math.hypot(t.x - a, t.z - b) > 1.2), [a, b])
})

test('the same trees come up every time, and other places do not wait for them', () => {
  const again = lakeWood({ ...town, roads: [...town.roads] })
  assert.deepEqual(again, wood)
  assert.deepEqual(lakeWood({ roads: [[[[0, 0], [10, 0]], 4]] }), { stones: [], stems: [], trees: [], saplings: [], tufts: [], ferns: [] })
})

test('a walker can go the whole way and meets trunks beside the road', () => {
  const p = walker(town, {}, true)
  for (let s = 100; s < woodLength; s += 3) for (const off of [-1.4, 0, 1.4]) {
    const [x, z] = woodSpot(s, off)
    assert.deepEqual(p.start(x, z, 0), { x, z })
  }
  for (const { x, z } of wood.stems) assert.ok(p.start(x, z, 0).error, [x, z])
})

test('the ground sounds like what the road is made of', () => {
  const under = footing(town)
  const at = (s, off = 0) => { const [x, z] = woodSpot(s, off); return under({ x, z, season: 1 }) }
  assert.deepEqual([400, 850, 1090, 1230].map((s) => at(s)), ['asphalt', 'gravel', 'asphalt', 'earth'])
  assert.equal(at(400, 3.2), 'litter')
  assert.equal(at(40), 'asphalt')
  // The lane is narrower than the strip it is drawn on, and never stops.
  for (let s = 96; s < woodLength; s += 5) assert.ok(laneHalf(s) > 1.5 && laneHalf(s) < 3.2 && surfaceAt(s))
  assert.equal(woodSurface(0, 0), undefined)
})

test('the boulders lie where the side track leaves, clear of both roads', () => {
  const stones = wood.stones
  for (const { x, z, r } of stones) assert.ok(!lanes.blocked(x, z, null, Math.min(.5, r)), [x, z])
  // From the camera of 2025 the pale one is a little right of north, seven or eight metres off.
  const eye = [-375.05, -795.4], [{ x, z, r }] = stones
  const bearing = Math.atan2(x - eye[0], eye[1] - z) * 180 / Math.PI
  assert.ok(bearing > -4 && bearing < 16 && Math.hypot(x - eye[0], z - eye[1]) > 5 && Math.hypot(x - eye[0], z - eye[1]) < 9, [bearing, x, z])
  assert.ok(r > .6)
  assert.ok(wood.stems.every((t) => t.k >= 0 || Math.hypot(t.x - x, t.z - z) > 7))
  assert.ok(stones.length > 60)
})

test('everything is planted inside the box that the ground and the needles use', () => {
  const plants = { trees: [], shrubs: [], meadow: [], grass: [] }, rods = []
  const frame = (x, y, z) => ({ local: (u, v, w) => new Vector3(x + u, y + v, z + w) })
  lakeWoods({ H, data: town, plants, frame, rod: (a, b, r) => rods.push([a, b, r]) })
  const [west, north, east, south] = woodBox
  const inside = (x, z) => x > west && x < east && z > north && z < south
  for (const [x, z, , , , , near] of plants.trees) assert.ok(inside(x, z) && near > 0 && near < 1, [x, z])
  assert.ok(plants.trees.length > 2500 && plants.meadow.length > 9000)
  for (const list of [plants.shrubs, plants.meadow, plants.grass]) assert.ok(list.every(Number.isFinite))
  // The birch log lies on the ground at the edge of the road.
  const [a, b] = rods[0]
  assert.ok(a.distanceTo(b) > 3.5 && a.distanceTo(b) < 5)
  for (const [x, y, z] of [a, b]) assert.ok(y - H(x, z) > .05 && y - H(x, z) < .15 && lanes.blocked(x, z, null, 1.1) && !lanes.blocked(x, z, null, .4))
  assert.ok(birchLog.r < .2)
  for (const { box, keep } of lakeHeath) assert.ok(box[0] > west - 20 && box[2] < east + 20 && !keep(...woodSpot(500)))
})
