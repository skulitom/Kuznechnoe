import test from 'node:test'
import assert from 'node:assert/strict'
import { kerbLayer } from '../src/kerbstones.js'
import { kerbs, spot } from '../src/molodyozhnayaPlan.js'

function stones(line) {
  const tops = [], ends = [], sides = []
  const lay = kerbLayer({
    H: (x, z) => .05 * x - .02 * z, V: (x, y, z) => ({ x, y, z }),
    rand: () => .5, cover: face => tops.push(face),
    solid: { face(points, colour, uv, index) {
      for (const p of points) assert.ok([p.x, p.y, p.z].every(Number.isFinite))
      if (index) {
        assert.equal(index.length, (points.length - 2) * 3)
        ends.push(points)
      } else sides.push(points)
    } },
  })
  lay(line)
  return { tops, ends, sides }
}

test('mitres meet on both edges of the return at the school drive', () => {
  for (const line of kerbs) {
    const { tops, ends } = stones(line.map(p => spot(...p)))
    assert.equal(ends.length, 2 * tops.length)
    for (let i = 1; i < tops.length; i++) {
      for (const [a, b] of [[1, 0], [2, 3]]) {
        const p = tops[i - 1][a], q = tops[i][b]
        assert.ok(Math.hypot(p.x - q.x, p.z - q.z) <= .01201)
      }
    }
  }
})

test('both cut ends close the bevels, leaving a concrete crown that climbs the grade', () => {
  const { tops, ends, sides } = stones([[0, 0], [0, 0], [1, 0]])
  assert.equal(tops.length, 1)
  assert.equal(sides.length, 4)
  const [p, q] = ends
  assert.deepEqual(tops[0], [p[2], q[3], q[2], p[3]])
  assert.ok(p[2].y > p[1].y && p[3].y > p[4].y && q[3].y > p[2].y)
  assert.ok(p[0].y < 0 && q[0].y < 0)
})
