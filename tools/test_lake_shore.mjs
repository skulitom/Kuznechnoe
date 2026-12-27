import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { batchesFor } from '../src/townBatch.js'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/paving.js'
import { outcropSurface } from '../src/outcrop.js'
import { detailObstacles, iceHole, pitLogs, sandpit, sandpitView } from '../src/beachDetails.js'
import { bankDistance, farthest } from '../src/lakeBed.js'
import { places } from '../src/places.js'
import {
  lakeLevel, okunovka, shoreBlocks, shoreClearing, shoreLookout, shorePines, shoreRock, shoreSites,
} from '../src/shoreRockPlan.js'
import { shoreWander } from '../src/shoreline.js'
import { walker } from '../src/walk.js'

const raw = JSON.parse(readFileSync('public/geo/town.json', 'utf8'))
const town = eastMap(structuredClone(raw))
const file = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(file.buffer, file.byteOffset, file.length / 2))
const rock = shoreRock(town.lakes)
const surfaces = shoreSites(H, town.lakes).map((site) => outcropSurface(site, H))
const floor = (x, z) => surfaces.reduce((y, { level }) => level(x, z, y), H(x, z))

test('the lake is found by its level and only its own south shore turns to rock', () => {
  const [level, ring] = okunovka(town.lakes)
  assert.equal(level, lakeLevel)
  assert.ok(ring.length > 40)
  assert.equal(okunovka([]), undefined)
  assert.equal(shoreRock([]), null)
  assert.deepEqual(shoreSites(H, []), [])
  assert.deepEqual(shoreBlocks([]), [])
  // The beach on the other side stays sand.
  assert.ok(rock.bare(-822, -1530) < 0 && !shoreClearing(rock, -822, -1530))
  assert.equal(floor(-822, -1530), H(-822, -1530))
})

test('granite rises out of the water in steps, with no wall above the photos and no holes', () => {
  let rise = 0, steepest = 0, bare = 0
  for (let x = -836; x < -738; x += 0.9)
    for (let z = -1296; z < -1262; z += 0.9) {
      const y = floor(x, z)
      assert.ok(Number.isFinite(y))
      if (rock.bare(x, z) < 0.6) continue
      bare++
      rise = Math.max(rise, y - lakeLevel)
      steepest = Math.max(steepest, Math.abs(floor(x + 0.3, z) - y), Math.abs(floor(x, z + 0.3) - y))
      // Everything standing on dry land hides the soil.
      if (rock.shore(x, z) > 1.6 && rock.bare(x, z) > 2.2) assert.ok(y > H(x, z) - 0.05, `${x}, ${z}: ${y - H(x, z)}`)
    }
  assert.ok(bare > 500, String(bare))
  assert.ok(rise > 4 && rise < 11, String(rise))
  assert.ok(steepest > 0.4 && steepest < 3.2, String(steepest))
})

test('the cape is low, bare and dips under the water at its tip', () => {
  assert.ok(floor(-824, -1290) > lakeLevel + 0.8)
  assert.ok(floor(-824, -1299.5) < lakeLevel + 0.1)
})

test('the lookout on the granite is open, reachable from the wood and looks over the lake', () => {
  const beach = places.find(({ id }) => id === 'beach'), { walk, heading } = beach.otherWalk
  assert.deepEqual(walk, shoreLookout)
  assert.ok(beach.photos.every((name) => existsSync(`public/photos/${name}.jpg`)), beach.photos.join())
  const s = { mode: 'walk', pitch: 0, season: 1 }, p = walker(town, s, true, floor, H)
  assert.ok(!p.start(...walk, heading).error)
  // No trunk within arm's reach, and the lake is straight ahead.
  assert.ok(shorePines.every(([x, z]) => Math.hypot(x - walk[0], z - walk[1]) > 1.5))
  const a = (heading * Math.PI) / 180
  assert.ok(rock.shore(walk[0] + 16 * Math.sin(a), walk[1] - 16 * Math.cos(a)) < 0)
  Object.assign(s, { x: walk[0], z: walk[1], yaw: Math.PI })
  p.reset()
  for (let i = 0; i < 60; i++) p.step(0.1, 0, -1, false)
  assert.ok(Math.hypot(s.x - walk[0], s.z - walk[1]) > 4, 'stuck on the rock')
})

test('pines stand on the rock, and blocks lie at its foot', () => {
  for (const [x, z] of shorePines) {
    assert.ok(rock.bare(x, z) > -1 && rock.shore(x, z) > 0, `${x}, ${z}`)
    assert.ok(shoreClearing(rock, x, z))
  }
  const blocks = shoreBlocks(town.lakes)
  assert.ok(blocks.length > 40 && blocks.length <= 84)
  assert.deepEqual(blocks, shoreBlocks(town.lakes))
  for (const { x, z, r, deep } of blocks) assert.ok(r > 0.1 && r < 1.6 && deep > 0.6 && rock.shore(x, z) < 3, `${x}, ${z}`)
})

test('the bed gets deeper away from the bank and spits stay within a metre of the map', () => {
  const [, ring] = okunovka(town.lakes), near = bankDistance(ring)
  assert.ok(near.every((d) => d >= 0 && d <= farthest))
  assert.ok(near.some((d) => d === farthest) && near.some((d) => d < 1))
  for (let i = 0; i < 4000; i++) {
    const v = shoreWander(-1050 + i * 0.11, -1540 + i * 0.07)
    assert.ok(v >= 0 && v < 1.04)
  }
})

test('the sandpit has two ways in, and the ice hole lies well out from the bank', () => {
  const s = { mode: 'walk', pitch: 0, season: 1 }, p = walker(town, s, true, H, H)
  const [x, z] = sandpit.at
  assert.ok(!p.start(x - 0.6, z + 0.6, 0).error, 'no room inside')
  // Walk round the ring and count the openings.
  const open = Array.from({ length: 180 }, (_, i) => {
    const a = (i / 90) * Math.PI
    return !p.start(x + sandpit.reach * Math.cos(a), z + sandpit.reach * Math.sin(a), 0).error
  })
  assert.equal(open.filter((o, i) => o && !open[(i + 179) % 180]).length, 2)
  assert.ok(pitLogs.every(({ h, r }) => h > 0.2 && h < 0.4 && r > 0.09 && r < 0.14))
  const [, ring] = okunovka(town.lakes)
  assert.ok(Math.min(...ring.map(([a, b]) => Math.hypot(a - iceHole.at[0], b - iceHole.at[1]))) > 8)
  const seen = []
  detailObstacles((at, angle, w, d, h, winter) => seen.push(winter))
  assert.deepEqual([seen.filter(Boolean).length, seen.length], [1, pitLogs.length + 2])
})

test('the logs meet the sand and the shade closes over the post, from above and below', () => {
  const group = new T.Group()
  sandpitView(group, H, batchesFor(H), () => {})
  assert.equal(group.children.length, 1)
  const [mesh] = group.children
  const look = (point, direction) =>
    new T.Raycaster(new T.Vector3(...point), new T.Vector3(...direction)).intersectObject(mesh)[0]
  for (const { x, z, h, r } of pitLogs) {
    const y = H(x, z)
    const cut = look([x + 0.01, y + 1, z], [0, -1, 0])
    assert.ok(cut.face.normal.y > 0.99 && Math.abs(cut.point.y - y - h) < 0.001)
    const side = look([x + r + 0.04, y + 0.01, z], [-1, 0, 0])
    assert.ok(side.face.normal.x > 0.9 && Math.abs(side.distance - 0.04) < 0.01)
  }
  const [x, z] = sandpit.pole, y = H(x, z) + sandpit.height
  for (const r of [0.026, 0.065, 0.3, 0.9, sandpit.shade - 0.04]) {
    const u = x + r * Math.cos(0.32), v = z + r * Math.sin(0.32)
    const top = look([u, y + 1, v], [0, -1, 0])
    assert.ok(top.point.y > y - 0.1 && top.face.normal.y > 0.9)
    if (r < 0.06) continue // inside the post
    const lining = look([u, y - 0.25, v], [0, 1, 0])
    assert.ok(lining.point.y < top.point.y && lining.face.normal.y < -0.9)
  }
})
