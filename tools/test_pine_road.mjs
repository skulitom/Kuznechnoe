import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readHeights, readTown } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { roadLampSites } from '../src/lampPosts.js'
import { places } from '../src/places.js'
import {
  alongside, beside, emptyOpenings, gabions, gradePineRoad, growth, hall, hallBack, hallDoor, hallId, hallWindows, lane, layby,
  onPineRoad, parking, parkingAngle, path, pineRoad, rail, wings,
} from '../src/pineRoadPlan.js'
import { traceStrand } from '../src/strandPlay.js'
import { gradeTsentralnaya } from '../src/tsentralnayaPlan.js'
import { walker } from '../src/walk.js'

const town = readTown()
const raw = readHeights()
gradeTsentralnaya(raw)
const source = raw.slice()
gradePineRoad(raw)
const H = sampler(raw), before = sampler(source)
const road = pineRoad(town.roads)
const { trees, bushes } = growth(town)

function follow(points) {
  const s = { x: points[0][0], z: points[0][1], yaw: 0 }, player = walker(town, s, true, H, H)
  assert.deepEqual(player.start(s.x, s.z, 0), { x: s.x, z: s.z })
  let last = player.surface(s.x, s.z)
  for (const [x, z] of points.slice(1)) {
    for (let i = 0; i < 1400 && Math.hypot(x - s.x, z - s.z) > 0.2; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      player.step(0.04, 0, -1, false)
      const level = player.surface(s.x, s.z)
      assert.ok(Math.abs(level - last) < 0.25, `step of ${level - last} at ${s.x},${s.z}`)
      last = level
    }
    assert.ok(Math.hypot(x - s.x, z - s.z) < 0.21, `stopped at ${s.x},${s.z} on the way to ${x},${z}`)
  }
}

test('No. 10 keeps its mapped outline', () => {
  const [, ring] = town.buildings.find(([id]) => id === hallId)
  for (const [x, z] of ring) {
    const [u, w] = hall.from(x, z)
    const edge = Math.min(Math.abs(u), Math.abs(u - hall.length), Math.abs(w), Math.abs(w + hall.depth))
    assert.ok(edge < 0.45 && u > -0.45 && u < hall.length + 0.45 && w > -hall.depth - 0.45 && w < 0.45, `${u},${w}`)
    const [X, Z] = hall.at(u, w)
    assert.ok(Math.hypot(X - x, Z - z) < 1e-3)
  }
})

test('openings fit the walls and never overlap', () => {
  for (const [holes, length, top] of [[[...hallWindows, hallDoor], hall.length, hall.eaves - 0.6], [hallBack, hall.length, hall.eaves - 0.6],
    ...wings.map(({ length, eaves }) => [emptyOpenings(length), length, eaves - 0.5])])
    for (const [i, [l, r, lo, hi]] of holes.entries()) {
      assert.ok(l > 0.8 && r < length - 0.8 && r > l && hi > lo && hi < top, `${l}..${r} ${lo}..${hi}`)
      for (const [L, R, LO, HI] of holes.slice(i + 1)) assert.ok(R < l - 0.3 || L > r + 0.3 || LO > hi + 0.3 || HI < lo - 0.3, `${l} ${L}`)
      // One column of the wall holds openings of a single width.
      for (const [L, R] of holes) assert.ok(L >= r || R <= l || L === l && R === r)
    }
})

test('the ground covers the foundations and stays below the windows', () => {
  for (const [place, low] of [[hall, -0.6], ...wings.map(place => [place, -1.1])])
    for (const [u, w, U, W] of [[0, 0, place.length, 0], [place.length, 0, place.length, -place.depth], [place.length, -place.depth, 0, -place.depth], [0, -place.depth, 0, 0]])
      for (let t = 0; t <= 1; t += 0.05) {
        const [x, z] = place.at(u + (U - u) * t, w + (W - w) * t), level = H(x, z) - place.base
        assert.ok(level < 0.4 && level > low, `${level} at ${x},${z}`)
      }
})

test('grading leaves the road alone and lays the ground before the crates flat', () => {
  const n = Math.sqrt(raw.length)
  for (let k = 0; k < raw.length; k++) {
    if (raw[k] === source[k]) continue
    const x = (k % n) * 4 - 2800, z = Math.floor(k / n) * 4 - 2800
    assert.ok(x > -48 && x < 88 && z > -112 && z < 16, `${x},${z}`)
    assert.ok(Math.abs(raw[k] - source[k]) < 330, `${(raw[k] - source[k]) / 100} m at ${x},${z}`)
  }
  for (let d = 800; d < 1190; d += 2) {
    const [x, z] = road.at(d), [X, Z] = road.at(d + 4)
    assert.ok(Math.abs(H(x, z) - before(x, z)) < 0.12, `${H(x, z) - before(x, z)} at ${d}`)
    if (d > 900) assert.ok(Math.abs(H(X, Z) - H(x, z)) < 0.25, `${d}`)
  }
  for (let s = 9; s < 43; s += 2)
    for (let o = -11.6; o < -4; o += 1) assert.ok(Math.abs(H(...beside(s, o)) - H(...beside(s, -3))) < 0.4, `${H(...beside(s, o)) - H(...beside(s, -3))} at ${s},${o}`)
})

test('trees and bushes keep off the road, the lanes and the walls', () => {
  assert.ok(trees.length > 180 && trees.length < 420, `${trees.length}`)
  assert.ok(bushes.length > 150 && bushes.length < 420, `${bushes.length}`)
  assert.deepEqual(growth(town), { trees, bushes })
  for (const [x, z] of [...trees, ...bushes]) {
    assert.equal(onPineRoad(x, z, 0.3), false, `${x},${z}`)
    for (const [line, width] of town.roads)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1], du = line[i][0] - a, dw = line[i][1] - b
        const t = Math.min(1, Math.max(0, ((x - a) * du + (z - b) * dw) / (du * du + dw * dw || 1)))
        assert.ok(Math.hypot(x - a - t * du, z - b - t * dw) > width / 2 + 0.5, `${x},${z} stands in the road from ${line[0]}`)
      }
  }
  for (const [x, z] of [...roadLampSites(town.roads), parking]) assert.ok(trees.every(([a, b]) => Math.hypot(a - x, b - z) > 0.8), `${x},${z}`)
})

test('visitors can walk the road, the lane by No. 10 and the path to the garages', () => {
  follow([1186, 1156, 1117, 1081, 1041, 1002, 953, 905, 866, 810].map(d => road.at(d)))
  follow([beside(24, 0), ...lane.slice(1, 3), [35.2, -54.1], ...path.slice(1)])
  follow([beside(24, 0), beside(24, -9)])
  follow([hall.at(6.5, 9), hall.at(6.5, 0.7)])
})

test('walls and crates are solid', () => {
  const player = walker(town, {}, true, H, H)
  for (const place of [hall, ...wings]) assert.ok(player.start(...place.at(place.length / 2, -place.depth / 2), 0).error)
  assert.ok(!player.start(...wings[0].at(16, -10), 0).error, 'courtyard')
  const [[x, z], [X, Z]] = gabions.slice(1)
  assert.ok(player.start((x + X) / 2, (z + Z) / 2, 0).error)
  assert.ok(rail.offset > 7.5 / 2 && Math.abs(layby.offset) - layby.width / 2 < 3.2)
  assert.ok(alongside(...beside(12, -7)).every((v, i) => Math.abs(v - [12, -7][i]) < 0.01))
})

test('a cast stops at the parking sign and the sloping sheet above the entrance', () => {
  const { snowBlocked, nearPanel } = walker(town, {}, true, H, H)
  const c = Math.cos(parkingAngle), s = Math.sin(parkingAngle)
  const bySign = (u, w) => ({
    x: parking[0] + u * c - w * s, z: parking[1] + u * s + w * c, y: H(...parking) + 2.35,
  })
  // Cross the sign off-centre, clear of the supporting pole, then miss the edge.
  for (const u of [-.64, -.21, .21, .64]) {
    const ray = traceStrand(bySign(u, 1.09), bySign(u, -.4), snowBlocked, false, nearPanel)
    assert.equal(!!ray.wall, Math.abs(u) < .32)
  }
  const [x, z] = hall.at(6.3, .91), from = { x, z, y: hall.base + 1.8 }
  for (const arc of [false, true]) {
    const hit = traceStrand(from, { x: x + .12, z, y: from.y + (arc ? 0 : 1.99) }, snowBlocked, arc, nearPanel)
    assert.ok(hit.wall && hit.to.y > hall.base + 2.7 && hit.to.y < hall.base + 2.9)
  }
})

test('both viewpoints stand in the open and face a building', () => {
  const place = places.find(({ id }) => id === 'pine-road')
  const player = walker(town, {}, true, H, H)
  for (const [{ walk, heading }, seen] of [[place, hall], [place.otherWalk, wings[0]]]) {
    assert.deepEqual(player.start(...walk, 0), { x: walk[0], z: walk[1] })
    const turns = [0, 1].map(t => {
      const [x, z] = seen.at(t * seen.length, -seen.depth / 2)
      return (Math.atan2(x - walk[0], walk[1] - z) * 180 / Math.PI - heading + 540) % 360 - 180
    })
    assert.ok(turns.some(turn => Math.abs(turn) < 30), `${turns}`)
  }
})
