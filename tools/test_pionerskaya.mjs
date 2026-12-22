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
import { gradeTower, lotMeadow, lotTrees, tower, towerId, byTower } from '../src/waterTowerPlan.js'
import { waterTower } from '../src/waterTower.js'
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
  const strips = [], kit = { roads: 'roads', asphalt: 'asphalt', footway: 'footway', strip: (...a) => strips.push(a) }
  assert.equal(pionerskayaRoad(route, 'Другая улица', roadWidth, kit), false)
  assert.equal(pionerskayaRoad(route, pionerskaya, roadWidth, kit), true)
  assert.ok(strips.some(([batch, , w]) => batch === 'asphalt' && w === roadWidth))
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

test('the water tower stands on its mapped ring, five metres up the rock behind it', () => {
  const ring = town.buildings.find(([id]) => id === towerId)[1]
  for (const [x, z] of ring) assert.ok(Math.abs(Math.hypot(x - tower.x, z - tower.z) - tower.tankRadius) < .5, [x, z])
  const raw = survey(), before = raw.slice()
  gradeTower(raw)
  const H = sampler(raw), old = sampler(before), ahead = (d) => [tower.x + tower.facing[0] * d, tower.z + tower.facing[1] * d]
  assert.ok(raw.every((h, i) => h <= before[i]), 'the ground is only cut away')
  assert.ok(raw.reduce((n, h, i) => n + (h !== before[i]), 0) < 45)
  assert.ok(H(...ahead(5)) < tower.foot + .8 && H(...ahead(-6)) > tower.foot + 4, [H(...ahead(5)), H(...ahead(-6))])
  assert.equal(H(tower.x + 30, tower.z), old(tower.x + 30, tower.z))
  assert.ok(byTower(...ahead(4)) && !byTower(...ahead(-12)))
  // The line of sight from the lot stays free of surveyed crowns.
  for (let d = 8; d < 62; d += 3) { const t = d / 71.4; assert.ok(lotMeadow(1049.35 + (tower.x - 1049.35) * t, -394.57 + (tower.z + 394.57) * t), d) }
})

test('the brick shell is closed, and its windows go right through', () => {
  const faces = { brick: [], solid: [] }, plants = { trees: [], shrubs: [], meadow: [] }
  const batch = (list) => ({ face: (points, colour, uv, index = [0, 1, 2, 0, 2, 3]) => list.push({ points, uv, index }) })
  waterTower({ V: (x, y, z) => new T.Vector3(x, y, z), solid: batch(faces.solid), brick: batch(faces.brick), petals: batch([]), boulder() {}, plants, roadLookup: { blocked: () => false }, H: () => 30 })
  for (const { points, uv, index } of [...faces.brick, ...faces.solid]) {
    assert.ok(points.every((p) => Number.isFinite(p.x + p.y + p.z)) && Math.max(...index) < points.length)
    if (uv) assert.equal(uv.length, 2 * points.length)
  }
  const top = Math.max(...faces.brick.flatMap(({ points }) => points.map((p) => p.y)))
  assert.ok(Math.abs(top - tower.tank) < .01)
  // Aim at each side of the tank at window height, from outside to the axis.
  const y = tower.tank - 1, mesh = (list) => { const v = []; for (const { points, index } of list) for (const i of index) v.push(points[i].x, points[i].y, points[i].z); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })) }
  const shell = mesh(faces.brick), front = Math.atan2(tower.facing[1], tower.facing[0])
  const open = Array.from({ length: 24 }, (_, i) => {
    const a = front + (i + 1) * Math.PI / 12, dir = new T.Vector3(-Math.cos(a), 0, -Math.sin(a))
    return !new T.Raycaster(new T.Vector3(tower.x + 5 * Math.cos(a), y, tower.z + 5 * Math.sin(a)), dir, 0, 4.5).intersectObject(shell).length
  })
  assert.deepEqual(open.flatMap((o, i) => o ? [i] : []), [1, 4, 7, 10, 13, 16, 19, 22])
  assert.ok(plants.meadow.length > 4000 && plants.meadow.length % 4 === 0)
})

test('the whole street, the footpath, the lot and the way up to the tower can be walked', () => {
  const raw = survey(); gradeTower(raw)
  const H = sampler(raw), ahead = (d, side = 0) => [tower.x + tower.facing[0] * d - tower.facing[1] * side, tower.z + tower.facing[1] * d + tower.facing[0] * side]
  for (const route of [
    [...[4, 40, 80, 109].map((s) => [s, footpath.off]), ...gravelPath, ...wornPath, [262, 1]].map(([s, off]) => spot(s, off)),
    [spot(262, 1), spot(138, 0), spot(138, -9)],
    [spot(40, 0), spot(6, 0), spot(7, -8.4), [1059.4, -407], [1071, -427], ahead(12), ahead(5.2)],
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
  assert.ok(p.start(tower.x, tower.z).error || Math.hypot(p.start(tower.x, tower.z).x - tower.x, p.start(tower.x, tower.z).z - tower.z) > 2, 'nobody starts inside the tower')
})
