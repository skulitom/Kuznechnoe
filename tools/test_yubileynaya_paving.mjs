import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { sampler } from '../src/paving.js'
import { yubileynayaRoad } from '../src/yubileynayaStreet.js'
import { yubileynaya, spot, gate, crossing, kerbs, apron, puddles } from '../src/yubileynayaPlan.js'

const H = sampler(new Int16Array(readFileSync(new URL('../public/geo/height.bin', import.meta.url)).buffer))
const batch = () => ({ vertices: [], index: [], uv: [], colours: [] })
const roads = batch(), asphalt = batch()
yubileynayaRoad(yubileynaya, { roads, asphalt, H, strip() {} })

const cross = ([x, z], [u, v], [a, b]) => (v - z) * (a - x) - (u - x) * (b - z)
function surface({ vertices, index }, lift) {
  const triangles = []
  for (let i = 0; i < index.length; i += 3) {
    const points = index.slice(i, i + 3).map(j => {
      const [x, y, z] = vertices.slice(3 * j, 3 * j + 3)
      return [x, z, y - H(x, z)]
    })
    if (Math.abs(points[0][2] - lift) > .0001) continue
    for (const p of points) assert.ok(Math.abs(p[2] - lift) < .0001)
    assert.ok(cross(...points) > 0, 'paving turns back on itself')
    triangles.push(points)
  }
  assert.ok(triangles.length > 0)
  return (s, off) => triangles.some(t => t.every((p, i) => cross(t.at(i - 1), p, spot(s, off)) >= -1e-7))
}

test('No. 9 yard drive reaches each kerb return without paving over the island', () => {
  const paved = surface(asphalt, .085)
  for (const row of kerbs) for (const [s, off] of row) if (off < 6.9) assert.ok(paved(s, off))
  for (const s of [98, 108, 116, 128]) assert.ok(!paved(s, 5))
  for (let v = 3; v < 6.9; v += .15) assert.ok(paved(crossing, v))
})

test('the crossing narrows into the kindergarten gate and stays between its posts', () => {
  const paved = surface(asphalt, .053)
  for (const sign of [-1, 1]) assert.ok(paved(crossing + 1.5 * sign, -2.8))
  for (const post of gate) assert.ok(!paved(post, -8.1))
  for (let off = -2.8; off >= -8.1; off -= .1) assert.ok(paved(crossing + .28 * (off + 2.8), off))
})

test('the sand by No. 7 tapers at both ends, and all five pools sit within the worn channel', () => {
  const sand = surface(roads, .042)
  assert.ok(sand((apron.from + apron.to) / 2, apron.far - .15))
  for (const s of [apron.from + .6, apron.to - .6]) assert.ok(!sand(s, apron.near + 2))
  const channel = surface(roads, .1)
  for (const [s, off, length, wide] of puddles) {
    for (const k of [-1, 1]) {
      assert.ok(channel(s, off + k * wide))
      assert.ok(channel(s + k * length, off))
    }
  }
})
