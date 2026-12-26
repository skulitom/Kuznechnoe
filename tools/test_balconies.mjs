import assert from 'node:assert/strict'
import test from 'node:test'
import { balconyDetails } from '../src/balconyDetails.js'

function rail(x, span) {
  const faces = [], boxes = []
  balconyDetails({
    u: 0, slab: 0, depth: 1, span,
    local: (u, y, z) => ({ x: x + u, y, z }),
    solid: { face: (points, colour) => faces.push({ points, colour }) },
    box: (...part) => boxes.push(part),
  })
  return { faces, boxes }
}

test('cloth wraps the rail and skis stand on the slab clear of the window', () => {
  let cloth = 0, skis = 0, empty = 0
  for (let x = 0; x < 100; x++) {
    const details = rail(x, 2.96), { faces, boxes } = details
    assert.deepEqual(details, rail(x, 2.96))
    if (!faces.length) { empty++; continue }
    const points = faces.flatMap(f => f.points)
    assert.ok(points.every(p => Math.abs(p.x - x) < 1.48 && p.y >= .0735 && p.y < 2 && p.z >= 0))
    if (boxes.length) {
      skis++
      assert.equal(rail(x, 2.5).faces.length, 0)
      assert.equal(Math.min(...points.map(p => p.y)), .0735)
      assert.ok(points.every(p => p.x - x > 1.1 && p.z < .5))
    } else {
      cloth++
      assert.equal(new Set(faces.map(f => f.colour)).size, 2)
      for (const side of [-1, 1]) assert.ok(points.some(p => p.y < .7 && (p.z - 1) * side > .035))
      assert.ok(points.some(p => p.y > 1.01))
    }
  }
  assert.ok(cloth && skis && empty > 50)
})
