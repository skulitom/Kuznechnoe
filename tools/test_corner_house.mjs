import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { cornerHouse } from '../src/cornerHouse.js'
import { lot } from '../src/stationYard.js'

const noop = () => {}
const ends = [], stairs = [], windows = []
const frame = (x, y, z, a) => {
  const c = Math.cos(a), s = Math.sin(a)
  const local = (u, v, w) => new T.Vector3(x + c * u - s * w, y + v, z + s * u + c * w)
  const parts = []
  const box = (u, v, w, length, height, depth) => {
    const corners = []
    for (const du of [-length / 2, length / 2]) for (const dw of [-depth / 2, depth / 2])
      corners.push(local(u + du, v, w + dw).sub(new T.Vector3(lot.x, 10.64, lot.z)).applyAxisAngle(new T.Vector3(0, 1, 0), lot.angle))
    parts.push({ corners, height })
  }
  ends.push({ a, parts })
  return { local, box }
}
class Batch {
  face() {}
  finish() {}
}
cornerHouse({ frame, H: () => 10.2, rod: noop, tops: new Batch(), contacts: new Batch(), glazing: new Batch(),
  steps: { add: (...step) => stairs.push(step) }, atlas: { uv: n => windows.push(n) }, assets: { eastwork: {}, concrete_wall_004: {} }, surface: noop,
  Batch, east: { surface: noop } })

test('both boarded entrances sit behind the walking line, with just the south leaf ajar', () => {
  const leaves = ends.filter(({ parts }) => parts.some(({ height }) => height > 2) && parts.every(({ height }) => height < 2.2))
  assert.equal(leaves.length, 2)
  assert.equal(stairs.filter(([, , , , y]) => y === 10.64).length, 2)
  assert.ok(!windows.includes(20))
  for (const { a, parts } of leaves) {
    const corners = parts.flatMap(p => p.corners)
    const centre = corners[0].x < 0 ? -4.85 : 4.85
    assert.equal(a < lot.angle, centre < 0)
    for (const { x, z } of corners) {
      assert.ok(Math.abs(x - centre) < .66)
      assert.ok(z > lot.depth && z < lot.depth + .33)
    }
  }
})

test('the open vent sash faces the south yard and stays in the upper storey', () => {
  const sash = ends.filter(({ a }) => a > lot.angle && a < lot.angle + Math.PI / 2)
  assert.equal(sash.length, 1)
  const points = sash[0].parts.flatMap(p => p.corners)
  assert.ok(points.some(p => p.x < -lot.half - .4))
  assert.ok(points.every(p => p.y > 3.95 && p.y < 5.65 && p.z > 2 && p.z < 3.24))
})
