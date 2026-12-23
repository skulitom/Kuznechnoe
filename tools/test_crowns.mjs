import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plantGlade } from '../src/glades.js'

const raw = readFileSync(new URL('../public/geo/trees.bin', import.meta.url))
const rows = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
const near = (x, z, r) => {
  const found = []
  for (let i = 0; i < rows.length; i += 3) {
    const u = rows[i] / 10 - 2800, v = rows[i + 1] / 10 - 2800
    if (Math.hypot(u - x, v - z) < r) found.push((rows[i + 2] & 255) / 10)
  }
  return found
}
const mean = list => list.reduce((a, b) => a + b, 0) / list.length

test('the bank across the tracks from the causeway is open, as in the 2025 view', () => {
  const trees = near(622, 745, 45), standing = trees.filter(h => h > 0)
  assert.ok(trees.length > 60 && standing.length < 0.7 * trees.length, `${standing.length} of ${trees.length}`)
  assert.ok(standing.filter(h => h > 8).length < 8 && mean(standing) < 6, `${mean(standing)}`)
})

test('old woods on the ridge west of the station stay tall', () => {
  const trees = near(370, 1345, 60)
  // Two rows are left out in small gaps.
  const standing = trees.filter(h => h > 0)
  assert.ok(standing.length > 0.95 * trees.length && mean(standing) > 13, `${standing.length} of ${trees.length}, ${mean(standing)}`)
})

test('felled squares are lower than the woods beside them', () => {
  // Survey steps of about six metres run along the edges of this square.
  assert.ok(mean(near(-1560, 20, 50)) + 3 < mean(near(-1790, -60, 50)), `${mean(near(-1560, 20, 50))} ${mean(near(-1790, -60, 50))}`)
})

test('a glade gets the same grass and bushes each time, clear of the roads', () => {
  const plant = clear => {
    const plants = { shrubs: [], meadow: [] }
    for (let i = 0; i < 40; i++) plantGlade(plants, 600 + i * 7, 700, () => 12, clear)
    return plants
  }
  const all = plant(() => true)
  assert.deepEqual(plant(() => true), all)
  assert.ok(all.meadow.length / 4 === 320 && all.shrubs.length / 8 > 8)
  assert.ok(all.shrubs.every(Number.isFinite) && all.meadow.every(Number.isFinite))
  assert.deepEqual(plant(() => false), { shrubs: [], meadow: [] })
  const far = { shrubs: [], meadow: [] }
  plantGlade(far, 2400, 0, () => 0, () => true)
  assert.equal(far.meadow.length, 0)
})
