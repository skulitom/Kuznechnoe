import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { heath } from '../src/heath.js'
import { hillRock } from '../src/lookout.js'
import { outcropSurface } from '../src/outcrop.js'
import { ledgeBlocks, ledgeRise, schoolSite } from '../src/schoolLedges.js'
import { school, schoolPines, schoolRegrowth } from '../src/stadiumPlan.js'

test('the low belt beyond the school stumps blends into the surrounding forest', () => {
  const height = (u, v) => schoolRegrowth(...school.point(u, v), 15)
  assert.ok(height(6, -205) < 4)
  assert.equal(height(6, -275), 15)
  assert.equal(height(55, -205), 15)
  assert.equal(height(6, -120), 15)
  for (let v = -275; v < -135; v++) assert.ok(Math.abs(height(6, v) - height(6, v + 1)) < .7)
})

const raw = readFileSync(new URL('../public/geo/height.bin', import.meta.url))
const heights = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2)
function H(x, z) {
  const c = (x + 2800) / 4, r = (z + 2800) / 4, i = Math.floor(c), j = Math.floor(r), a = c - i, b = r - j, k = j * 1401 + i
  return ((heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) + (heights[k + 1401] * (1 - a) + heights[k + 1402] * a) * b) / 100
}

test('heather and lingonberry root in the soil and lichen lies on level rock or soil', () => {
  for (const site of [hillRock, schoolSite]) {
    const { level } = outcropSurface(site, H), rows = heath([site], level, H)
    assert.deepEqual(heath([site], level, H), rows)
    const count = [0, 0]
    for (let i = 0; i < rows.length; i += 5) {
      const [x, y, z, size, lichen] = rows.slice(i, i + 5), ground = H(x, z), rock = level(x, z, ground)
      assert.ok(Math.abs(y - (rock - ground > 0.12 ? rock : ground)) < 0.03)
      if (!lichen) assert.ok(rock - ground <= 0.12)
      assert.ok(size > 0.1 && size < 0.45)
      if (site.keep) assert.ok(site.keep(x, z))
      count[lichen]++
    }
    assert.ok(count[0] > 250 && count[1] > 120, count.join())
    assert.ok(rows.length / 5 < 12000)
  }
})

test('the school ledges are long and gentle uphill and break off steeply towards the school', () => {
  // Compare the way up from the foot with the way up from behind, along lines across the brow.
  let steep = 0, gentle = 0
  for (let u = -8; u < 20; u += 0.5) {
    if (Math.abs(u - 6.2) < 3) continue
    let up = 0, down = 0
    for (let v = -128; v < -88; v += 0.2) {
      const slope = Math.max(0, ledgeRise(u, v)) - Math.max(0, ledgeRise(u, v + 0.2))
      up = Math.max(up, slope)
      down = Math.max(down, -slope)
    }
    if (up > 0.35) steep++
    if (down < up) gentle++
  }
  assert.ok(steep > 30, `${steep} steep`)
  assert.ok(gentle > 30, `${gentle} gentle`)
})

test('fallen blocks lie clear of the way through, the pines and the ledges', () => {
  const blocks = ledgeBlocks()
  assert.ok(blocks.length > 30)
  for (const { x, z, r } of blocks) {
    const [u, v] = school.axes(x, z)
    assert.ok(ledgeRise(u, v) <= 0.05)
    for (const [a, b] of schoolPines) assert.ok(Math.hypot(u - a, v - b) > r)
  }
})
