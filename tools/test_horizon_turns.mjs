import assert from 'node:assert/strict'
import test from 'node:test'
import { ridgeHorizon } from '../src/ridgeCulling.js'

const eye = { x: 0, y: 2, z: 0 }, ground = new Int16Array(201 ** 2)

test('a turn past all four axes keeps both outer corners and the gap beside a house', () => {
  for (const [c, s] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const point = (along, across) => [along * c - across * s, along * s + across * c]
    const wall = { top: 20, ring: [point(35, -13), point(40, -13), point(40, 13), point(35, 13)] }
    const horizon = ridgeHorizon(ground, [wall])
    horizon.update(eye)
    function hidden(a, b) {
      const [x, z] = point(72, a), [u, v] = point(115, b)
      return horizon.hidden({
        min: { x: Math.min(x, u), y: 0, z: Math.min(z, v) },
        max: { x: Math.max(x, u), y: 8, z: Math.max(z, v) },
      })
    }
    for (const sign of [1, -1]) {
      assert.ok(hidden(-17, 17))
      assert.ok(hidden(0, 17 * sign))
      assert.ok(hidden(7 * sign, 17 * sign))
      // The far end and the middle are screened, but a near corner is in sight.
      assert.ok(!hidden(-17 * sign, 28 * sign))
      assert.ok(!hidden(7 * sign, 28 * sign))
    }
  }
})

test('a house too narrow for the full sector needs no wall scan on a turn', () => {
  let reads = 0
  const ring = new Proxy([[-52, -1], [-48, -1], [-48, 1], [-52, 1]], {
    get(points, key) { reads++; return points[key] },
  })
  const horizon = ridgeHorizon(ground, [{ ring, top: 30 }])
  horizon.update(eye)
  reads = 0
  for (let z = -3; z <= 3; z += .25) {
    assert.ok(!horizon.hidden({ min: { x: -120, y: 0, z }, max: { x: -110, y: 8, z: z + .25 } }))
  }
  assert.equal(reads, 0)
})
