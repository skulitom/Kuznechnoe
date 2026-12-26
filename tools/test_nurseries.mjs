import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { nurseryWall } from '../src/central.js'
import { elevations } from '../src/frontage.js'
import { sampler } from '../src/paving.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
const raw = readFileSync(new URL('../public/geo/height.bin', import.meta.url))
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
const noop = () => {}
const walls = []
for (const [, ring, kind, levels] of town.buildings) {
  if (kind !== 'kindergarten') continue
  const heights = ring.map(p => H(...p)), base = Math.max(...heights)
  for (const [index, { x, z, angle, length: L }] of elevations(ring, []).entries()) {
    const boxes = [], images = [], steps = [], rails = []
    nurseryWall({
      index, L, angle, levels, base, eaves: levels === 1 ? 4.45 : 7.3,
      bottom: Math.min(...heights) - base - 1.2, local: (u, y, d) => new Vector3(u, y, d),
      at: (u, d) => H(x + u * Math.cos(angle) - d * Math.sin(angle), z + u * Math.sin(angle) + d * Math.cos(angle)) - base,
      box: (...args) => boxes.push(args), image: (...args) => images.push(args), rod: (a, b) => rails.push([a, b]),
      steps: { add: (p, _, width, depth, h) => steps.push({ p, width, depth, height: h - base }) },
      bricks: { face: noop }, concrete: { face: noop }, tops: { roof: { awning: noop } },
      shadow: noop, terrace: noop, windowFrame: noop, face: noop, porchLight: noop,
    })
    walls.push({ boxes, steps, images, rails })
  }
}

test('the classroom mullions and transoms follow the painted three-light joinery', () => {
  for (const { boxes, images } of walls) {
    for (const [tile, u, y, width, height] of images) {
      if (tile >= 20) continue
      const bars = boxes.filter(([x, h, z]) => Math.abs(x - u) < width / 2 && h > y && h < y + height && z > .09)
      const col = x => Math.round(128 + 256 * .95 * (x - u) / width)
      assert.deepEqual(bars.filter(([, , , , h]) => h > 1).map(([x]) => col(x)), [94, 162])
      const rows = bars.filter(([, , , w]) => w > 1).map(([, h]) => Math.round(96 + 192 * .93 * (.5 - (h - y) / height)))
      assert.deepEqual(rows, tile % 4 === 2 ? [67] : [])
    }
  }
})

test('both sides of every nursery tread support the rail above it', () => {
  let flights = 0
  for (const { boxes, rails, steps } of walls) {
    for (const { p, width, depth, height } of steps) {
      if (depth > 1) flights++
      for (const side of [-1, 1]) {
        const posts = boxes.filter(([x, , z, w, h]) =>
          (x - p.x) * side > 1 && Math.abs(x - p.x) < width / 2 && Math.abs(z - p.z) < depth / 2 && w < .05 && h > .8)
        assert.ok(posts.length >= 2)
        for (const [x, y, z, , h] of posts) {
          assert.ok(Math.abs(y - h / 2 - height) < 1e-6)
          const top = y + h / 2
          assert.ok(rails.some(([a, b]) => a.x === x && b.x === x && z >= a.z && z <= b.z &&
            Math.abs(a.y + (b.y - a.y) * (z - a.z) / (b.z - a.z) - top) < 1e-6))
        }
      }
    }
  }
  assert.equal(flights, 7)
})
