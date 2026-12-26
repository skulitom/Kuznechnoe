import test from 'node:test'
import assert from 'node:assert/strict'
import { roadFurniture } from '../src/roadFurniture.js'
import { along, bumps, dashes, half, spot } from '../src/yubileynayaPlan.js'
import { zebras } from '../src/roadSigns.js'
import { streetStripes } from '../src/streets.js'

const H = (x, z) => .028 * x + .031 * z
const frame = (x, y, z, a) => ({
  local(u, v, d) {
    return { x: x + u * Math.cos(a) - d * Math.sin(a), y: y + v, z: z + u * Math.sin(a) + d * Math.cos(a) }
  },
})

test('the three Yubileynaya zebras and their signs follow the local centreline and keep off the shoulders', () => {
  const bars = []
  const batch = { vertices: [], colours: [], index: [], uv: [], outline: q => bars.push(q) }
  streetStripes(batch, frame, H)
  assert.equal(bars.length, 21)
  for (const [i, [x, z, , angle]] of zebras.entries()) {
    const [s, off] = along(x, z)
    assert.ok(Math.abs(off) < .001)
    assert.equal(spot(s, 0)[2], angle)
    const row = bars.slice(i * 7, i * 7 + 7)
    for (const [j, bar] of row.entries()) for (const [X, Z, u, v] of bar) {
      const [distance, offset] = along(X, Z)
      // The western bar straddles a bend. Measure its actual length in
      // the frame of the signs, and the clearance against the bent road.
      const forward = (X - x) * Math.cos(angle) + (Z - z) * Math.sin(angle)
      assert.ok(Math.abs(Math.abs(forward) - 1.8) < .001)
      assert.ok(Math.abs(offset) < half - .18)
      assert.ok(dashes.every(([from, to]) => distance < from || distance > to))
      assert.ok(u > 0 && u < 1 && v > 0 && v < .5)
      assert.equal(Math.floor((.5 - v) * 8), Math.abs(j - 3))
    }
  }
  for (let i = 0; i < batch.vertices.length; i += 3) {
    const [x, y, z] = batch.vertices.slice(i, i + 3)
    assert.ok(Math.abs(y - H(x, z) - .112) < .00001)
  }
})

test('the rubber crossing ramps close the ends of all eleven modules and embed both toes', () => {
  const ends = [], toes = []
  const solid = {
    face(points, tone, uv, indices) {
      if (indices) ends.push(points)
      else if (points.some(p => p.y - H(p.x, p.z) < .06)) toes.push(points)
    },
  }
  const { speedBump } = roadFurniture({ H, frame, solid }, spot)
  speedBump(bumps[0])
  assert.equal(ends.length, 22)
  assert.equal(toes.length, 22)
  for (const face of [...ends, ...toes]) {
    const above = face.map(p => p.y - H(p.x, p.z))
    assert.ok(Math.min(...above) < .05 && Math.max(...above) > .08)
  }
})
