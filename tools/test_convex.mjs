import test from 'node:test'
import assert from 'node:assert/strict'
import { nearest, region } from '../src/convex.js'
import { waterField } from '../src/swimming.js'

let seed = 7
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

test('a prepared region agrees with the distance to its outlines', () => {
  const rings = [[[0, 0], [12, 0], [12.4, 5], [-1, 4]], [[20, -8], [20, 3], [14, 1]]], within = region(rings)
  let yes = 0
  for (let i = 0; i < 40000; i++) {
    const u = 40 * rand() - 10, w = 30 * rand() - 15, pad = i % 3 ? 3 * rand() - .3 : 0
    assert.equal(within(u, w, pad), nearest(rings, u, w) < pad + 1e-6, `${u}, ${w} with ${pad}`)
    yes += within(u, w, pad)
  }
  assert.ok(yes > 2000 && yes < 20000)
  for (const [u, w] of rings.flat()) assert.ok(within(u, w))
})

test('the nearest bank is found on both sides of every square', () => {
  const ring = [[-40, -30], [50, -33], [47, 41], [-38, 36]], field = waterField([[20, ring, []]])
  const away = (x, z) => Math.min(...ring.map(([a, b], i) => {
    const [c, d] = ring[(i + 1) % 4], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
    return Math.hypot(x - a - t * (c - a), z - b - t * (d - b))
  }))
  for (let i = 0; i < 20000; i++) {
    const x = 130 * rand() - 60, z = 110 * rand() - 50, gap = away(x, z)
    if (Math.abs(gap - 4.5) > 1e-6) assert.equal(!!field.shore(x, z), gap < 4.5, `${x}, ${z}`)
  }
})
