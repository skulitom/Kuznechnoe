import test from 'node:test'
import assert from 'node:assert/strict'
import { schoolWing } from '../src/stadium.js'
import { firstFloor as floor, storey as pitch, parapet as eaves } from '../src/schoolFrontPlan.js'

// Surveyed north side, from the corner at (951, -478.1).
const L = 25.460754112948027, panes = [], masonry = [], boxes = []
schoolWing({
  L, floor, pitch, eaves,
  image: (...args) => panes.push(args),
  bricks: { face: points => masonry.push(points) },
  face: (a, b, low, high, d = 0) => [[a, low, d], [b, low, d], [b, high, d], [a, high, d]],
  box: (...b) => boxes.push(b),
})

test('three rows of seven classrooms and paired stair lights occupy real openings in the north wall', () => {
  assert.equal(panes.filter(([, , , w]) => w > 1).length, 21)
  assert.equal(panes.length, 33)
  let area = 0
  for (const [[a, low], [b], [, high]] of masonry) area += (b - a) * (high - low)
  for (const [tile, x, y, w, h, d] of panes) {
    area += w * h
    assert.ok(d < -.1 && tile >= 0 && tile < 8)
    for (const [[a, low], [b], [, high]] of masonry)
      if (b - a > 0) assert.ok(a >= x + w / 2 || b <= x - w / 2 || low >= y + h || high <= y)
  }
  assert.ok(Math.abs(area - L * (eaves - floor)) < 1e-6)
})

test('each reveal reaches the inset pane at both sides, the head and the sill', () => {
  for (const [, x, y, w, h, d] of panes) {
    for (const edge of [x - w / 2, x + w / 2])
      assert.ok(masonry.some(points => points.every(([a]) => a === edge) &&
        points.some(([, b, z]) => b === y && z === d) && points.some(([, b, z]) => b === y + h && !z)))
    for (const level of [y, y + h])
      assert.ok(boxes.some(([a, b, z, width, height, depth]) => a === x && width >= w &&
        Math.abs(level - b) <= height / 2 + 1e-6 && z - depth / 2 <= d && z + depth / 2 > 0))
  }
})
