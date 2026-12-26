import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { standingPools } from '../src/standingPools.js'
import { genericBuildings } from '../src/genericBuildings.js'
import { roadLampSites } from '../src/lampPosts.js'
import { containers } from '../src/litterPlan.js'
import { sampler } from '../src/paving.js'
import { stationRoads, stationRoadsides, yardWood } from '../src/stationRoads.js'
import { streetLine } from '../src/streetLine.js'
import {
  cornerBlocks, cornerPole, diggers, garage, garageId, haulGrade, haulRoute, laneMeadow, lanePoles, lorries, pavedTo, puddles, roadPoles, roundWillows, sandLots, shelterWalls, station, stationGrowth,
  stationRoadsObstacles, stationRoadsOpening, stationRoute, stationShoulders, stationStreet, stationWidth, stretch, within, works, worksRoute, worksShoulders, worksStreet, worksWidth, yardWall, yieldSign,
} from '../src/stationRoadsPlan.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const distance = (x, z, line) => Math.min(...line.slice(1).map((b, i) => {
  const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}))
const point = ([u, w]) => [777.1 + .57647 * u - .81711 * w, 1066.1 + .81711 * u + .57647 * w]
const paved = stretch(station, 0, pavedTo), wholeWorks = [...worksRoute, ...haulRoute.slice(6)]
const walls = town.buildings.map(([, ring]) => ring).filter((ring) => ring.some(([x, z]) => distance(x, z, stationRoute) < 60 || distance(x, z, worksRoute) < 60))
const { trees, bushes } = stationGrowth(town), obstacles = stationRoadsObstacles(town)

test('both routes follow the map to the station, the yards and the quarry', () => {
  const pieces = town.roads.filter(([line, , , name]) => name === stationStreet && line.some(([x, z]) => distance(x, z, stationRoute) < .1))
  assert.equal(pieces.length, 2)
  for (const [line] of pieces) for (const [x, z] of line) assert.ok(distance(x, z, stationRoute) < .1, [x, z])
  const wide = town.roads.filter(([, width]) => width === worksWidth)
  assert.equal(wide.length, 4)
  for (const [line, , dirt] of wide) {
    assert.equal(dirt, false)
    for (const [x, z] of line) assert.ok(distance(x, z, wholeWorks) < .1, [x, z])
  }
  assert.ok(pavedTo > 370 && pavedTo < 380 && works.along(1140.6, 1251)[0] > 630, pavedTo)
  for (const line of [station, works]) assert.deepEqual([0, 1].map((i) => Math.round(line.along(...stretch(line, 120, 330).at(-i))[0])), [120, 330])
})

test('the road past the yards lies level from edge to edge', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), before = grid.slice()
  haulGrade(grid)
  const ground = sampler(grid), whole = streetLine(wholeWorks), end = whole.along(...wholeWorks.at(-1))[0]
  for (let s = 526; s < end - 16; s += 2) {
    const [x, z] = whole.spot(s)
    for (const off of [-3.8, 3.8]) assert.ok(Math.abs(ground(...whole.spot(s, off).slice(0, 2)) - ground(x, z)) < .2, [s, off])
    assert.ok(Math.abs(ground(...whole.spot(s + 2).slice(0, 2)) - ground(x, z)) < .36, s)
  }
  const n = Math.sqrt(grid.length)
  for (let i = 0; i < grid.length; i++) if (grid[i] !== before[i]) {
    const x = (i % n) * 5600 / (n - 1) - 2800, z = Math.floor(i / n) * 5600 / (n - 1) - 2800
    assert.ok(distance(x, z, wholeWorks) < 13.1 && z > 1120, [x, z])
  }
})

test('each piece of road is drawn once and the coat has no lines', () => {
  const laid = [], lay = (batch) => (...rest) => laid.push([batch, ...rest])
  const batch = () => ({ vertices: [], uv: [], colours: [], index: [], face() {} })
  const roads = batch(), kit = { strip: (target, line, width, dy, ...rest) => lay(target)(line, width, dy, ...rest), northRoad: 'coat', roads, gravel: 'grit', H }
  const handled = town.roads.filter(([line, , , name]) => stationRoads(line, name, kit))
  assert.equal(handled.length, 9)
  assert.deepEqual(laid.filter(([b]) => b === 'coat').map(([, , width]) => width).sort(), [stationWidth, worksWidth])
  assert.equal(laid.filter(([b]) => b === 'grit').length, 4)
  assert.equal(stationRoads([[0, 0], [10, 0]], 'Садовая улица', kit), false)
})

test('sand, bins and yards keep clear of the walls', () => {
  for (const [line, shoulders] of [[station, stationShoulders], [works, worksShoulders]])
    for (const [from, to, near, far] of shoulders) assert.ok(from < to && Math.sign(near) === Math.sign(far) && Math.abs(near) < Math.abs(far) && Math.abs(far) < 7 && line, [from, to])
  for (const ring of sandLots) assert.ok(ring.length > 5 && ring.every(([x, z]) => Math.min(distance(x, z, stationRoute), distance(x, z, worksRoute)) < 46), ring[0])
  const byRoad = containers.filter(({ x, z }) => distance(x, z, stationRoute) < 14)
  assert.equal(byRoad.length, 4)
  for (const { x, z } of byRoad) {
    assert.ok(within(x, z, sandLots[1]) && distance(x, z, paved) > 6, [x, z])
    assert.ok(shelterWalls.every(([a, b]) => distance(x, z, [a, b]) > .5), [x, z])
  }
  for (const { ring } of [...lorries, ...diggers]) for (const [x, z] of ring) {
    assert.ok(sandLots.slice(5).some((lot) => within(x, z, lot)), [x, z])
    assert.ok(distance(x, z, worksRoute) > worksWidth / 2 + .5 && walls.every((w) => !within(x, z, w)), [x, z])
  }
  for (const [s, off, long, wide] of puddles) assert.ok(off - wide > stationWidth / 2 - .3 && long < 5, [s, off])
  for (const [x, z] of yardWall) assert.ok(walls.every((w) => !within(x, z, w)), [x, z])
})

test('the garage stands on its mapped outline and leaves the generic list', () => {
  const [, ring] = town.buildings.find(([id]) => id === garageId)
  for (const [x, z] of ring.slice(0, 4)) assert.ok(Math.min(...garage.ring.map(([a, b]) => Math.hypot(a - x, b - z))) < .8, [x, z])
  assert.ok(garage.north > garage.south && garage.south > 3.6)
  // A second, generic roof would overlap the one drawn by the station.
  // A matching outline elsewhere still gets a roof and uses the same seed.
  function build(id) {
    let roofs = 0, draws = 0
    const face = () => {}
    genericBuildings({ buildings: [[id, ring, 'yes', 0]], architecture: {} }, {
      H, solid: { face }, walls: { face }, tops: { face() { roofs++ } },
      rand() { draws++; return .4 },
    })
    return { roofs, draws }
  }
  assert.deepEqual(build(garageId), { roofs: 0, draws: 2 })
  assert.deepEqual(build(-9999), { roofs: 3, draws: 2 })
})

test('the poles of 2019 stand off the road, and no striped lamp posts stand between them', () => {
  const spots = roadPoles.map(point)
  for (const [x, z] of [...spots, [cornerPole.x, cornerPole.z], ...lanePoles.map((p) => [p.x, p.z]), [yieldSign.x, yieldSign.z]]) {
    assert.ok(distance(x, z, stationRoute) > 2.75, [x, z])
    assert.ok(walls.every((w) => !within(x, z, w)), [x, z])
  }
  assert.ok(roadPoles.some(([, , lit]) => lit) && roadPoles.some(([, , lit]) => !lit))
  const lamps = [...roadLampSites(town.roads)]
  assert.equal(lamps.filter(([x, z]) => distance(x, z, paved) < 6 && station.along(x, z)[0] > 8).length, 0)
  const old = lamps.filter(([x, z]) => distance(x, z, worksRoute) < 6 && z > 710)
  assert.ok(old.length > 8 && old.every(([, , , timber]) => timber), old.length)
})

test('the growth leaves the roads, houses, poles and open places free', () => {
  assert.ok(trees.length > 500 && trees.length < 900, trees.length)
  assert.ok(bushes.length > 700 && bushes.length < 1300, bushes.length)
  for (const [x, z, h] of trees) {
    assert.ok(Number.isFinite(h) && h > 2.5 && h < 19 && distance(x, z, paved) > 4.4 && distance(x, z, worksRoute) > 5, [x, z, h])
    assert.ok(walls.every((w) => !within(x, z, w)) && !stationRoadsOpening(x, z), [x, z])
  }
  for (const [x, z, h, kind] of bushes) assert.ok(h > .6 && h < 4 && kind >= 4 && kind <= 7 && distance(x, z, paved) > 3.9 && distance(x, z, worksRoute) > 5, [x, z])
  assert.equal(stationGrowth(town), stationGrowth(town))
  for (const [s, off] of roundWillows) assert.ok(off > stationWidth / 2 + 3 && s > 176)
})

test('the bare yard, the bins and the grass by the lane stay open', () => {
  assert.ok(stationRoadsOpening(671, 822, 3) && stationRoadsOpening(...station.spot(170, 8).slice(0, 2)) && stationRoadsOpening(...station.spot(235, 8).slice(0, 2)))
  assert.ok(stationRoadsOpening(880, 1072, 5) && !stationRoadsOpening(880, 1072, 1) && within(880, 1072, laneMeadow))
  assert.ok(!stationRoadsOpening(671, 780) && !stationRoadsOpening(0, 0) && !stationRoadsOpening(1000, 1000))
})

test('walkers can pass along both roads and not through the things beside them', () => {
  for (const [line, end] of [[station, 505], [works, 930]]) for (let s = 2; s < end; s += 1.5) {
    const [x, z] = line.spot(s)
    assert.ok(obstacles.every(({ ring }) => !within(x, z, ring)), [s, x, z])
  }
  for (const { x, z } of [...diggers, ...lorries.map(({ xz: [x, z] }) => ({ x, z }))]) assert.ok(obstacles.some(({ ring }) => within(x, z, ring)), [x, z])
  assert.equal(stationRoadsObstacles({ ...town, buildings: [] }).length, 0)
  assert.equal(cornerBlocks({ ...town, buildings: [] }).length, 0)
  for (const { x, z, r } of cornerBlocks(town)) assert.ok(distance(x, z, stationRoute) - r > 3 && r < 1, [x, z])
})

test('the verges draw finite shapes and clear old plants from the open places only', () => {
  const faces = [], bars = [], boxes = []
  const batch = () => ({ vertices: [], uv: [], colours: [], index: [], face: (corners) => faces.push(...corners) })
  const frame = (x, y, z, a = 0) => {
    const c = Math.cos(a), s = Math.sin(a), local = (u, h, w) => V(x + c * u - s * w, y + h, z + s * u + c * w)
    return { local, box: (u, h, w, ...size) => boxes.push([local(u, h, w), ...size.slice(0, 3)]) }
  }
  const [yardX, yardZ] = [671, 822], far = [900, 900]
  const plants = { trees: [[yardX, yardZ, 3, -4], [...far, 6, 0]], shrubs: [yardX, 0, yardZ, 2, 5, 0, 0, 0, far[0], 0, far[1], 2, 5, 0, 0, 0], grass: [yardX, 0, yardZ, .4], meadow: [far[0], 0, far[1], .4], flowers: [yardX, 0, yardZ, .4] }
  const { trees: list } = plants
  const season = { value: V(0, 0, 0) }
  stationRoadsides({
    data: town, H, V, frame, rod: (...r) => bars.push(r), cable: (...r) => bars.push(r),
    solid: batch(), tops: batch(), plants, garageBatches: { stone: batch() },
    scene: new T.Group(), season, overcast: { value: 0 },
  })
  assert.equal(standingPools(season).sites.length, puddles.length)
  assert.equal(plants.trees, list)
  assert.deepEqual(plants.trees[0].slice(0, 2), far)
  assert.deepEqual(plants.shrubs.slice(0, 3), [far[0], 0, far[1]])
  assert.ok(!plants.grass.some((v, i) => i % 4 === 0 && Math.abs(v - yardX) < .01) && !plants.flowers.length && plants.meadow[0] === far[0])
  for (const rows of [plants.shrubs, plants.grass, plants.meadow]) assert.ok(rows.every(Number.isFinite) && rows.length % 4 === 0)
  for (const p of [...faces, ...bars.flatMap(([a, b]) => [a, b]), ...boxes.map(([p]) => p)]) assert.ok([p.x, p.y, p.z].every(Number.isFinite))
  assert.ok(boxes.every(([, ...size]) => size.every((v) => v > 0)))
  assert.ok(plants.grass.length / 4 + plants.meadow.length / 4 < 12000, plants.grass.length / 4 + plants.meadow.length / 4)
})

test('the ground patch is limited to the wood by the yards', () => {
  assert.match(yardWood, /if \(rockP\.x > 1060\. && rockP\.x < 1440\. && rockP\.z > 1120\. && rockP\.z < 1500\.\)/)
})
