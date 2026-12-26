import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  pionerskaya, route, roadWidth, half, streetLength, spot, along, beside, kerbs, fence, footpath, gravelPath, wornPath, lamps, lotLamp, signs, trunks, mouth, trodden,
  onStreet, streetObstacles, bump,
} from '../src/pionerskayaPlan.js'
import { pionerskayaRoad } from '../src/pionerskayaStreet.js'
import { roadLampSites } from '../src/lampPosts.js'
import { birch, byTower, gradeTower, huts, inTower, iron, knollOpen, knollTrees, lotMeadow, lotTrees, oldTower, oldTrees, onHut, pines, round, shed, shedPath, tower, towerFloor, towerId, towerObstacles, wallGap, wallPoint, walls } from '../src/waterTowerPlan.js'
import { innerWall, marks, reach, tall } from '../src/towerGraffiti.js'
import { shopAt } from '../src/openShops.js'
import { indoors, natureMap } from '../src/ambience.js'
import { flooring } from '../src/footing.js'
import { waterTower } from '../src/waterTower.js'
import { Numbers } from '../src/numbers.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json'))
const roads = town.roads.filter(([, , , name]) => name === pionerskaya)
const survey = () => { const b = read('height.bin'); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }
const clear = (x, z) => Math.min(...town.roads.flatMap(([line, width]) => line.slice(1).map((b, i) => {
  const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - width / 2
})))

test('the plan follows the mapped street and measures both ways along it', () => {
  assert.ok(roads.some(([line, width]) => width === roadWidth && JSON.stringify(line) === JSON.stringify(route)))
  for (const s of [3, 40, 96, 151, 230, 268]) for (const off of [-9, -2, 0, 4.4, 8]) {
    const [x, z] = spot(s, off), back = along(x, z)
    assert.ok(Math.hypot(back[0] - s, back[1] - off) < .7, [s, off, back])
  }
})

test('lamps, signs and trees stand clear of every road and drive', () => {
  for (const [s, off, r = .15] of [...lamps.map(([s, off]) => [s, off]), lotLamp, ...signs.map(({ s, off }) => [s, off]), ...trunks]) {
    const [x, z] = spot(s, off)
    assert.ok(clear(x, z) > r, ['on a road', s, off, clear(x, z)])
    assert.ok(Math.abs(off) > half + .3, [s, off])
  }
  for (const [x, z] of lotTrees) assert.ok(clear(x, z) > .3 && !trodden(x, z), [x, z])
  // No evenly spaced lamp is left among the measured ones.
  const spaced = [...roadLampSites(town.roads)].filter(([x, z]) => { const [s, off] = along(x, z); return s > 4 && s < streetLength - 8 && Math.abs(off) < 5 })
  assert.deepEqual(spaced, [])
})

test('kerbs edge the asphalt and leave the drive and the side street open', () => {
  for (const kerb of kerbs) for (const [s, off] of kerb) assert.ok(Math.abs(off) > half, [s, off])
  const closed = (s) => kerbs.some((kerb) => { const near = kerb.filter(([, off]) => off < 0 && off > -4.2).map(([t]) => t); return near.length && s >= Math.min(...near) && s <= Math.max(...near) })
  assert.ok(closed(80) && closed(200))
  assert.ok(!closed(112) && !closed(138.4))
  for (const off of [-4, -6, -9]) { const [a, b] = mouth(off); assert.ok(a < 135 && b > 142, [off, a, b]) }
  assert.ok(trodden(...spot(138, -6)) && trodden(...spot(5, -7)))
  assert.ok(!trodden(...spot(80, -6)) && !trodden(...spot(5, 6)))
})

test('the road is drawn once, with its fence and footpath beside it', () => {
  const asphalt = { vertices: [], uv: [], colours: [], index: [] }
  const strips = [], kit = { roads: 'roads', asphalt, footway: 'footway', strip: (...a) => strips.push(a), H: () => 0 }
  assert.equal(pionerskayaRoad(route, 'Другая улица', roadWidth, kit), false)
  assert.equal(pionerskayaRoad(route, pionerskaya, roadWidth, kit), true)
  assert.ok(strips.some(([batch, , w]) => batch === asphalt && w === roadWidth))
  const paint = strips.filter(([, , w]) => w === .12)
  assert.ok(paint.length > 20)
  assert.ok(paint.every(([, points]) => points.every(([x, z]) => Math.abs(along(x, z)[0] - bump.s) > .45)), 'no paint under the bump')
  const path = town.roads.find(([line, w]) => w === 1.55 && line[0][0] === 1175.1)
  assert.equal(pionerskayaRoad(path[0], undefined, 1.55, kit), true)
  assert.ok(fence.off > half + .3 && footpath.off - footpath.wide / 2 < fence.off + .1)
  assert.ok(beside(fence.from, fence.to, fence.off).every(([x, z]) => onStreet(x, z)))
  for (const { ring, height } of streetObstacles()) {
    assert.equal(ring.length, 4)
    assert.ok(ring.flat().every(Number.isFinite) && (height === undefined || height > .1))
  }
})

test('the water tower stands on its mapped ring, on top of the knoll behind the school', () => {
  const ring = town.buildings.find(([id]) => id === towerId)[1]
  for (const [x, z] of ring) assert.ok(Math.abs(Math.hypot(x - tower.x, z - tower.z) - tower.tankRadius) < .5, [x, z])
  const raw = survey(), before = raw.slice()
  gradeTower(raw)
  const H = sampler(raw), old = sampler(before)
  assert.ok(raw.every((h, i) => Math.abs(h - before[i]) < 260), 'the survey is only touched up')
  assert.ok(raw.reduce((n, h, i) => n + (h !== before[i]), 0) < 45)
  for (const d of [-.3, -2, -4]) assert.ok(Math.abs(H(...inTower(0, d)) - tower.foot) < .4, `level ground ${-d} m in front of the doorway`)
  assert.ok(H(1072, -427) < tower.foot - 8, 'the slope falls away to the school')
  assert.equal(H(tower.x + 30, tower.z), old(tower.x + 30, tower.z))
  assert.ok(byTower(...inTower(0, -3)) && !byTower(...inTower(5, -7)))
  // The line of sight from the lot stays free of surveyed crowns, and so does the view from the doorway.
  for (let d = 8; d < 62; d += 3) { const t = d / 71.4; assert.ok(lotMeadow(1049.35 + (tower.x - 1049.35) * t, -394.57 + (tower.z + 394.57) * t), d) }
  for (let d = 3; d < 40; d += 3) assert.ok(knollOpen(...inTower(0, -d)))
})

test('the two concrete walls stand in the ground and meet the tower', () => {
  const raw = survey(); gradeTower(raw)
  const H = sampler(raw)
  for (const line of walls) for (const s of line) {
    assert.ok(Math.abs(Math.hypot(s.nx, s.nz) - 1) < 1e-9)
    for (const w of [-.4, wallGap + .4]) {
      const [x, z] = wallPoint(s, w)
      if (Math.hypot(x - tower.x, z - tower.z) > tower.plinthRadius) assert.ok(s.top - H(x, z) > .25 && s.top - H(x, z) < 4.5, [x, z, s.top - H(x, z)])
    }
  }
  for (const end of [walls[0].at(-1), walls[1][0]]) for (const w of [-.125, wallGap + .125]) {
    const r = Math.hypot(...wallPoint(end, w).map((v, i) => v - [tower.x, tower.z][i]))
    assert.ok(r > tower.inner && r < tower.plinthRadius, 'the wall ends inside the brick: ' + r)
  }
  const spots = [...pines, birch, ...oldTrees, ...knollTrees]
  for (const [x, z] of spots) {
    assert.ok(!onHut(x, z, .2), [x, z])
    assert.ok(Math.hypot(x - tower.x, z - tower.z) > 4.5, [x, z])
    assert.ok(shedPath.every(([a, b]) => Math.hypot(x - a, z - b) > 1), [x, z])
  }
  for (const { ring } of towerObstacles()) assert.ok(ring.length === 4 && ring.flat().every(Number.isFinite))
  for (const [x, z] of [...huts, [shed.x, shed.z]]) assert.ok(town.buildings.every(([, ring]) => ring.every(([a, b]) => Math.hypot(a - x, b - z) > 4)), [x, z])
})

test('the brick shell is closed, and its doorway and windows go right through', () => {
  const made = {}, plants = { trees: [], shrubs: [], meadow: [], grass: [], posts: [] }
  class Batch {
    list = []; colours = new Numbers(); vertices = []
    face(points, colour, uv, index = [0, 1, 2, 0, 2, 3]) {
      this.list.push({ points, uv, index })
      for (const _ of points) { this.colours.push(0, 0, 0); this.vertices.push(0, 0, 0) }
    }
    finish(scene, map) { made[map.name] = this.list; return { material: {} } }
  }
  const solid = new Batch(), tops = new Batch(), stones = [], scene = new T.Scene()
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const canvas = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) }
  try {
    waterTower({
      V, solid, tops, petals: new Batch(), plants, late: (...s) => stones.push(s), roadLookup: { blocked: () => false }, H: () => 30, scene, assets: { rocky_gravel: { name: 'ash' } },
      surface: (w, h, draw) => ({ name: draw.name }), season: { value: new T.Vector3() }, overcast: { value: 0 }, Batch, strip() {},
      rod: (a, b, r) => assert.ok([...a, ...b, r].every(Number.isFinite) && r > 0),
      frame: () => ({ box: (...b) => assert.ok(b.every(Number.isFinite)), laid: (...b) => assert.ok(b.every(Number.isFinite)) }),
    })
  } finally { globalThis.document = canvas }
  assert.deepEqual(Object.keys(made).sort(), ['ash', 'boards', 'bricks', 'innerWall'])
  for (const { points, uv, index } of [...Object.values(made).flat(), ...solid.list, ...tops.list]) {
    assert.ok(points.every((p) => Number.isFinite(p.x + p.y + p.z)) && Math.max(...index) < points.length)
    if (uv) assert.ok(uv.length === 2 * points.length && uv.every(Number.isFinite))
  }
  // The trees around it are whole, and none grows into the wall.
  for (const name of ['tower trees', 'tower birch']) {
    const { position } = scene.getObjectByName(name).geometry.attributes
    assert.ok(position.count > 400 && position.array.every(Number.isFinite), name)
    for (let i = 0; i < position.count; i++) {
      // The ground is lower here than in the town.
      const wall = position.getY(i) - 30 + tower.foot > tower.shaft - .5 ? tower.tankRadius : tower.shaftRadius
      assert.ok(Math.hypot(position.getX(i) - tower.x, position.getZ(i) - tower.z) > wall + .05, `${name} ${i}`)
    }
  }
  const top = Math.max(...made.bricks.flatMap(({ points }) => points.map((p) => p.y)))
  assert.ok(Math.abs(top - tower.tank) < .01)
  // Aim at each side from outside to the axis.
  const mesh = (list) => { const v = []; for (const { points, index } of list) for (const i of index) v.push(points[i].x, points[i].y, points[i].z); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })) }
  const shell = mesh([...made.bricks, ...made.innerWall]), front = Math.atan2(tower.facing[1], tower.facing[0])
  const openings = (y) => Array.from({ length: 24 }, (_, i) => {
    const a = front + i * Math.PI / 12, dir = new T.Vector3(-Math.cos(a), 0, -Math.sin(a))
    return new T.Raycaster(new T.Vector3(tower.x + 5 * Math.cos(a), y, tower.z + 5 * Math.sin(a)), dir, 0, 4.5).intersectObject(shell).length ? [] : [i]
  }).flat()
  assert.deepEqual(openings(tower.tank - 1), [], 'the small windows lie between these lines')
  assert.deepEqual(openings(tower.foot + 1.6), [0], 'one doorway')
  assert.deepEqual(openings(40.5), [0, 6, 12, 18], 'four windows')
  assert.deepEqual(openings(42.5), [])
  const small = Array.from({ length: 8 }, (_, k) => front + (k + .5) * Math.PI / 4).filter((a) =>
    !new T.Raycaster(new T.Vector3(tower.x + 5 * Math.cos(a), tower.tank - 1, tower.z + 5 * Math.sin(a)), new T.Vector3(-Math.cos(a), 0, -Math.sin(a)), 0, 4.5).intersectObject(shell).length)
  assert.equal(small.length, 8)
  // The visible bottom of the open pail sits just above the ash. The foot sinks into it.
  const fittings = mesh(solid.list), [px, pz] = iron(.4, 1.46)
  const down = ([x, z], y) => new T.Raycaster(V(x, y + .5, z), V(0, -1, 0), 0, 1)
  const intoPail = down([px, pz], towerFloor(px, pz)), ash = intoPail.intersectObject(mesh(made.ash))[0].point.y
  const bottom = intoPail.intersectObject(fittings)
  assert.ok(bottom[0].point.y > ash && bottom[0].point.y < ash + .025 && bottom.at(-1).point.y <= ash)
  // A board with a rafter underneath, and a section where the roof has fallen away.
  const eaves = (deg) => down(round(3.4, deg), tower.tank).intersectObject(fittings)
  assert.ok(eaves(138.75).some(({ point }) => point.y < tower.tank - .15))
  assert.equal(eaves(-28).length, 0)
  // The picture is spread over the wall without a jump, and covers it from jamb to jamb.
  for (const { points, uv } of made.innerWall) for (let i = 0; i < 4; i++) {
    const p = points[i], q = points[(i + 1) % 4], along = Math.hypot(p.x - q.x, p.z - q.z) * 100 / (2 * reach), across = Math.abs(uv[2 * i] - uv[2 * ((i + 1) % 4)])
    assert.ok(across < 1.02 * along + .001 && uv[2 * i] > -.001 && uv[2 * i] < 1.001)
  }
  assert.ok(plants.meadow.length > 4000 && plants.meadow.length % 4 === 0 && plants.straw.length > 2000 && plants.straw.length % 4 === 0)
  assert.ok(stones.every((s) => s.every(Number.isFinite)))
})

test('the paint inside the tower fits the wall', (t) => {
  assert.ok(marks.length > 200)
  for (const { kind, width, strokes } of marks) {
    assert.ok('slcpe'.includes(kind) && width >= 0)
    for (const line of strokes) for (const [x, y] of line) assert.ok(Number.isFinite(x + y) && Math.abs(x) <= reach && y > -5 && y <= tall + 5, [kind, x, y])
  }
  // The painter only calls things a canvas has, and stops often enough to keep the walk smooth.
  const calls = {}, c = new Proxy({ canvas: {} }, { get: (t, k) => k in t ? t[k] : (...a) => { calls[k] = (calls[k] ?? 0) + 1; for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), k) }, set: (t, k, v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), k); return true } })
  // The bricks behind the torn plaster are laid on a spare sheet.
  globalThis.OffscreenCanvas = class { getContext() { return c } }
  t.after(() => { delete globalThis.OffscreenCanvas })
  let pauses = 0
  for (const _ of innerWall(c, 3584, 1080)) pauses++
  assert.ok(pauses > 25 && calls.stroke > 400 && calls.save === calls.restore, JSON.stringify([pauses, calls]))
})

test('one can walk into the tower, but not through its wall', () => {
  const raw = survey(); gradeTower(raw)
  const H = sampler(raw), [x, z] = inTower(0, -6), s = { mode: 'walk', season: 0, x, z, yaw: 0, pitch: 0 }, p = walker(town, s, true, (x, z) => towerFloor(x, z) ?? H(x, z), H)
  const go = ([a, b], seconds = 6) => {
    for (let t = 0; t < seconds && Math.hypot(s.x - a, s.z - b) > .2; t += .05) { s.yaw = Math.atan2(s.x - a, s.z - b); p.step(.05, 0, -1, false) }
    return Math.hypot(s.x - a, s.z - b) <= .2
  }
  p.reset()
  assert.ok(go(inTower(0, 2.8)), 'through the doorway to the middle')
  assert.equal(shopAt(s.x, s.z), oldTower)
  assert.ok(indoors(s.x, s.z) && flooring(s) === oldTower.underfoot)
  const heard = (x, z) => natureMap(town)({ x, z, yaw: 0, season: 1, timeOfDay: 'morning', weather: 'clear', mode: 'walk' })
  const inside = heard(s.x, s.z), out = heard(...inTower(0, -3))
  assert.ok(inside.birds > .4 * out.birds && inside.birds < out.birds && out.birds > 0, 'birds are heard through the open windows')
  assert.ok(Math.abs(p.surface?.(s.x, s.z) - tower.floor) < .2 || p.surface === undefined)
  for (const [a, d] of [[1.6, 2.8], [-1.6, 2.8], [0, 4.4]]) { assert.ok(go(inTower(a, d)), [a, d]); go(inTower(a * 4, 2.8 + (d - 2.8) * 4), 2); assert.ok(shopAt(s.x, s.z), 'the wall holds'); assert.ok(go(inTower(0, 2.8))) }
  assert.ok(go(inTower(0, -4)) && !shopAt(s.x, s.z), 'and out again')
  for (const at of [inTower(3.5, 1), inTower(-3.5, 1)]) { assert.ok(!p.start(...at).error); assert.ok(!oldTower.blocked(...at)) }
  assert.ok(oldTower.ceiling(tower.x, tower.z) === tower.ceiling && oldTower.ceiling(...inTower(0, .3)) === tower.door.head && oldTower.over(tower.tank) && !oldTower.over(tower.floor))
})

test('the whole street, the footpath, the lot and the way up to the tower can be walked', () => {
  const raw = survey(); gradeTower(raw)
  const ground = sampler(raw), H = (x, z) => towerFloor(x, z) ?? ground(x, z), ahead = (d, side = 0) => [tower.x + tower.facing[0] * d - tower.facing[1] * side, tower.z + tower.facing[1] * d + tower.facing[0] * side]
  for (const route of [
    [...[4, 40, 80, 109].map((s) => [s, footpath.off]), ...gravelPath, ...wornPath, [262, 1]].map(([s, off]) => spot(s, off)),
    [spot(262, 1), spot(138, 0), spot(138, -9)],
    [spot(40, 0), spot(6, 0), spot(7, -8.4), [1059.4, -407], [1071, -427], ahead(12), ahead(5.2), ahead(3.2), ahead(0)],
  ]) {
    const [x, z] = route[0], s = { mode: 'walk', season: 0, x, z, yaw: 0, pitch: 0 }, p = walker(town, s, true, H)
    p.reset()
    for (const [x, z] of route.slice(1)) {
      for (let i = 0; i < 1200 && Math.hypot(s.x - x, s.z - z) > .5; i++) {
        s.yaw = Math.atan2(s.x - x, s.z - z)
        p.step(.05, 0, -1, true)
      }
      assert.ok(Math.hypot(s.x - x, s.z - z) <= .5, `stopped at ${along(s.x, s.z)} before ${along(x, z)}`)
    }
  }
  const p = walker(town, {}, true, H)
  assert.deepEqual(p.start(tower.x, tower.z), { x: tower.x, z: tower.z }, 'a link can lead inside the tower')
})
