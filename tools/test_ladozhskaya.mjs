import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  asphaltPads, balconies, benches, blueShopId, bushes, byFront, canopy, columnAt, columns, cracks, crumbled, dormitoryId, front, frontAt, gasPost, gravelPads, greenFence,
  gritHeap, holes, isLadozhskayaHouse, kiosk, ladozhskaya, ladozhskayaObstacles, laneLength, lampPole, levels, lobby, maple, onLadozhskaya, onLadozhskayaFloor,
  pole, porches, route, sheds, shop, shopPole, side, spot, stairs, stones, trees, wells, workshop, workshopId, yardCars,
} from '../src/ladozhskayaPlan.js'
import { ladozhskayaRoad, ladozhskayaStreet } from '../src/ladozhskaya.js'
import { parked } from '../src/eastLayout.js'
import { roadLampSites } from '../src/lampPosts.js'
import { places } from '../src/places.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const ringOf = (id) => town.buildings.find(([other]) => other === id)[1]
const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
const middle = (ring) => [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length)

test('the plan follows the lane and the three houses of the map', () => {
  const mapped = town.roads.filter(([, , , name]) => name === ladozhskaya)
  assert.ok(mapped.some(([line]) => [line, line.slice().reverse()].some((way) => JSON.stringify(way) === JSON.stringify(route))))
  assert.ok(laneLength > 130 && laneLength < 137)
  // The long walls lie within 40 cm of the mapped footprint.
  for (const [x, z] of ringOf(dormitoryId)) {
    const [u, w] = frontAt(x, z), off = Math.min(Math.abs(w), Math.abs(w + side), Math.abs(u), Math.abs(u - front))
    assert.ok(off < .4, [x, z, u, w])
  }
  const [x, z] = middle(ringOf(blueShopId))
  assert.ok(Math.hypot(x - shop.x, z - shop.z) < 1.6, [x, z])
  const [a, b] = middle(ringOf(workshopId))
  assert.ok(Object.values(workshop).some(({ west, east, south, north }) => a > west && a < east && b < south && b > north), [a, b])
  assert.ok(isLadozhskayaHouse(blueShopId) && isLadozhskayaHouse(workshopId) && !isLadozhskayaHouse(dormitoryId))
})

test('the dormitory has five storeys, twenty columns, two stacks of balconies and two stairs', () => {
  assert.ok(levels.sill + 4 * levels.storey + levels.window[1] < levels.eaves)
  assert.ok(Math.abs(columnAt(0) + columnAt(columns - 1) - front) < 1e-9)
  for (const [a, b] of balconies) assert.equal(b, a + 1)
  for (const { from, to } of [canopy, lobby, kiosk]) assert.ok(from < to && from > columnAt(5) + 2.5 && to < columnAt(14))
  assert.ok(lobby.from > canopy.from && lobby.to < canopy.to && lobby.deep < canopy.deep && lobby.high < canopy.low)
  assert.deepEqual(stairs.map((i) => i > 0 && i < columns - 1), [true, true])
  // The canopy is by the middle of the front, as on the views of 2019.
  assert.ok(Math.abs((canopy.from + canopy.to) / 2 / front - .52) < .02)
})

test('the paving is made of convex pieces that keep out of the houses', () => {
  // The gravel at No. 6 runs up to its garage doors, which stand a little inside the mapped outline.
  const houses = town.buildings.filter(([id, ring]) => id !== workshopId && ring.some(([x, z]) => x > 1140 && x < 1310 && z > -500 && z < -340)).map(([, ring]) => ring)
  for (const ring of [...asphaltPads, ...gravelPads]) {
    const turns = ring.map(([a, b], i) => {
      const [c, d] = ring[(i + 1) % ring.length], [e, f] = ring[(i + 2) % ring.length]
      return Math.sign((c - a) * (f - d) - (d - b) * (e - c))
    })
    assert.equal(new Set(turns).size, 1, JSON.stringify(ring))
    const [x, z] = middle(ring)
    assert.ok(onLadozhskayaFloor(x, z))
    for (const house of houses) for (let t = 0; t <= 1; t += .1) for (const p of ring) {
      const q = [x + (p[0] - x) * t * .95, z + (p[1] - z) * t * .95]
      assert.ok(!inside(...q, house), q)
    }
  }
  for (const [x, z, long, wide] of holes) assert.ok(onLadozhskayaFloor(x, z) && long < 2 && wide < 1, [x, z])
  for (const line of [...cracks, ...crumbled]) for (const [x, z] of line) assert.ok(onLadozhskayaFloor(x, z, .4), [x, z])
})

test('trees, bushes, poles and cars stand clear of the doors and of each other', () => {
  for (const [x, z] of trees) assert.ok(!onLadozhskayaFloor(x, z, .15) || frontAt(x, z)[1] > 0 && frontAt(x, z)[1] < 3.2, [x, z])
  for (const [x, z] of [...bushes, lampPole, pole, shopPole, gasPost, ...wells, ...sheds]) assert.ok(!onLadozhskayaFloor(x, z), [x, z])
  // The entrance and both stairs behind the house stay open.
  for (const [x, z] of [...trees, maple]) {
    const [u, w] = frontAt(x, z)
    assert.ok(!(u > lobby.from - .3 && u < lobby.to + .3 && w > 0 && w < 6), [u, w])
    for (const { from, to } of porches) assert.ok(!(u > from && u < to && w < -side && w > -side - 5), [u, w])
  }
  assert.ok(stones.every(([x, z]) => !(frontAt(x, z)[1] < 0 && frontAt(x, z)[1] > -side && frontAt(x, z)[0] > 0 && frontAt(x, z)[0] < front)))
  for (const car of yardCars) assert.ok(parked.some(([x, z]) => x === car[0] && z === car[1]))
  for (const [i, [x, z]] of yardCars.entries()) for (const [a, b] of [...yardCars.slice(i + 1), lampPole, maple]) assert.ok(Math.hypot(x - a, z - b) > 2.2, [x, z, a, b])
  // The street keeps one lamp on a timber pole and those on the house, no row of concrete ones.
  for (const [x, z] of roadLampSites(town.roads)) for (let s = 14; s < laneLength; s += 3) assert.ok(Math.hypot(x - spot(s)[0], z - spot(s)[1]) > 6, [x, z])
  assert.ok(onLadozhskaya(...lampPole) && !onLadozhskaya(1130, -390) && !onLadozhskaya(1225, -340))
})

test('a walker can go up the lane, round the yard, to the shop and to both doors behind the house', () => {
  const player = walker(town, {}, true)
  const free = (x, z, name) => assert.deepEqual(player.start(x, z, 0), { x, z }, `${name}: ${x.toFixed(1)}, ${z.toFixed(1)}`)
  for (let s = 14; s < laneLength - 2; s += 1.5) {
    // One car of 2019 stands half on the lane by the last flats. There is room to walk round it.
    const open = [-3, -2, -1, 0, 1, 2, 3].filter((off) => !player.start(...spot(s, off), 0).error)
    assert.ok(open.length > (Math.hypot(spot(s)[0] - 1229.4, spot(s)[1] + 446.6) < 5 ? 2 : 5), `lane ${s}: ${open}`)
  }
  // From the yard under the canopy to the open door.
  for (let w = lobby.deep + .5; w < 12; w += .5) free(...byFront((lobby.from + lobby.to) / 2, w), 'entrance')
  for (const { from, to, deep } of porches) for (let w = deep + .5; w < 7; w += .5) free(...byFront((from + to) / 2, -side - w), 'stairs')
  const c = Math.cos(shop.angle), s = Math.sin(shop.angle)
  for (let u = 1.4; u < 4; u += .4) free(shop.x + (-shop.wide / 2 - u) * c - .55 * s, shop.z + (-shop.wide / 2 - u) * s + .55 * c, 'shop door')
  for (const { west, east, south, north } of Object.values(workshop).slice(0, 3)) assert.ok(player.start((west + east) / 2, (south + north) / 2, 0).error)
  assert.ok(player.start(...byFront(front / 2, -side / 2), 0).error)
  assert.ok(player.start(gritHeap.x, gritHeap.z, 0).error || gritHeap.h < 2)
  for (const { ring } of ladozhskayaObstacles()) assert.ok(ring.length === 4 && ring.flat().every(Number.isFinite))
  for (const [x, z] of greenFence) assert.ok(player.start(x, z, 0).error)
  const place = places.find((p) => p.id === 'ladozhskaya')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) free(x, z, 'place')
})

test('the street is laid once, keeps its size and draws only finite points', () => {
  const strips = [], kit = { gravel: 'gravel', asphalt: 'asphalt', strip: (...a) => strips.push(a) }
  assert.equal(ladozhskayaRoad(route, 'Другая улица', 5.8, kit), false)
  const laid = town.roads.filter(([line, w, , name]) => ladozhskayaRoad(line, name, w, kit))
  assert.equal(laid.length, 4)
  assert.equal(strips.filter(([kind]) => kind === 'asphalt').length, 1)

  const seen = [], quads = new Map(), put = (...points) => { for (const p of points.flat()) if (p?.isVector3) seen.push(p) }
  const lamps = [], names = []
  class Batch {
    count = 0
    face(points) { put(points); this.count++ }
    finish() {
      const mesh = { material: { userData: {} }, geometry: { setAttribute: (name, a) => { mesh[name] = a } } }
      Object.defineProperty(mesh, 'name', { set: (name) => { quads.set(name, this.count); names.push(mesh) } })
      return mesh
    }
  }
  const batch = () => ({ face: (points) => put(points), roof: { awning() {} }, vertices: [], uv: [], colours: [], index: [] })
  const ground = [batch(), batch(), batch(), batch()], [apron, asphalt, gravel, roads] = ground
  const frame = (x, y, z, a) => {
    const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z), local = (...p) => V(...p).applyMatrix4(m)
    return { local, box: (u, h, v, w, t, d) => { assert.ok([w, t, d].every((n) => n > 0)); put(local(u, h, v)) }, lamp: (a, b) => { lamps.push(local(...b)); put(local(...a), local(...b)) } }
  }
  const plants = { trees: [], shrubs: [], meadow: [], grass: [], flowers: [] }, scene = new T.Scene()
  const run = () => ladozhskayaStreet({
    data: town, H, V, frame, rod: put, cable: put, solid: batch(), tops: batch(), apron, asphalt, gravel, roads, plants, scene, Batch,
    strip: (...a) => strips.push(a), boulder: () => {}, petals: { face: (points) => put(points.map((p) => V(...p))) }, surface: () => null,
    garageBatches: { boards: batch(), cover: (...points) => put(points.slice(0, 3)) }, roadLookup: { blocked: () => false }, season: { value: V(0, 0, 0) }, overcast: { value: 0 },
  })
  run()
  assert.ok(seen.length > 20000 && seen.every((p) => [p.x, p.y, p.z].every(Number.isFinite)), seen.length)
  assert.ok(strips.every(([, points]) => points.flat().every(Number.isFinite)))
  assert.ok(Object.values(plants).flat(4).every(Number.isFinite))
  assert.ok(ground.every(({ vertices, uv }) => vertices.length > 30 && [...vertices, ...uv].every(Number.isFinite)))
  // Every window has its own room behind it, so that it can be lit at night.
  const { room, roomAspect } = names.find(m => m.room)
  assert.equal(room.count, quads.get('dormitory windows') * 4)
  assert.equal(roomAspect.count, room.count)
  let homes = 0, boarded = 0
  for (let i = 0; i < room.count; i += 4) {
    const aspect = roomAspect.getX(i)
    for (let j = 1; j < 4; j++) assert.equal(roomAspect.getX(i + j), aspect)
    if (aspect) {
      assert.ok(Math.abs(aspect - 1.6 / 1.5) < 1e-6 || Math.abs(aspect - 1.6 / 1.45) < 1e-6)
      homes++
    }
    if (room.getZ(i) === 0) { assert.equal(aspect, 0); boarded++ }
  }
  assert.ok(homes > 120 && homes < room.count / 4 - 10)
  assert.ok(boarded > 0)
  assert.ok(quads.get('dormitory windows') > 190 && quads.get('dormitory windows') < 260, quads.get('dormitory windows'))
  assert.ok(quads.get('dormitory brick') < 2600, quads.get('dormitory brick'))
  assert.equal(lamps.length, 4)
  assert.ok(plants.trees.length < 230 && plants.shrubs.length / 8 < 1200 && plants.meadow.length / 4 < 26000, [plants.trees.length, plants.shrubs.length / 8, plants.meadow.length / 4])
  // The heap of grit goes with the roofs that carry snow, and nothing grows on the paving but low tufts.
  for (let i = 0; i < plants.meadow.length; i += 4) {
    const [x, y, z, h] = plants.meadow.slice(i, i + 4)
    if (y < H(x, z) + .3 && onLadozhskayaFloor(x, z, -.3)) assert.ok(h < .21, [x, z, h])
  }
  // The same street every time.
  const before = JSON.stringify(plants.trees)
  plants.trees = []
  run()
  assert.equal(JSON.stringify(plants.trees), before)
})
