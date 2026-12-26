import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { pathLift } from '../src/footpaths.js'
import { novostroyekRoad, novostroyekVerges } from '../src/novostroyekRoad.js'
import { brokenLines, road, sandLots, shoulders, streetName } from '../src/novostroyekRoadPlan.js'
import { inside } from '../src/pavedGround.js'
import { sampler } from '../src/paving.js'
import { footRails } from '../src/railFootpath.js'
import { readHeights, readTown } from './townData.mjs'

const data = readTown(), H = sampler(readHeights())
const { beds, floor } = footRails(data, H)

test('the high bank settles onto the shed path before its last row of stones', () => {
  const [[, , from, to]] = data.roads.find(([line]) => line[0][0] === 366 && line.at(-1)[0] === 298.6)
  const offset = (d) => {
    const x = to[0] + d, z = to[1] + d * (from[1] - to[1]) / (from[0] - to[0])
    const h = H(x, z)
    return floor(x, z, h) - h
  }
  // Overlap the 34 mm trail coating, then blend through it without a step.
  let prev = offset(0)
  assert.ok(prev > .034 && prev < .08)
  for (let i = 1; i <= 40; i++) {
    const now = offset(i / 40)
    assert.ok(Math.abs(now - prev) < .01)
    prev = now
  }
  assert.ok(prev < .001)
})

test('granite chips rest on the rendered chords even at the sleeper lip', () => {
  let largest = 0
  for (const bed of beds) for (const { a } of bed.segments) {
    if (Math.abs(a.z + 111) > 25) continue
    for (let i = 1; i < bed.widths.length; i++) {
      const w = .5 * (bed.widths[i - 1] + bed.widths[i])
      if (Math.abs(w) > 2.25) continue
      const seat = bed.stoneSeat(a, w)
      for (let j = 0; j < 3; j++)
        assert.ok(Math.abs(seat[j] - .5 * (a.section[i - 1][j] + a.section[i][j])) < 1e-8)
      largest = Math.max(largest, Math.abs(bed.at(a, w)[1] - seat[1]))
    }
  }
  assert.ok(largest > .04)
})

const patches = []
const batch = () => ({
  vertices: [], colours: [], uv: [], index: [],
  outline(points, lift) { patches.push({ points, lift }) },
})
const [line, width] = data.roads.find(([path, , , name]) => name === streetName && path[0][0] === 1919.8)
novostroyekRoad(line, streetName, width, { H, strip() {}, roads: batch(), northRoad: batch() })

test('the one metre paint strokes keep their length and offset through bends', () => {
  const dashes = patches.filter(p => p.lift === .121)
  assert.ok(dashes.length > 150)
  for (const { points: [p, q, r, t] } of dashes) {
    const dx = (p[0] + q[0] - r[0] - t[0]) / 2, dz = (p[1] + q[1] - r[1] - t[1]) / 2
    const length = Math.hypot(dx, dz), s = p[3] * 6
    const [, off] = road.along((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    const run = brokenLines.find(([from, to, edge]) => s >= from - .001 && s < to && Math.abs(edge - off) < .03)
    assert.ok(run && Math.abs(length - run[4]) < .03, [s, off, length])
  }
})

test('the three walks beside No. 4 are visible above the sandy lots', () => {
  for (const [x, z] of [[1278.9, 46.85], [1297.45, 31.35], [1293.625, 64.35]]) {
    const cover = patches.filter(p => inside(p.points, x, z))
    assert.ok(cover.length && cover.every(p => p.lift < pathLift), [x, z])
  }
})

test('long straw stays outside the sandy shoulders, tapers and open yards', () => {
  const plants = { meadow: [], grass: [], trees: [], shrubs: [] }
  const V = (...p) => new Vector3(...p)
  novostroyekVerges({ data, H, V, frame: () => ({ box() {}, lamp() {}, local: V }), rod() {}, cable() {}, plants })
  for (const row of [plants.meadow, plants.grass]) {
    assert.ok(row.length > 3000)
    for (let i = 0; i < row.length; i += 4) {
      const x = row[i], z = row[i + 2], [s, off] = road.along(x, z)
      assert.ok(!sandLots.some(ring => inside(ring, x, z)))
      for (const [a, b, , edge] of shoulders) {
        if (s < a || s > b) continue
        assert.ok(Math.sign(off) * edge < Math.abs(off) - .15)
      }
      if (s > 96 && s < 104 && off > 0) assert.ok(off > 7.8 - (104 - s) / 4.5)
    }
  }
})
