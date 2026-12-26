import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { site, squareRing } from '../src/allotmentPlan.js'
import { ascentGround } from '../src/ascentGround.js'
import { carPlan } from '../src/carPlan.js'
import { roadLampSites } from '../src/lampPosts.js'
import { mappedRoads } from '../src/mappedRoads.js'
import { bankWalks, slopeCars, utilityPoles } from '../src/novostroyekAscent.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { linePaint, novostroyekRoad, novostroyekVerges, shoulderTone } from '../src/novostroyekRoad.js'
import {
  brokenLines, coatWidth, crossingAt, crossingSigns, freshTar, mouths, poles, poleSpot, prioritySigns, road, roadsideShop, route, sandLots, shoreStart, shoulders, solidLines, stopSign, streetName,
  stretch, townBlocks, townGrowth, townOpening,
} from '../src/novostroyekRoadPlan.js'
import { sampler } from '../src/paving.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const distance = (x, z, line) => Math.min(...line.slice(1).map((b, i) => {
  const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}))
const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
const total = road.along(...route.at(-1))[0]
const street = (x, z) => distance(x, z, route)
const others = town.roads.filter(([line, , , name]) => name !== streetName && line.some(([x, z]) => x > 850 && x < 1940 && z > -150 && z < 740))
const lane = (x, z) => Math.min(...others.map(([line, width]) => distance(x, z, line) - width / 2))
const walls = town.buildings.filter(([, ring]) => ring.some(([x, z]) => street(x, z) < 60)).map(([, ring]) => ring)
const { trees, bushes } = townGrowth(town), blocks = townBlocks(town)

test('a walker on either edge of the Forty Steps shortcuts clears the pines, poles and parked cars', () => {
  const plants = { trees: [], grass: [], shrubs: [] }, skip = () => {}
  ascentGround({
    H, plants, strip: skip, apron: { face: skip }, rod: skip, cable: skip,
    frame: () => ({ local: V, box: skip }),
  })
  const pines = plants.trees.filter(([, , , kind]) => kind === -4)
  assert.equal(pines.length, 6)
  const cars = slopeCars.map(([x, z, a, , kind]) => {
    const { length, width } = carPlan(x, z, a, kind, H)
    return site(x, z, length, width, a)
  })
  for (const [line, width] of bankWalks) {
    for (const [x, z, h] of pines)
      assert.ok(distance(x, z, line) > width / 2 + trunkRadius(h), [x, z, width])
    for (const [x, z] of utilityPoles)
      assert.ok(distance(x, z, line) > width / 2 + .133 + .19, [x, z, width])
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [x, z] = line[i]
      const tread = site((a + x) / 2, (b + z) / 2, Math.hypot(x - a, z - b), width, Math.atan2(z - b, x - a))
      for (const car of cars) assert.ok(!tread.overlaps(car, .42), [x, z, car.x, car.z])
    }
  }
})

test('the worn path behind No. 4 keeps its mapped waypoints and clears the power pole', () => {
  const road = town.roads.find(([[[x, z]]]) => x === 1195.2 && z === 87.2)
  const strips = []
  mappedRoads([road], { strip: (_, line, width) => strips.push([line, width]) }, { data: town, H })
  assert.equal(strips.length, 1)
  const [[line, width]] = strips
  for (const [x, z] of road[0].slice(1)) assert.ok(distance(x, z, line) < .01, [x, z])
  const pole = town.lines.flatMap(([points, high]) => high ? [] : points).find(([x, z]) => x === 1203 && z === 107.5)
  for (const [x, z] of squareRing(...pole, .12))
    assert.ok(distance(x, z, line) > width / 2 + .19, [x, z])
})

test('the drawn line follows the mapped street', () => {
  assert.ok(total > 1500 && total < 1540, total)
  const pieces = town.roads.filter(([line, , , name]) => name === streetName && line.some(([x, z]) => street(x, z) < .5))
  assert.ok(pieces.length >= 3)
  for (const [line] of pieces) for (const [x, z] of line) if (x > 880 && road.along(x, z)[0] > 1 && road.along(x, z)[0] < total - 1) assert.ok(street(x, z) < .15, [x, z, street(x, z)])
  const piece = stretch(100, 400)
  assert.deepEqual([piece[0], piece.at(-1)].map((p) => Math.round(road.along(...p)[0])), [100, 400])
})

test('only the far side of the Rovnoye crossing has a pedestrian sign', () => {
  assert.equal(crossingSigns.length, 1)
  const [x, z, bearing] = road.spot(367, -6.6)
  assert.deepEqual(crossingSigns[0], { x, z, a: bearing + Math.PI / 2 })
})

test('lines, shoulders and signs lie where the road can carry them', () => {
  for (const [from, to, off, wide] of [...solidLines, ...brokenLines]) assert.ok(from < to && from >= 0 && to <= shoreStart && Math.abs(off) + wide / 2 < coatWidth / 2, [from, to, off])
  // Along each edge and the middle a solid and a broken line never run on top of each other.
  for (const off of [-3.42, 0, 3.42]) {
    const runs = [...solidLines, ...brokenLines].filter((l) => l[2] === off).sort((a, b) => a[0] - b[0])
    for (let i = 1; i < runs.length; i++) assert.ok(runs[i][0] >= runs[i - 1][1], [off, runs[i][0]])
  }
  for (const [from, to, near, far] of shoulders) assert.ok(from < to && Math.abs(near) < Math.abs(far) && Math.abs(far) < 9, [from, to])
  assert.ok(crossingSigns.every((p) => Math.abs(road.along(p.x, p.z)[0] - crossingAt) < 8))
  for (const p of [...crossingSigns, ...prioritySigns, stopSign]) assert.ok(street(p.x, p.z) > coatWidth / 2 + 1 && lane(p.x, p.z) > .2, [p.x, p.z])
  for (const [near, far] of mouths) assert.equal(near.length, far.length)
  for (const ring of sandLots) assert.ok(ring.length > 3 && ring.every(([x, z]) => street(x, z) < 45 && !walls.some((w) => inside(x, z, w))), ring[0])
})

test('the poles of 2019 stand clear of the lanes and there are no modern lamps between them', () => {
  for (const p of poles) {
    const [x, z] = poleSpot(p)
    assert.ok(street(x, z) > coatWidth / 2 + 1 && lane(x, z) > .5 && !walls.some((ring) => inside(x, z, ring)), p[0])
    for (const [a, b, h] of [...trees, ...bushes]) assert.ok(Math.hypot(a - x, b - z) > (h > 4 ? 2 : .5), [p[0], a, b])
    assert.ok(townOpening(x + .5, z + .5, 12), p[0])
  }
  for (const [x, z] of roadLampSites(town.roads)) assert.ok(x < 866 || street(x, z) > 9, [x, z])
})

test('trees, bushes and stones keep off the roads and out of the houses', () => {
  assert.ok(trees.length > 700 && trees.length < 900 && bushes.length < 1100 && blocks.length > 50 && blocks.length < 90, `${trees.length} ${bushes.length} ${blocks.length}`)
  for (const [x, z, h] of trees) assert.ok(street(x, z) > 6.4 && lane(x, z) > .5 && h > 3.5 && h < 20 && !walls.some((ring) => inside(x, z, ring)), [x, z, street(x, z), lane(x, z)])
  for (const [x, z, h] of bushes) assert.ok(street(x, z) > 5.2 && lane(x, z) > .2 && h < 3.6 && !walls.some((ring) => inside(x, z, ring)), [x, z, street(x, z), lane(x, z)])
  for (const { x, z, r } of blocks) assert.ok(street(x, z) - r > 6 && lane(x, z) > r * .5, [x, z])
  for (const ring of sandLots) for (const [x, z] of trees) assert.ok(!inside(x, z, ring), [x, z])
  assert.equal(townGrowth(town), townGrowth(town))
  // The shop stays in view from the road.
  assert.ok(!trees.some(([x, z]) => x > 1290 && x < 1350 && z > -40 && z < 50 && road.along(x, z)[1] > 0))
  assert.ok(!townOpening(1500, -60, 12) && !townOpening(...road.spot(980, -9).slice(0, 2), 2))
})

test('the road is laid once, in the coat of 2019', () => {
  const laid = [], batches = Object.fromEntries(['northRoad', 'roads'].map((name) => {
    const rows = []
    return [name, { rows, position: rows, positions: rows, vertex: (...a) => rows.push(a), tri: (...a) => rows.push(a), triangle: (...a) => rows.push(a), quad: (...a) => rows.push(a), push: (...a) => rows.push(a) }]
  }))
  const kit = { strip: (batch, line, width, dy, colour) => laid.push([batch, line, width, dy, colour]), ...batches, H }
  const other = town.roads.find(([, , , name]) => name === 'Центральная улица')
  assert.equal(novostroyekRoad(other[0], other[3], other[1], kit), false)
  assert.equal(laid.length, 0)
  // Near the edge of the map the highway takes the same coat.
  const highway = town.roads.find(([line, , , name]) => name === 'Приозерское шоссе' && line[0][0] === 2800)
  assert.equal(novostroyekRoad(highway[0], highway[3], highway[1], kit), true)
  const tar = laid.filter((l) => l[4] === freshTar)
  assert.ok(tar.length === 1 && tar[0][0] === batches.northRoad && tar[0][2] === coatWidth)
  assert.ok(laid.filter((l) => l[4] === linePaint).length === 2 && laid.some((l) => l[4] === shoulderTone))
})

test('without the town the verges stay empty', () => {
  const kit = new Proxy({}, { get: () => { throw new Error('nothing should be drawn') } })
  const { H: a, V: b, frame, rod, cable, solid, plants } = { H, V, frame: kit, rod: kit, cable: kit, solid: kit, plants: kit }
  novostroyekVerges({ data: { ...town, buildings: town.buildings.filter(([id]) => id !== roadsideShop) }, H: a, V: b, frame, rod, cable, solid, plants })
  assert.deepEqual(townBlocks({ buildings: [] }), [])
})
