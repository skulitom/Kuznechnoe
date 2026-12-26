import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  bays, beltTrees, coop, crossings, east, endTrees, farPlatform, fences, flowers, footing, gateposts, highway, highwayEnd, highwayNorth, highwayWest, houses, isShkolnayaHouse, kooperatsii, lane, lampPoles,
  maples, markers, mouths, narrowVerge, north, notice, onShkolnayaFloor, onShkolnayaPlots, platform, poleRuns, post, roadWidth, schoolHouse, shell, shelter, shkolnaya, shkolnayaObstacles, sideRoad, signs, snag, tracks,
  villageTrack, villageVerge, west, yards, yardTrees,
} from '../src/shkolnayaPlan.js'
import { shkolnayaRoad, shkolnayaStreet } from '../src/shkolnaya.js'
import { outskirtWoods, standAt } from '../src/outskirtWoods.js'
import { bounds, oldSouth, openGround, ways as openWays } from '../src/outskirts.js'
import { places } from '../src/places.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const named = (name) => town.roads.filter(([, , , street]) => street === name)
// The path that leaves Kooperatsii towards the west, past the ends of the old fence.
const woodPath = town.roads.find(([line]) => line[0][0] === 264.6 && line[1][0] === 240.9)[0]
const spread = (line, step) => {
  const points = []
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [c, d] = line[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / step))
    for (let j = 0; j < n; j++) points.push([a + (c - a) * j / n, b + (d - b) * j / n])
  }
  return points
}

test('the plan uses the lines and houses of the map', () => {
  const same = (a, b) => a.length === b.length && a.every(([x, z], i) => Math.hypot(x - b[i][0], z - b[i][1]) < .06)
  const lines = town.roads.map(([line]) => line)
  for (const line of [highway, highwayNorth, highwayWest, highwayEnd, lane, sideRoad, villageTrack]) assert.ok(lines.some((road) => same(road, line)), line[0])
  assert.ok(named(shkolnaya).length > 0 && named(kooperatsii).length > 0)
  // Every mapped house south of the old limit, by the two streets, has its own model.
  const by = town.buildings.filter(([, ring]) => { const [x, z] = ring[0]; return z > 2600 && z < 2801 && (x > 110 && x < 345 || x > -850 && x < -745) })
  assert.equal(by.length, 7)
  for (const [id] of by) assert.ok(isShkolnayaHouse(id), id)
  assert.ok(!isShkolnayaHouse(1) && !isShkolnayaHouse(1496495716))
  for (const [id, ring] of by) {
    if (id === shell.id) continue
    const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
    assert.ok(houses.some((h) => h.id === id && Math.hypot(h.x - x, h.z - z) < 14), id)
  }
})

test('houses, trees, posts and fences leave the roads and each other free', () => {
  const ways = [[highway, roadWidth / 2], [highwayNorth, roadWidth / 2], [highwayWest, roadWidth / 2], [highwayEnd, roadWidth / 2], [lane, 2.8], [sideRoad, 2.5], [villageTrack, 1.9], [woodPath, 1.3], ...tracks.map((t) => [t.points, t.width / 2])]
  const clear = (x, z, room, name) => {
    for (const [line, half] of ways) for (const [a, b] of spread(line, .5)) assert.ok(Math.hypot(a - x, b - z) > half + room, `${name} ${x.toFixed(1)}, ${z.toFixed(1)} by ${a.toFixed(1)}, ${b.toFixed(1)}`)
  }
  for (const h of [...houses, ...shell.parts]) for (const [x, z] of spread([...h.ring, h.ring[0]], .5)) clear(x, z, .1, `house ${h.id}`)
  for (const [x, z] of [...maples, ...yardTrees, ...gateposts, post, [notice.x, notice.z], ...markers, ...poleRuns.flat(), [snag.x, snag.z]]) clear(x, z, .2, 'post')
  for (const [x, z] of signs) clear(x, z, .05, 'sign')
  for (const { points } of fences) for (const [x, z] of spread(points, .5)) clear(x, z, -.1, 'fence')
  // Two houses never stand in one another, save for the wing of No. 1.
  for (const [i, a] of houses.entries()) for (const b of [...houses.slice(i + 1), ...shell.parts]) {
    if (a.id === schoolHouse && b.id === schoolHouse) continue
    assert.ok(![...a.ring, [a.x, a.z]].some(([x, z]) => b.contains(x, z)) && ![...b.ring, [b.x, b.z]].some(([x, z]) => a.contains(x, z)), [a.id, b.id])
  }
  for (const [x, z] of [...maples, ...yardTrees]) assert.ok(![...houses, ...shell.parts].some((h) => h.contains(x, z, .3)), [x, z])
  for (const list of [maples, yardTrees, beltTrees, endTrees]) assert.ok(list.every(([x, z, h, k]) => [x, z].every(Number.isFinite) && h > 2 && h < 16 && k >= -4 && k <= 3))
  // Nothing of the plan lies outside the old map but the wood that closes the view.
  assert.ok(endTrees.every(([, z]) => z > 2790 && z < 2850))
  assert.ok([...houses, ...shell.parts].every((h) => h.z < 2800))
  assert.ok(lampPoles.every(([run, i]) => poleRuns[run]?.[i] || poleRuns[i]?.[run]))
  for (const p of [platform, farPlatform]) for (const [line, half] of [[highway, 3.5], [highwayWest, 3.5]]) for (const [a, b] of spread(line, .5)) assert.ok(Math.hypot(a - p.x, b - p.z) > half + p.d / 2 + .5)
  assert.equal(crossings.length, 2)
  assert.equal(bays.length, 2)
  for (const list of Object.values(mouths)) for (const [from, to, side] of list) assert.ok(to > from && (side === 1 || side === -1 || side === 0))
})

function gravelVerges() {
  const strips = [], kit = { gravel: 'gravel', strip: (kind, points, width) => { if (kind === 'gravel') strips.push([points, width]) } }
  for (const line of [highway, highwayWest]) shkolnayaRoad(line, roadWidth, kit)
  return roadIndex(strips)
}

test('the gravel verge stays continuous past the crossing posts and the two trees opposite Kooperatsii', () => {
  const verge = gravelVerges(), player = walker(town, {}, true, H)
  for (const [x, z] of [...yardTrees, ...maples, ...signs.filter(p => p[3] === 'crossing')]) assert.ok(!verge.blocked(x, z, null, .35), [x, z])
  // A boot can stay on the gravel, even where the wider tread gives way to a single file.
  for (const { line, side, from, to } of narrowVerge) for (let s = from - 3; s < to + 3; s += .2) {
    for (const off of [.1, .5, .9]) {
      const [x, z] = line.spot(s, side * (roadWidth / 2 + off))
      assert.ok(verge.underfoot(x, z), [x, z])
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
})

test('the west verge passes behind the sign and marker before the village track', () => {
  const verge = gravelVerges(), player = walker(town, {}, true, H)
  const sign = signs.find(p => p[3] === 'pass'), marker = markers.find(([x]) => x === -821.4), pine = [-825.51, 2738.01]
  for (const [x, z] of [sign, marker, pine]) assert.ok(!verge.blocked(x, z, null, .35), [x, z])
  const [bend, exit] = villageVerge
  assert.deepEqual(bend.points.at(-1), exit.points[0])
  assert.equal(exit.to, mouths.west[0][0])
  for (const { points, width } of villageVerge) for (const [x, z] of spread(points, .1)) {
    assert.ok(-west.along(x, z)[1] >= roadWidth / 2 + width / 2 - .081)
    assert.ok(verge.underfoot(x, z)?.width >= width)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
})

test('the ground south of the old limit opens along the roads, and nowhere else', () => {
  assert.ok(bounds.south > oldSouth + 800 && bounds.south < 2800)
  assert.ok(openWays.south.length >= 10)
  for (const line of [highway, highwayNorth, highwayWest, lane, sideRoad, villageTrack]) for (const [x, z] of spread(line, 5)) if (z < bounds.south - 2 && x < 345) assert.ok(openGround(x, z), [x, z])
  for (const [x, z] of [[1200, 2400], [-300, 2600], [0, 2790], [800, 2200], [-1500, 2700]]) assert.ok(!openGround(x, z), [x, z])
  for (const [x, z] of [[0, 0], [1100, -200], [-700, 900]]) assert.ok(openGround(x, z))
})

test('a walker can follow both streets, reach the doors and not leave the ground', () => {
  const player = walker(town, {}, true)
  const free = (x, z, name) => assert.deepEqual(player.start(x, z, 0), { x, z }, `${name}: ${x.toFixed(1)}, ${z.toFixed(1)}`)
  for (const [line, name] of [[highway, 'highway'], [highwayNorth, 'highway north'], [highwayWest, 'highway west'], [lane, 'Kooperatsii'], [sideRoad, 'side road'], [villageTrack, 'village track'], ...tracks.map((t, i) => [t.points, `track ${i}`])])
    for (const [x, z] of spread(line, 2)) if (z < bounds.south - 1.5 && x < 345) free(x, z, name)
  // Up to the front doors.
  for (const h of houses) for (const [u, , sill, , kind] of h.front ?? []) if (kind === 'door' && sill < .1) {
    for (let w = h.d / 2 + 1.2; w < h.d / 2 + 4; w += .7) {
      const c = Math.cos(h.a), s = Math.sin(h.a)
      if (h.z + u * s + w * c < bounds.south) free(h.x + u * c - w * s, h.z + u * s + w * c, `door of ${h.id}`)
    }
  }
  for (const [x, z] of spread(woodPath, .5)) if (x > 230) free(x, z, 'wood path')
  const place = places.find((p) => p.id === 'shkolnaya')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) free(x, z, 'place')
  for (const h of [...houses, ...shell.parts]) assert.ok(player.start(h.x, h.z, 0).error, h.id)
  for (const o of shkolnayaObstacles()) { const ring = o.ring ?? o; assert.ok(ring.length >= 4 && ring.flat().every(Number.isFinite)) }
  for (const [x, z] of [[-300, 2600], [600, 2700], [200, 2799]]) assert.ok(player.start(x, z, 0).error, [x, z])
})

test('false hills under tree crowns stay flat', () => {
  // These three stood 4 to 9 m above their surroundings, the height of the trees on them.
  for (const [x, z, r] of [[314, 2706, 34], [99, 2673, 40], [-877, 2686, 32]]) {
    const rim = Array.from({ length: 16 }, (_, i) => H(x + r * Math.cos(i * Math.PI / 8), z + r * Math.sin(i * Math.PI / 8)))
    assert.ok(H(x, z) < Math.max(...rim) + .3, [x, z, H(x, z), Math.max(...rim)])
  }
})

test('the woods by the road are the same every time and keep off roads and yards', () => {
  const roads = roadIndex(town.roads)
  const run = () => {
    const plants = { trees: [], shrubs: [], meadow: [], grass: [], flowers: [] }
    outskirtWoods({ H, plants, clear: (x, z, room = 0) => !roads.blocked(x, z, null, room) && !onShkolnayaFloor(x, z, room) && !onShkolnayaPlots(x, z) })
    return plants
  }
  const plants = run()
  // The woods by the lake and the garden streets and round the granite steps have tests of their own.
  const south = plants.trees.filter(([x, z]) => z > 1000 && !(x > 1500 && z > 1800))
  assert.ok(south.length > 8000 && south.length < 14000, south.length)
  assert.equal(JSON.stringify(run().trees), JSON.stringify(plants.trees))
  for (const [x, z, h] of south) {
    assert.ok(z > 1780 && z < 2810 && h > 1.5 && h < 24, [x, z, h])
    assert.ok(!onShkolnayaPlots(x, z), [x, z])
    assert.ok(!roads.blocked(x, z, null, 1), [x, z])
  }
  assert.ok(Object.values({ ...plants, trees: plants.trees.map((t) => t.filter((v) => v !== undefined)) }).flat(2).every(Number.isFinite))
  assert.equal(standAt(1200, 2400), -1)
})

// Measure the actual street batches in each building's own frame, on the surveyed slope.
function checkOutbuildings({ rods, boxes, boards, metal }) {
  const building = id => {
    const h = houses.find(h => h.id === id), heights = h.ring.map(p => H(...p))
    const base = Math.max(Math.max(...heights) + .1, (Math.min(...heights) + Math.max(...heights)) / 2 + h.foot)
    const inverse = new T.Matrix4().makeRotationY(-h.a).setPosition(h.x, base, h.z).invert()
    return { h, local: p => p.clone().applyMatrix4(inverse) }
  }
  const { h, local } = building(1)
  // The top cross logs used to appear through the corrugated sheet.
  const courses = rods.filter(([a, b, r]) => r === .112 && Math.abs(Math.abs(local(a).x) - h.w / 2) < .001 &&
    Math.abs(local(a).x - local(b).x) < .001 && Math.abs(local(a).z + local(b).z) < .001)
  assert.ok(courses.length >= 14)
  for (const [a, b, r] of courses) for (const end of [local(a), local(b)]) {
    const sheet = h.eave + h.rise * (1 - 2 * Math.abs(end.z) / h.d)
    assert.ok(end.y + r <= sheet - .069)
  }
  const posts = rods.filter(([a, b]) => local(a).z > h.d / 2 && local(a).z < h.d / 2 + h.over &&
    Math.abs(local(a).x) < h.w / 2 && b.y > a.y + 1)
  assert.equal(posts.length, 2)
  const beam = boxes.find(([p, w]) => local(p).z > h.d / 2 && local(p).z < h.d / 2 + h.over && w > h.w)
  const [centre, , height, depth] = beam
  for (const [foot, top] of posts) {
    assert.ok(foot.y <= H(foot.x, foot.z))
    assert.ok(Math.abs(top.y - (centre.y - height / 2)) < .001)
    const slope = h.eave - h.rise * (local(top).z + depth / 2 - h.d / 2) / (h.d / 2)
    assert.ok(local(centre).y + height / 2 <= slope - .069)
  }
  const logs = rods.filter(([a, b]) => {
    const p = local(a), q = local(b)
    return Math.abs(p.x) < h.w / 2 && Math.abs(p.x - q.x) < .001 && q.z > h.d / 2 && p.z - q.z > .2
  })
  assert.equal(logs.length, 45)
  const [u, width] = h.front[0], player = walker(town, {}, true, H)
  assert.ok(!player.start(...h.point(u, h.d / 2 + .45), 0).error)
  for (const side of [u - width / 2, u + width / 2]) for (const out of [.45, 1.2, 2.2])
    assert.ok(onShkolnayaFloor(...h.point(side, h.d / 2 + out)))
  for (const [a, b, r] of logs) for (const { x, z } of [local(a), local(b)]) {
    assert.ok(x > -h.w / 2 + r && x < u - width / 2 - r)
    assert.ok(z > h.d / 2 && z < h.d / 2 + h.over)
  }

  // The two green doors on the steep gable need different sill heights. The dark
  // doors keep their unequal widths. Both pairs retain the planned opening height.
  for (const [id, side] of [[4, 'left'], [7, 'front']]) {
    const { h, local } = building(id)
    const face = boards.filter(panel => panel.every(p => Math.abs((side === 'left' ? -local(p).x - h.w / 2 : local(p).z - h.d / 2) - .09) < .001))
    assert.equal(face.length, h[side].length)
    for (const [i, [a, b, c]] of face.entries()) {
      const [u, width, sill, head] = h[side][i]
      const approach = side === 'left' ? h.point(-h.w / 2 - .45, u) : h.point(u, h.d / 2 + .45)
      assert.ok(!player.start(...approach, 0).error)
      assert.ok(Math.abs(a.distanceTo(b) - width) < .001 && Math.abs(c.y - a.y - head + sill) < .001)
      const step = a.y - Math.max(H(a.x, a.z), H(b.x, b.z))
      assert.ok(step > .06 && step < .2, [id, step])
    }
  }
  const shed = building(7), patches = metal.map(panel => panel.map(shed.local)).filter(panel => panel.every(p => Math.abs(p.x) < 3 && Math.abs(p.z) < 2.1))
  assert.equal(patches.length, 3)
  for (const panel of patches) for (const p of panel) {
    const rise = shed.h.rise, pitch = rise / (shed.h.d / 2)
    const lift = (p.y - shed.h.eave - rise + Math.abs(p.z) * pitch) / Math.hypot(1, pitch)
    assert.ok(lift > .042 && lift < .06)
  }
}

test('the streets are laid once and draw only finite points', () => {
  const strips = [], kit = { gravel: 'gravel', asphalt: 'asphalt', roads: 'roads', strip: (...a) => strips.push(a) }
  assert.ok(!shkolnayaRoad([[0, 0], [10, 0]], 5.8, kit))
  const laid = town.roads.filter(([line, w]) => shkolnayaRoad(line, w, kit))
  assert.ok(laid.length >= 7, laid.length)
  assert.equal(strips.filter(([kind]) => kind === 'asphalt').length, 5)
  assert.ok(strips.every(([, points]) => points.flat().every(Number.isFinite)))

  const seen = [], panels = [], quads = new Map(), rooms = new Map(), put = (...points) => { for (const p of points.flat()) if (p?.isVector3) seen.push(p) }
  class Batch {
    count = 0
    face(points) { put(points); panels.push(points); this.count++ }
    finish() {
      const mesh = { material: { userData: {} }, geometry: { setAttribute: (name, a) => { mesh[name] = a } } }
      Object.defineProperty(mesh, 'name', { set: (name) => { quads.set(name, this.count); rooms.set(name, mesh) } })
      return mesh
    }
  }
  const batch = () => ({ face: (points) => put(points), roof: { awning() {} }, vertices: [], uv: [], colours: [], index: [] })
  const [solid, asphalt, gravel, roads] = [batch(), batch(), batch(), batch()], lamps = []
  const rods = [], boxes = [], boards = [], metal = []
  const record = list => ({ face: points => { list.push(points); put(points) } })
  const frame = (x, y, z, a) => {
    const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z), local = (...p) => V(...p).applyMatrix4(m)
    const on = (u, h, v) => { const p = local(u, 0, v); return p.setY(H(p.x, p.z) + h) }
    const box = (u, h, v, w, t, d) => { assert.ok([w, t, d].every((n) => n > 0), [w, t, d]); boxes.push([local(u, h, v), w, t, d]); put(local(u, h, v)) }
    return { local, on, flood: { value: 0 }, box, laid: box, lamp: (a, b) => { lamps.push(local(...b)); put(local(...a), local(...b)) } }
  }
  let plants
  const run = () => {
    plants = { trees: [], shrubs: [], meadow: [], grass: [], flowers: [] }
    const pools = []
    const tops = batch()
    tops.flues = []
    shkolnayaStreet({
      pools, H, V, frame, rod: (a, b, r) => { rods.push([a, b, r]); put(a, b) }, cable: put, solid, tops, strip: (...a) => strips.push(a), gravel, asphalt, roads, plants, scene: new T.Scene(), Batch, boulder: () => {},
      petals: { face: (points) => put(points.map((p) => V(...(p.isVector3 ? [p.x, p.y, p.z] : p)))) }, surface: () => null,
      garageBatches: { boards: record(boards), metal: record(metal), stone: batch(), cover: (...points) => put(points.slice(0, 3)) }, roadLookup: { blocked: () => false },
    })
    assert.equal(pools.length, 4)
    assert.ok(pools.every(p => p.lift > .096 && p.lift < .102))
    assert.equal(tops.flues.length, houses.flatMap(h => h.chimneys ?? []).length)
    for (const mouth of tops.flues) {
      const lip = seen.filter(p => Math.abs(p.y - mouth.y) < .001 && Math.abs(p.distanceTo(mouth) - Math.SQRT2 * .115) < .001)
      assert.ok(lip.length >= 4, 'the smoke starts inside the brick flue')
    }
  }
  run()
  checkOutbuildings({ rods, boxes, boards, metal })
  // The bare opening in the end of the block house must have actual depth.
  const main = shell.parts[0], top = Math.min(...main.ring.map(p => H(...p))) + shell.high
  const [x, z] = main.point(main.w / 2, 0), end = new T.Matrix4().makeRotationY(Math.PI / 2 - main.a).setPosition(x, 0, z).invert()
  const wall = panels.map(points => points.map(p => p.clone().applyMatrix4(end))).filter(points => points.every(p => Math.abs(p.z) < 1e-6))
  const opening = new T.Box3(V(-2.199, top - 1.749, -.01), V(-1.001, top - .651, .01))
  assert.ok(wall.length >= 6 && wall.every(points => !opening.intersectsBox(new T.Box3().setFromPoints(points))))
  for (const u of [-2.2, -1]) for (const depth of [0, -.3]) {
    const point = V(u, top - 1.75, depth).applyMatrix4(end.clone().invert())
    assert.ok(seen.some(p => p.distanceTo(point) < 1e-6))
  }
  assert.ok(seen.length > 20000 && seen.every((p) => [p.x, p.y, p.z].every(Number.isFinite)), seen.length)
  assert.ok([solid, asphalt, roads].every(({ vertices }) => vertices.length > 30 && vertices.every(Number.isFinite)))
  assert.ok(Object.values(plants).flat(4).every(Number.isFinite))
  // Every window has its own room behind it, so that it can be lit at night.
  const { room, roomAspect } = rooms.get('shkolnaya windows')
  assert.equal(room.count, quads.get('shkolnaya windows') * 4)
  assert.equal(roomAspect.count, room.count)
  for (let i = 0; i < room.count; i += 4) {
    assert.ok(room.getY(i) > room.getY(i + 2), 'the bottom of the shadow is at the sill')
    assert.ok(Number.isFinite(roomAspect.getX(i)))
    assert.equal(roomAspect.getX(i), roomAspect.getX(i + 2))
  }
  assert.ok(roomAspect.array.some(a => a > 0))
  assert.ok(quads.get('shkolnaya windows') > 40 && quads.get('shkolnaya windows') < 140, quads.get('shkolnaya windows'))
  assert.ok(plants.trees.length > 300 && plants.trees.length < 2800, plants.trees.length)
  // Nothing of the garden grows in a house or on the gravel.
  for (let i = 0; i < plants.meadow.length; i += 4) {
    const [x, , z, h] = plants.meadow.slice(i, i + 4)
    assert.ok(!houses.some((k) => k.contains(x, z)), [x, z, h])
  }
  const before = JSON.stringify(plants)
  run()
  assert.equal(JSON.stringify(plants), before)
  assert.ok([shelter, footing, flowers].every(({ x, z }) => onShkolnayaPlots(x, z) || onShkolnayaFloor(x, z)))
  assert.ok(yards.every(({ points }) => points.every(([x, z]) => onShkolnayaFloor(x, z) || z > 2776)))
  assert.ok([east, north, west, coop].every((line) => line.length > 100))
})
