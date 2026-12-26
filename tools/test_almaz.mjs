import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  almazObstacles, beds, endTrees, fences, field, first, fourth, greenhouse, heaps, houses, isAlmazHouse, lampPoles, later, lineNames, markHouse, mown, northRoad, onAlmazFloor, onAlmazPlots, onMown, piles,
  poleRuns, roadWidth, second, spruces, third, tracks, yards,
} from '../src/almazPlan.js'
import { almazRoad, almazStreet } from '../src/almaz.js'
import { outskirtWoods } from '../src/outskirtWoods.js'
import { bounds, oldNorth, openGround, openOutlines, ways as openWays } from '../src/outskirts.js'
import { places } from '../src/places.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const lines = [first, second, third, fourth]
const spread = (line, step) => {
  const points = []
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [c, d] = line[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / step))
    for (let j = 0; j < n; j++) points.push([a + (c - a) * j / n, b + (d - b) * j / n])
  }
  return points
}

test('the plan uses the lines and houses of the map', () => {
  for (const [i, line] of lines.entries()) assert.deepEqual(town.roads.find(([, , , name]) => name === lineNames[i])[0], line)
  assert.ok(town.roads.some(([line]) => JSON.stringify(line) === JSON.stringify(northRoad)))
  // Every mapped house in the settlement either stands or is known to have come later.
  const by = town.buildings.filter(([, ring]) => ring[0][1] < oldNorth && ring[0][0] > -1100 && ring[0][0] < -700)
  assert.equal(by.length, 20)
  for (const [id, ring] of by) {
    assert.ok(isAlmazHouse(id), id)
    const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
    assert.equal(houses.some((h) => h.id === id && Math.hypot(h.x - x, h.z - z) < 6), !later.has(id), id)
  }
  assert.equal(later.size, 10)
  assert.ok(!isAlmazHouse(1) && !isAlmazHouse(1496495716) && isAlmazHouse(markHouse))
})

test('houses, trees, posts and fences leave the roads and each other free', () => {
  const ways = [[northRoad, roadWidth / 2], [first, 2], [second, 2.4], [third, 2.1], [fourth, 2.3], ...tracks.map((t) => [t.points, t.width / 2 - .3])]
  const clear = (x, z, room, name) => {
    for (const [line, half] of ways) for (const [a, b] of spread(line, .5)) assert.ok(Math.hypot(a - x, b - z) > half + room, `${name} ${x.toFixed(1)}, ${z.toFixed(1)} by ${a.toFixed(1)}, ${b.toFixed(1)}`)
  }
  for (const h of [...houses, greenhouse]) for (const [x, z] of spread([...h.ring, h.ring[0]], .5)) clear(x, z, .1, `house ${h.id}`)
  for (const [x, z] of [...spruces, ...poleRuns.flat(), ...piles, ...heaps, ...beds]) clear(x, z, .4, 'thing')
  for (const { points } of fences) for (const [x, z] of spread(points, .5)) clear(x, z, .1, 'fence')
  const all = [...houses, greenhouse]
  for (const [i, a] of all.entries()) {
    // Only the wing of the blue house touches its main part.
    for (const b of all.slice(i + 1)) if (a.id !== b.id || !a.id) assert.ok(![...a.ring, [a.x, a.z]].some(([x, z]) => b.contains(x, z)) && ![...b.ring, [b.x, b.z]].some(([x, z]) => a.contains(x, z)), [a.id, b.id])
    for (const [x, z] of [...spruces, ...heaps, ...poleRuns.flat()]) assert.ok(!a.contains(x, z, .3), [a.id, x, z])
  }
  for (const list of [spruces, endTrees]) assert.ok(list.every(([x, z, h, k]) => [x, z].every(Number.isFinite) && h > 3 && h < 17 && k >= -3 && k <= 3))
  assert.ok(endTrees.every(([, z]) => z < -2800 && z > -2850) && houses.every((h) => h.z > -2800))
  // The road runs on out of sight, so no tree of the last wood stands on it.
  assert.ok(endTrees.every(([x, z]) => z < -2820 || Math.abs(x + 856.5) > 6))
  assert.ok(lampPoles.every((p) => { const [run, i] = p.split(':'); return poleRuns[run]?.[i] }))
})

test('the ground north of the old limit opens along the Lines, and nowhere else', () => {
  assert.ok(bounds.north < oldNorth - 300 && bounds.north > -2800)
  assert.ok(openWays.north.length >= 6)
  for (const line of [northRoad, ...lines, ...tracks.map((t) => t.points)]) for (const [x, z] of spread(line, 4)) if (z > bounds.north) assert.ok(openGround(x, z), [x, z])
  for (const [x, z] of [[-600, -2600], [0, -2500], [-1200, -2700], [-850, -2795], [1200, -2780]]) assert.ok(!openGround(x, z), [x, z])
  assert.ok(openOutlines().flat().every(([x, z]) => Number.isFinite(x) && z >= bounds.north && z <= bounds.south))
})

test('a walker comes from the town, follows every Line and reaches the doors', () => {
  const player = walker(town, {}, true)
  const free = (x, z, name) => assert.deepEqual(player.start(x, z, 0), { x, z }, `${name}: ${x.toFixed(1)}, ${z.toFixed(1)}`)
  for (const [line, name] of [[northRoad, 'road'], ...lines.map((line, i) => [line, `line ${i + 1}`]), ...tracks.map((t, i) => [t.points, `track ${i}`])])
    for (const [x, z] of spread(line, 1.5)) if (z > bounds.north + 1.5) free(x, z, name)
  for (const h of houses) for (const [u, , sill, , kind] of [...h.front ?? []]) if (kind === 'door' && sill < .1) {
    const c = Math.cos(h.a), s = Math.sin(h.a)
    for (let w = h.d / 2 + 1.2; w < h.d / 2 + 3; w += .7) if (h.z + u * s + w * c > bounds.north) free(h.x + u * c - w * s, h.z + u * s + w * c, `door of ${h.id}`)
  }
  // From the 3rd Line through the meadow to the 4th, and through the gate of the red house.
  for (const [x, z] of spread([[-958, -2682], [-976, -2726], [-990, -2766]], 2)) free(x, z, 'meadow')
  for (const [x, z] of spread([[-915.6, -2698], [-918.2, -2705.9], [-919, -2708]], .5)) free(x, z, 'gate')
  const place = places.find((p) => p.id === 'almaz')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) free(x, z, 'place')
  for (const h of houses) if (h.z > bounds.north) assert.ok(player.start(h.x, h.z, 0).error, h.id)
  // Houses of later years leave no invisible walls behind.
  for (const [id, ring] of town.buildings) if (later.has(id)) {
    const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
    if (openGround(x, z) && !onAlmazFloor(x, z, 1)) free(x, z, `later ${id}`)
  }
  for (const o of almazObstacles()) { const ring = o.ring ?? o; assert.ok(ring.length >= 4 && ring.flat().every(Number.isFinite)) }
})

test('the northern woods are the same every time, mostly of leaf, and keep off roads and yards', () => {
  const roads = roadIndex(town.roads)
  const run = () => {
    const plants = { trees: [], shrubs: [], meadow: [], grass: [], flowers: [] }
    outskirtWoods({ H, plants, clear: (x, z, room = 0) => !roads.blocked(x, z, null, room) && !onAlmazPlots(x, z) && !onAlmazFloor(x, z, room) })
    return plants.trees.filter(([, z]) => z < -1000)
  }
  const trees = run()
  assert.ok(trees.length > 800 && trees.length < 2400, trees.length)
  assert.deepEqual(run(), trees)
  for (const [x, z, h] of trees) assert.ok(z < -2300 && z >= -2800 && h > 1.5 && h < 24 && !onAlmazPlots(x, z) && !roads.blocked(x, z, null, 1), [x, z, h])
  assert.ok(trees.filter(([, , , k]) => k >= 0).length > trees.length * .55)
  assert.ok(!trees.some(([, , , k]) => k === -4))
})

function checkGardenBuildings({ rods, wires, boards, sheets, faces }) {
  const near = (a, b) => Math.abs(a - b) < .0001
  const local = h => {
    const toHouse = new T.Matrix4().makeRotationY(-h.a).setPosition(h.x, 0, h.z).invert()
    return p => p.clone().applyMatrix4(toHouse)
  }
  // The two thresholds in the blue shed start at different heights.
  const shed = houses.find(h => h.id === 528474025)
  const doors = boards.map(points => points.map(local(shed))).filter(ps => ps.every(p => near(p.z, shed.d / 2 + .085)))
  assert.equal(doors.length, 2)
  for (const [i, [l, r, head]] of doors.entries()) {
    const [u, w, bottom, top] = shed.front[i]
    assert.ok(near(l.x, u - w / 2) && near(r.x, u + w / 2) && near(head.y - r.y, top - bottom))
    for (const p of [l, r]) {
      const lift = p.y - H(...shed.point(p.x, shed.d / 2 + .19))
      assert.ok(lift > .1 && lift < .23)
    }
  }
  // The hood over the glass of No. 27 falls towards the footpath.
  const house = houses.find(h => h.id === 528476941)
  const [u, w] = house.right[0], pane = faces.find(([, c]) => c === 0x404b4b)[0].map(local(house))
  assert.ok(pane.every(p => Math.abs(p.z + u) < w / 2 && p.x > house.w / 2 + .06))
  const [l, r, back] = sheets.map(pts => pts.map(local(house))).find(([p]) => near(p.x, house.w / 2 + 1))
  assert.ok(back.y > l.y && near(r.y, l.y) && near(back.x, house.w / 2))
  assert.ok(l.y > pane[2].y + .3 && l.z > -u + w / 2 && r.z < -u - w / 2)
  // Three battens meet every hoop and a divided door closes each end.
  const hoops = rods.filter(([, , r]) => r === .022).flatMap(([a, b]) => [a, b])
  const bands = rods.filter(([, , r]) => r === .023)
  assert.equal(bands.length, 3)
  for (const [a, b] of bands) for (let i = 0; i <= 8; i++)
    assert.ok(hoops.some(p => p.distanceTo(a.clone().lerp(b, i / 8)) < .0001))
  const panels = faces.filter(([, c]) => [0x91a49e, 0xabbdb7, 0xb8c8c4].includes(c))
  for (const side of [-1, 1]) assert.equal(panels.filter(([pts]) =>
    pts.map(local(greenhouse)).every(p => near(p.x * side, greenhouse.w / 2 + .031) && Math.abs(p.z) < .45)).length, 3)
  // Each drop comes from a pole insulator and stops short of the gable.
  const terminals = rods.filter(([, , r]) => r === .049)
  assert.equal(terminals.length, 3)
  for (const [i, id] of [528474022, 528474024, 528474027].entries()) {
    const h = houses.find(h => h.id === id), [, end] = terminals[i], socket = local(h)(end)
    assert.ok(socket.x > h.w / 2 + h.over && Math.abs(socket.z) < h.d / 2)
    for (const [x, width, sill] of h.right) if (sill > h.eave) assert.ok(Math.abs(x + socket.z) > width / 2 + .2)
    const last = wires.findIndex(([, p]) => p.distanceTo(end) < .0001)
    assert.ok(last >= 7)
    assert.ok(rods.some(([, p, r]) => r === .035 && p.distanceTo(wires[last - 7][0]) < .02))
  }
}

test('the Lines are laid once and draw only finite points', () => {
  const strips = [], kit = { gravel: 'gravel', strip: (...a) => strips.push(a) }
  assert.ok(!almazRoad([[0, 0], [10, 0]], kit))
  assert.equal(town.roads.filter(([line]) => almazRoad(line, kit)).length, 5)
  assert.ok(strips.length >= 7 && strips.every(([, points]) => points.length > 1 && points.flat().every(Number.isFinite)))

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
    const rods = [], wires = [], boards = [], sheets = [], faces = []
    const record = list => (...values) => { list.push(values); put(...values) }
    almazStreet({
      H, V, frame, rod: record(rods), cable: record(wires), solid: { ...batch(), face: record(faces) }, tops: batch(), strip: (...a) => strips.push(a), gravel: batch(), plants, scene: new T.Scene(), Batch, surface: () => null,
      petals: { face: (points) => put(points.map((p) => V(...(p.isVector3 ? [p.x, p.y, p.z] : p)))) },
      garageBatches: { boards: { face: ps => { boards.push(ps); put(ps) } }, metal: batch(), stone: batch(), cover: (a, b, c) => { sheets.push([a, b, c]); put(a, b, c) } }, roadLookup: { blocked: () => false },
    })
    checkGardenBuildings({ rods, wires, boards, sheets, faces })
    return plants
  }
  const plants = run()
  assert.ok(seen.length > 8000 && seen.every((p) => [p.x, p.y, p.z].every(Number.isFinite)), seen.length)
  assert.deepEqual(names.map((m) => m.name), ['almaz masonry', 'almaz windows'])
  assert.ok(Object.values(plants).flat(4).every(Number.isFinite))
  for (const list of [plants.meadow, plants.grass]) for (let i = 0; i < list.length; i += 4) assert.ok(!houses.some((k) => k.contains(list[i], list[i + 2])), [list[i], list[i + 2]])
  assert.equal(JSON.stringify(run()), JSON.stringify(plants))
  assert.ok(yards.every(({ points }) => points.every(([x, z]) => onAlmazFloor(x, z))))
  assert.ok([...mown, ...field].every((ring) => ring.length > 3))
  assert.ok(onMown(-930, -2735) && !onMown(-890, -2740) && !onAlmazPlots(0, 0) && !onAlmazPlots(-900, 2600))
})
