import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { elevations } from '../src/frontage.js'
import { eastObstacles } from '../src/eastLayout.js'
import { railHomes } from '../src/railHomes.js'

const id = 138475038
const town = JSON.parse(readFileSync('public/geo/town.json'))
const building = town.buildings.find(([n]) => n === id)
const [footprint] = eastObstacles({ buildings: [building] })
const side = elevations(building[1], []).find(({ length }) => length > 1.4 && length < 3.45)
const { length: L, angle, x, z } = side
const boxes = [], photos = []
railHomes({ id, L, eaves: 7.02, tile() {}, box: (...b) => boxes.push(b), wall: (...b) => photos.push(b) })

test('the timber enclosure at No. 5 follows the mapped balcony obstacle', () => {
  const plan = footprint.ring.map(([u, w]) => [
    (u - x) * Math.cos(angle) + (w - z) * Math.sin(angle),
    (w - z) * Math.cos(angle) - (u - x) * Math.sin(angle),
  ])
  const left = Math.min(...plan.map(p => p[0])), right = Math.max(...plan.map(p => p[0]))
  const front = Math.max(...plan.map(p => p[1]))
  const [photo, , start, width, , top, depth] = photos.find(p => p[4] < 1)
  assert.equal(photo, 283)
  assert.ok(Math.abs(left - start) < .001 && Math.abs(right - start - width) < .001)
  assert.ok(depth < front && front - depth < .03)
  const posts = boxes.filter(([, , w, , h]) => w > depth && h > 1)
  assert.equal(posts.length, 9)
  posts.forEach(([u, y, w, , h, d], i) => {
    assert.ok(Math.abs(u - left - i * width / 8) < .001)
    assert.ok(Math.abs(y + h / 2 - top) < .001)
    assert.ok(w + d / 2 <= front + .001 && w - d / 2 < depth)
  })
})

test('the upper window samples clear glass above the photographed railing and both returns meet the new rail', () => {
  const [, crop, , , bottom, , depth] = photos.find(p => p[4] > 4)
  assert.ok(crop.every(([, v]) => v < 480))
  const slab = boxes.find(([, y, , w]) => y > 3 && w > L)
  const [u, y, d, width, height, span] = slab
  assert.ok(bottom > y + height / 2)
  const uprights = boxes.filter(([, y, , , h]) => y > 3.9 && y < 4.1 && h > .7)
  assert.ok(uprights.length > 2)
  for (const [x, b, z, , h] of uprights) {
    assert.ok(Math.abs(x - u) < width / 2 && Math.abs(z - d) < span / 2)
    assert.ok(b - h / 2 < y + height / 2)
  }
  const returns = boxes.filter(([, b, , , h, d]) => b > 4 && d > .6 && h < .05)
  assert.equal(returns.length, 2)
  for (const [x, , w, width, , span] of returns) {
    assert.ok(w - span / 2 <= depth)
    assert.ok(uprights.some(([a, , z, , , d]) => Math.abs(a - x) < width / 2 && z - d / 2 <= w + span / 2))
  }
})

test('the four sashes and six rail panels at Privokzalnaya 52 sit inside the gallery supports', () => {
  const id = 223392936, [, ring] = town.buildings.find(([n]) => n === id)
  const end = elevations(ring, []).find(({ length, angle }) => length < 15 && Math.cos(angle) < 0)
  const parts = [], poles = []
  railHomes({
    id, L: end.length, eaves: 6.98, forward: false, wall() {},
    box: (...part) => parts.push(part), tube: (...part) => poles.push(part),
  })
  const [left, right] = parts.filter(([, , , , h]) => h > 4)
  const sashes = parts.filter(([, y, , , h]) => y < 3 && h > 1)
  const rails = parts.filter(([, y, , w]) => y > 4 && y < 5 && w > .5 && w < 1)
  assert.equal(sashes.length, 5)
  assert.equal(rails.length, 6)
  for (const [u, , , w] of [...sashes, ...rails])
    assert.ok(u - w / 2 >= left[0] - .001 && u + w / 2 <= right[0] + .001)
  const stiles = poles.filter(([a, b]) => b[1] > a[1])
  assert.equal(stiles.length, 2)
  for (const [[u, , z]] of stiles) {
    assert.ok(u < left[0])
    const mounts = parts.filter(([x, , , , , d]) => x === u && d > .2)
    assert.ok(mounts.length >= 3 && mounts.every(([, , a, , , d]) => a - d / 2 <= .023 && a + d / 2 >= z))
  }
})
