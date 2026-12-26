import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  beds, boat, bushes, endTrees, fences, footpaths, gardenLake, gardenStreetObstacles, gradeGardens, greenhouses, houses, isGardenStreetHouse, lakeLevel, lampPoles, lines, onGardenFloor, onGardenStreets, onHouse,
  piers, plots, poleRuns, shorePath, streets, tanks, trees, woodPath, woodpiles,
} from '../src/gardenStreetsPlan.js'
import { gardenRoad, gardenStreets } from '../src/gardenStreets.js'
import { outskirtWoods } from '../src/outskirtWoods.js'
import { bounds, oldEast, oldSouth, openGround, openOutlines, ways as openWays } from '../src/outskirts.js'
import { parked } from '../src/eastLayout.js'
import { covers, patch } from '../src/patches.js'
import { dist } from '../src/lineGeometry.js'
import { sampler } from '../src/paving.js'
import { places } from '../src/places.js'
import { fitPonds, pondGreens } from '../src/pondPlan.js'
import { roadIndex } from '../src/roads.js'
import { streetLine } from '../src/streetLine.js'
import { walker } from '../src/walk.js'

const { abs, atan2, ceil, cos, hypot, max, min, sin } = Math
const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), file = read('height.bin')
const survey = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), raw = survey.slice()
gradeGardens(raw, town.lakes)
const H = sampler(raw), S = sampler(survey), water = patch([0, gardenLake(town.lakes)[1]])
const V = (x, y, z) => new T.Vector3(x, y, z)
const all = [...houses, ...greenhouses]
const spread = (line, step) => {
  const points = []
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [c, d] = line[i], n = max(1, ceil(hypot(c - a, d - b) / step))
    for (let j = 0; j < n; j++) points.push([a + (c - a) * j / n, b + (d - b) * j / n])
  }
  return points
}
// Metres to the middle of the nearest street.
const away = (x, z) => min(...Object.values(lines).map((l) => { const [s, off] = l.along(x, z); return hypot(off, max(0, -s, s - l.length)) }))

test('the plan uses the streets and every mapped house', () => {
  const names = { central: 'Центральная улица', centralEast: 'Центральная улица', beryozovaya: 'Берёзовая улица', klenovaya: 'Клёновая улица', kalinovaya: 'Калиновая улица', lesnaya: 'Лесная улица', spur: '' }
  const plain = (s) => (s ?? '').replaceAll('ё', 'е')
  for (const [key, line] of Object.entries(streets)) assert.ok(town.roads.some(([points, , , name]) => JSON.stringify(points) === JSON.stringify(line) && plain(name) === plain(names[key])), key)
  const mapped = town.buildings.filter(([, ring]) => ring[0][1] > 2600 && ring[0][0] > 1900)
  assert.equal(mapped.length, 11)
  for (const [id, ring] of mapped) {
    const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length, h = houses.find((k) => k.id === id)
    assert.ok(isGardenStreetHouse(id) && h && hypot(h.x - x, h.z - z) < 4, `${id} ${x} ${z}`)
  }
  assert.ok(!isGardenStreetHouse(1) && !isGardenStreetHouse(528474022) && houses.length > 120 && greenhouses.length === 14)
  assert.equal(new Set(houses.map((h) => h.id)).size, houses.length)
})

test('houses, trees and fences leave the streets and each other free', () => {
  for (const [i, a] of all.entries()) {
    for (const [x, z] of spread([...a.ring, a.ring[0]], .5)) assert.ok(away(x, z) > 2.9, `house ${a.x}, ${a.z}: ${away(x, z).toFixed(1)}`)
    for (const b of all.slice(i + 1)) assert.ok(![...spread([...a.ring, a.ring[0]], .5), [a.x, a.z]].some(([x, z]) => b.contains(x, z)), `${a.x}, ${a.z} and ${b.x}, ${b.z}`)
    for (const [x, z] of [...trees, ...poleRuns.flat(), ...tanks]) assert.ok(!a.contains(x, z, .3), `${a.x}, ${a.z}: ${x}, ${z}`)
  }
  for (const [x, z, h, k] of trees) assert.ok(z < 2800 && h > 2.5 && h < 19 && k >= -4 && k <= 3 && away(x, z) > 3.2 && !onGardenFloor(x, z, .1), `tree ${x}, ${z}: ${away(x, z)}`)
  for (const [x, z] of [...poleRuns.flat(), ...plots.map((p) => [p.x, p.z]), ...beds, ...woodpiles, ...tanks]) assert.ok(away(x, z) > 2.9, `thing ${x}, ${z}`)
  for (const { points } of fences) for (const [x, z] of spread(points, .5)) assert.ok(away(x, z) > 3 && z < 2800 && !onHouse(x, z, .05), `fence ${x}, ${z}`)
  for (const [x, z, h] of bushes) assert.ok(h > .5 && h < 2.5 && z < 2800 && away(x, z) > 4 && !onGardenFloor(x, z, .2), `bush ${x}, ${z}`)
  assert.ok(endTrees.every(([x, z]) => z > 2800 && z < 2850 && Number.isFinite(x)))
  assert.ok(lampPoles.every((p) => { const [run, i] = p.split(':'); return poleRuns[run]?.[i] }))
  assert.ok(new Set(fences.map((f) => f.kind)).size >= 3)
  assert.ok(parked.some(([x, z]) => onGardenStreets(x, z)))
})

test('the gardens lie above the lake, crowns are no hills, and the streets are even', () => {
  for (const h of all) assert.ok(min(...h.ring.map((p) => H(...p))) > lakeLevel + .2, `${h.x}, ${h.z}`)
  // Nothing changes away from the gardens, nor under the lake.
  for (let i = 0; i < raw.length; i++) if (raw[i] !== survey[i]) { const x = i % 1401 * 4 - 2800, z = Math.floor(i / 1401) * 4 - 2800; assert.ok(x > 1930 && z > 2545, `${x}, ${z}`) }
  for (const [x, z] of [[1980, 2780], [1900, 2660], [2010, 2790]]) assert.equal(H(x, z), S(x, z))
  // Open ground carries the houses in the clearing, where the survey reads the crowns beside it.
  assert.ok(S(2320, 2772) > 18 && H(2320, 2772) < 14 && S(2580, 2720) > 27 && H(2580, 2720) < 20)
  for (const [name, { length, spot }] of Object.entries(lines)) for (let s = 4; s < length - 4; s += 2) {
    const [x, z] = spot(s), [a, b] = spot(s + 2), [u, v] = spot(s, 2), [p, q] = spot(s, -2)
    if (z > 2794 || b > 2794) continue
    assert.ok(abs(H(a, b) - H(x, z)) < .42, `${name} at ${s}: ${H(x, z).toFixed(2)} to ${H(a, b).toFixed(2)}`)
    assert.ok(abs(H(u, v) - H(p, q)) < .75, `${name} at ${s} leans ${(H(u, v) - H(p, q)).toFixed(2)}`)
  }
  const again = survey.slice()
  gradeGardens(again, [])
  assert.deepEqual(again, survey)
})

test('the ground in the south-east opens along the streets and the two paths, and nowhere else', () => {
  assert.ok(bounds.east > oldEast + 500 && bounds.east < 2800)
  for (const line of [...Object.values(streets), shorePath, woodPath, ...footpaths.map((p) => p.points)]) for (const [x, z] of spread(line, 4)) if (z < bounds.south && x < 2786) assert.ok(openGround(x, z), [x, z])
  for (const [x, z] of [[2200, 400], [2300, 1500], [2200, 2300], [2500, 2600], [1700, 2300], [2400, 2700]]) assert.ok(!openGround(x, z), [x, z])
  assert.ok(openWays.east.length >= 10 && openOutlines().flat().every(([x, z]) => Number.isFinite(x) && z <= bounds.south))
  // The path starts inside the old rectangle.
  assert.ok(shorePath[0][1] < oldSouth && openGround(...shorePath[0]))
})

test('a walker comes along the lake, follows every street and reaches the doors', () => {
  const player = walker(town, {}, true)
  const free = (x, z, name) => assert.deepEqual(player.start(x, z, 0), { x, z }, `${name}: ${x.toFixed(1)}, ${z.toFixed(1)}`)
  for (const [name, line] of [['shore', [...shorePath, streets.central[0]]], ['wood', woodPath], ...Object.entries(streets)]) for (const [x, z] of spread(line, 1.5)) if (z < bounds.south - 1.5) free(x, z, name)
  let doors = 0
  for (const h of houses) for (const [turn, side, reach] of [[0, h.front, h.d / 2], [Math.PI, h.back, h.d / 2], [Math.PI / 2, h.left, h.w / 2], [-Math.PI / 2, h.right, h.w / 2]]) for (const [u, , sill, , kind] of side) {
    if (kind !== 'door' || sill > .1 || h.z > 2776) continue
    // In front of the door, as far as the steps go.
    const c = cos(h.a + turn), s = sin(h.a + turn), w = reach + 1.3, x = h.x + u * c - w * s, z = h.z + u * s + w * c
    if (openGround(x, z)) { doors++; assert.ok(!player.start(x, z, 1.6).error, `door of ${h.x}, ${h.z}`) }
  }
  assert.ok(doors > 40, doors)
  const place = places.find((p) => p.id === 'garden-streets')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) free(x, z, 'place')
  for (const h of all) if (h.z < bounds.south && openGround(h.x, h.z)) assert.notDeepEqual(player.start(h.x, h.z, 0), { x: h.x, z: h.z }, `${h.x}, ${h.z}`)
  for (const o of gardenStreetObstacles()) { const ring = o.ring ?? o; assert.ok(ring.length >= 4 && ring.flat().every(Number.isFinite)) }
})

const pathEndingAt = point => footpaths.find(p => dist(p.points.at(-1), point) < .01).points
const pierApron = pathEndingAt(piers[1].from), bank = pathEndingAt(pierApron[0])
const approach = footpaths.find(p => dist(p.points[0], streets.klenovaya.at(-1)) < .01).points

test('the narrow garden paths leave room at the shed doors, cottage corner and forest edge', () => {
  const player = walker(town, {}, true, H)
  const shed = houses.find(h => h.x === 2223 && h.z === 2633.5)
  const sill = max(...shed.ring.map(p => H(...p))) + shed.foot + .05
  for (const [u] of shed.front) {
    const [x, z] = shed.point(u, shed.d / 2 + 1.05)
    assert.ok(approach.some(([a, b]) => hypot(x - a, z - b) < .05))
    assert.ok(abs(H(x, z) - sill) < .24)
  }
  for (const { points, width } of footpaths) {
    const path = streetLine(points)
    for (let s = 0; s < path.length + .2; s += .2) for (const side of [-1, 0, 1]) {
      const [x, z] = path.spot(min(s, path.length), side * width / 2)
      if (z > bounds.south && (points === bank || points === pierApron)) continue // The second pier itself is beyond the map.
      assert.deepEqual(player.start(x, z, 0), { x, z })
      if (points === approach && side === 0) assert.ok(abs(H(x, z) - H(...path.spot(min(s + .5, path.length)))) < .12)
    }
  }
})

test('walk up to the shed, through the woods both ways and down towards the far pier', () => {
  const link = pathEndingAt(woodPath[0]), crossing = [...link, ...woodPath.slice(1)]
  assert.ok(abs(lines.lesnaya.along(...link[0])[1]) < .1)
  assert.ok(abs(lines.central.along(...bank[0])[1]) < .1)
  assert.deepEqual(crossing.at(-1), streets.centralEast[1])
  for (const [x, z] of spread(bank, .25)) assert.ok(trees.every(([a, b]) => hypot(x - a, z - b) > 1), [x, z])
  for (const way of [approach, crossing, crossing.toReversed(), bank.filter(([, z]) => z <= bounds.south)]) {
    const [x, z] = way[0], state = { mode: 'walk', season: 0, x, z, yaw: 0, pitch: 0 }, player = walker(town, state, true, H)
    player.reset()
    for (const [a, b] of way.slice(1)) {
      for (let i = 0; i < 400 && hypot(state.x - a, state.z - b) > .35; i++) {
        state.yaw = atan2(state.x - a, state.z - b)
        player.step(.05, 0, -1, true)
      }
      assert.ok(hypot(state.x - a, state.z - b) <= .35, [state.x, state.z, a, b])
    }
  }
})

// The lake shore as the game shapes it.
const roads = roadIndex(town.roads), ground = raw.slice()
fitPonds(ground, town.lakes, roads)
const G = sampler(ground)

test('the woods by the paths are mostly of leaf, stand on land and keep off streets and gardens', () => {
  const run = () => {
    const plants = { trees: [], shrubs: [], meadow: [], grass: [], flowers: [] }
    outskirtWoods({ H, plants, clear: (x, z, room = 0) => !roads.blocked(x, z, null, room) && !onGardenStreets(x, z) && !onGardenFloor(x, z, room) && G(x, z) > lakeLevel + .14 })
    return plants.trees.filter(([x, z]) => x > 1500 && z > 1000)
  }
  const found = run()
  assert.ok(found.length > 1500 && found.length < 9000, found.length)
  assert.deepEqual(run(), found)
  for (const [x, z, h] of found) assert.ok(z > 1800 && z <= 2800 && h > 1.5 && h < 24 && !onGardenStreets(x, z) && !roads.blocked(x, z, null, 1) && (!covers(water, x, z) || G(x, z) > lakeLevel), [x, z, h])
  assert.ok(found.filter(([, , , k]) => k >= 0).length > found.length * .55 && !found.some(([, , , k]) => k === -4))
})

test('reeds line the lake by the gardens and leave the landing open', () => {
  const blocked = (x, z, gap) => roads.blocked(x, z, null, gap), { tufts, shrubs, trees: alders, grass } = pondGreens(town.lakes, G, blocked)
  let belt = 0, flat = 0
  for (let i = 0; i < tufts.length; i += 6) {
    const x = tufts[i], z = tufts[i + 2]
    if (z < 1960 || x < 1740) continue
    if (x < 2010) belt++; else if (x > 2030) flat++
    assert.ok(hypot(x - 2019, z - 2752) > 5, `reed ${x}, ${z}`)
  }
  assert.ok(belt > 2500 && flat > 800, `${belt} ${flat}`)
  assert.ok([...tufts, ...shrubs, ...grass, ...alders.flat()].every(Number.isFinite))
  assert.ok(alders.filter(([x, z]) => x > 1740 && z > 1960).length > 30)
})

test('the streets are laid once and draw only finite points', () => {
  const strips = [], kit = { gravel: 'gravel', strip: (...a) => strips.push(a) }
  assert.ok(!gardenRoad([[0, 0], [10, 0]], kit))
  assert.equal(town.roads.filter(([line]) => gardenRoad(line, kit)).length, 7)
  assert.ok(strips.length >= 10 && strips.every(([, points]) => points.length > 1 && points.flat().every(Number.isFinite)))

  const seen = [], names = [], put = (...points) => { for (const p of points.flat()) if (p?.isVector3) seen.push(p) }
  class Batch {
    face(points) { put(points) }
    finish() { const mesh = { material: { userData: {} }, geometry: { setAttribute() {} } }; names.push(mesh); return mesh }
  }
  const batch = () => ({ face: (points) => put(points), vertices: [], uv: [], colours: [], index: [] })
  const frame = (x, y, z, a) => {
    const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z), local = (...p) => V(...p).applyMatrix4(m)
    const on = (u, h, v) => { const p = local(u, 0, v); return p.setY(H(p.x, p.z) + h) }
    const box = (u, h, v, w, t, d) => { assert.ok([w, t, d].every((n) => n > 0), [w, t, d]); put(local(u, h, v)) }
    return { local, on, flood: { value: 0 }, box, laid: box, lamp: (a, b) => put(local(...a), local(...b)) }
  }
  const run = () => {
    const plants = { trees: [], shrubs: [], meadow: [], grass: [], flowers: [] }
    gardenStreets({
      H, V, frame, rod: put, cable: put, solid: batch(), tops: batch(), strip: (...a) => strips.push(a), gravel: batch(), plants, scene: new T.Scene(), Batch, surface: () => null,
      petals: { face: (points) => put(points.map((p) => V(...(p.isVector3 ? [p.x, p.y, p.z] : p)))) },
      garageBatches: { boards: batch(), metal: batch(), stone: batch(), cover: (...points) => put(points.slice(0, 3)) }, roadLookup: { blocked: () => false },
    })
    return plants
  }
  const plants = run()
  assert.ok(seen.length > 40000 && seen.every((p) => [p.x, p.y, p.z].every(Number.isFinite)), seen.length)
  assert.deepEqual(names.map((m) => m.name), ['garden streets masonry', 'garden streets windows'])
  assert.ok(Object.values(plants).flat(4).every(Number.isFinite))
  for (let i = 0; i < plants.meadow.length; i += 4) assert.ok(!houses.some((k) => abs(k.x - plants.meadow[i]) < 9 && k.contains(plants.meadow[i], plants.meadow[i + 2])), [plants.meadow[i], plants.meadow[i + 2]])
  assert.equal(JSON.stringify(run()), JSON.stringify(plants))
  // The first pier reaches the water, and the boat lies at its bank.
  assert.ok(piers.length === 2 && atan2(piers[0].to[1] - piers[0].from[1], 1) > 0 && hypot(boat[0] - 2045, boat[1] - 2761) < 8)
})
