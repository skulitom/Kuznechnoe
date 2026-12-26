import test from 'node:test'
import assert from 'node:assert/strict'
import { postBays } from '../src/postOffice.js'

const print = [], returns = [], boxes = []
postBays({
  local: (...p) => p, box: (...b) => boxes.push(b),
}, { face: (points, tint, uv) => print.push({ points, uv }) }, { face: points => returns.push(points) })

test('the cut brickwork, shutters and windows use the original post office print exactly once', () => {
  let area = 0
  for (const { points, uv } of print) {
    for (const [i, [x, y]] of points.entries()) {
      const a = uv[2 * i] * 1536, b = (1 - uv[2 * i + 1]) * 768
      assert.ok(a >= 2 && a <= 1534 && b >= 2 - 1e-8 && b <= 510 + 1e-8)
      assert.ok(Math.abs(x + 11.588 - (a - 2) * Math.hypot(21.3, 8.3) / 1532) < 1e-6)
      assert.ok(Math.abs(y - 7.3 + (b - 2) * 6.72 / 508) < 1e-6)
    }
    area += (uv[2] - uv[0]) * (uv[5] - uv[1]) * 1536 * 768
  }
  assert.ok(Math.abs(area - 1532 * 508) < 1e-5)
})

test('nine upper bays and four partly or fully open lower bays sit behind the shutters and meet their sills', () => {
  const glass = print.filter(({ points }) => points[0][2] < -.1)
  assert.equal(glass.length, 13)
  assert.equal(glass.filter(({ points }) => points[0][1] > 4).length, 9)
  assert.equal(print.filter(({ points }) => points[0][2] > .01).length, 6)
  for (const { points: [[l, y, d], [r], [, head]] } of glass) {
    assert.ok(boxes.some(([x, h, z, w, height, depth]) =>
      Math.abs(x - (l + r) / 2) < 1e-6 && w >= r - l && h < y && h + height / 2 >= y && z - depth / 2 <= d))
    for (const x of [l, r]) assert.ok(returns.some(face => face.every(([u]) => x === u) &&
      face.some(([, h, z]) => h === head && z === d)))
  }
})
