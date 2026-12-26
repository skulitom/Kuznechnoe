import assert from 'node:assert/strict'
import test from 'node:test'
import { bendRoad, kerbs } from '../src/bendRoad.js'
import { bendLength, platformEnd, shoulderEdge } from '../src/bendRoadPlan.js'
import { sampler } from '../src/paving.js'
import { readHeights, readTown } from './townData.mjs'

const scene = [], H = sampler(readHeights())
class Batch {
  vertices = []
  index = []
  uv = []
  colours = []
  face(points, tint, uv) { this.vertices.push(...points.flat()); this.uv.push(...uv) }
  finish(scene) {
    const mesh = { batch: this, material: { userData: {} } }
    scene.push(mesh)
    return mesh
  }
}
bendRoad({ scene, H, Batch, assets: {}, asphalt: {}, season: {}, surface: () => null })
const points = (name) => {
  const { vertices, uv, colours } = scene.find(mesh => mesh.name === 'station bend ' + name).batch
  return Array.from({ length: vertices.length / 3 }, (_, i) => ({
    x: vertices[3 * i], y: vertices[3 * i + 1], z: vertices[3 * i + 2],
    u: uv[2 * i], v: uv[2 * i + 1], r: colours[3 * i],
  }))
}

test('road and wear meshes meet both kerbs from the first sample to the last', () => {
  for (const { batch, name } of scene) {
    assert.ok(batch.vertices.length && batch.vertices.every(Number.isFinite), name)
    assert.ok(batch.uv.every(Number.isFinite), name)
  }
  const [a, b] = kerbs(0), [c, d] = kerbs(bendLength)
  assert.ok(Math.abs(a + 3.73) < .05 && Math.abs(b - 3.64) < .05)
  assert.ok(Math.abs(c + 3.8) < .05 && Math.abs(d - 7.42) < .05)
  const joint = points('road').filter(p => p.r === 1 && Math.abs(p.u - platformEnd) < 1e-6)
  for (const v of [kerbs(platformEnd)[1] + .06, shoulderEdge(platformEnd) + .5])
    assert.ok(joint.some(p => Math.abs(p.v - v) < 1e-6))
})

test('the outside faces of the white edging extend down to earth on both sides', () => {
  const stones = points('kerbs')
  for (const [x, z, dx, dz, outward] of [[788, 766.1, 6.6, .32, 1], [789.5, 751.1, 7.9, -.24, -1]]) {
    const face = stones.filter(p => p.x > x + .1 && p.x < x + dx - .1 && (p.z - z - (p.x - x) * dz / dx) * outward > .035)
    assert.ok(face.length > 6)
    assert.ok(face.some(p => p.y < H(p.x, p.z)))
    assert.ok(face.some(p => p.y > H(p.x, p.z) + .2))
  }
})

test('a single line of wear follows the mapped rest house path onto the platform', () => {
  const [[[x, z], [a, b]]] = readTown().roads.find(([[[x, z]]]) => x === 801.1 && z === 764.7)
  const dx = a - x, dz = b - z
  for (const [part, red] of [['pavement', 1], ['earth', 0]]) {
    const walk = points(part).filter(p => p.r === red && p.z > 763 && p.x > 798)
    assert.ok(walk.some(p => p.v < 0) && walk.some(p => p.v > 0))
    for (const p of walk) {
      const offset = ((p.x - x) * dz - (p.z - z) * dx) / Math.hypot(dx, dz)
      assert.ok(Math.abs(p.v - offset) < 1e-6)
      assert.ok(p.u >= 0 && p.u <= 1)
    }
  }
})
