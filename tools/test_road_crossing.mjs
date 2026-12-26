import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Vector3 } from 'three'
import { crossingFloor, levelCrossing, trackPosition } from '../src/levelCrossing.js'
import { sampler } from '../src/paving.js'

const read = name => readFileSync(new URL('../public/geo/' + name, import.meta.url))
const town = JSON.parse(read('town.json'))
const H = sampler(new Int16Array(read('height.bin').buffer))
const frame = (x, y, z, a) => ({
  local: (u, h, w) => new Vector3(x + Math.cos(a) * u - Math.sin(a) * w, y + h, z + Math.sin(a) * u + Math.cos(a) * w),
  box() {}, lamp() {},
})
const batch = () => ({
  vertices: [], uv: [], colours: [], index: [], patches: [],
  outline(points, lift, tint, ground) { this.patches.push({ points, lift, ground }) },
})
const roads = batch(), apron = batch(), asphalt = batch()
levelCrossing({
  data: { ...town, buildings: [] }, H, frame, rod() {}, cable() {}, asphalt, apron, roads, gravel: batch(),
  plants: { posts: [], shrubs: [] },
})

test('the four approach slopes meet the bedding without a vertical lip', () => {
  assert.equal(asphalt.patches.length, 6)
  for (let i = 0; i < asphalt.patches.length; i += 3) {
    const [left, bed, right] = asphalt.patches.slice(i, i + 3)
    for (const [j, ramp] of [[0, left], [2, right]]) {
      for (const [x, z] of bed.points.slice(j, j + 2))
        assert.ok(Math.abs(ramp.ground(x, z) - H(x, z) - bed.lift) < 1e-8)
    }
  }
  for (let i = 0; i < asphalt.vertices.length; i += 3) {
    const [x, y, z] = asphalt.vertices.slice(i, i + 3)
    assert.ok(y - H(x, z) > .09 && y - H(x, z) < .272)
  }
})

test('all ten rail heads match the incoming and outgoing mapped lines at both road edges', () => {
  const heads = roads.patches.filter(p => p.lift > .3)
  assert.equal(heads.length, 20)
  const edges = heads.map(({ points }) => {
    const [a, b, c, d] = points
    const midpoint = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const ends = [midpoint(a, d), midpoint(b, c)]
    return ends.find(p => Math.abs(trackPosition(...p)[1]) > 4.2)
  })
  for (const [x, z] of edges) {
    let gap = Infinity
    for (const [path, platform] of town.rails) {
      if (platform) continue
      for (let i = 1; i < path.length; i++) {
        const [a, b] = path[i - 1], dx = path[i][0] - a, dz = path[i][1] - b
        const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)
        if (t >= 0 && t <= 1) gap = Math.min(gap, Math.hypot(x - a - dx * t, z - b - dz * t))
      }
    }
    assert.ok(Math.abs(gap - .76) < 1e-6, [x, z, gap])
  }
})

test('three courses of four panels per track fit under the walker on both crossings', () => {
  assert.equal(apron.patches.length, 5 * 3 * 4)
  for (let i = 0; i < apron.vertices.length; i += 3) {
    const [x, y, z] = apron.vertices.slice(i, i + 3)
    assert.ok(Math.abs(crossingFloor(x, z, H(x, z)) - y) < .002, [x, z])
  }
})
