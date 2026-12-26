import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ridgeHorizon } from '../src/ridgeCulling.js'

const eye = { x: 0, y: 2, z: 0 }
// A narrow target on the east or west side, in a single sector.
const box = (x, y) => ({ min: { x: x - .01, y: 0, z: .05 }, max: { x: x + .01, y, z: .1 } })

test('a high first corner cannot screen a gap in the rest of a 4, 8 or 16 metre patch', () => {
  const n = 513, centre = 256
  for (const distance of [60, 250, 600]) {
    const grid = new Int16Array(n * n)
    // From the north up to the centre line only. The first row is high,
    // but the southern edge of the sector can still see past both ridges.
    for (let j = centre - 20; j <= centre; j++) for (let i = 0; i < n; i++) {
      if (Math.abs(4 * Math.abs(i - centre) - distance) < 35) grid[j * n + i] = 1800
    }
    for (const closed of [false, true]) {
      if (closed) for (let j = centre + 1; j < centre + 20; j++) grid.copyWithin(j * n, centre * n, (centre + 1) * n)
      const horizon = ridgeHorizon(grid)
      horizon.update(eye)
      for (const sign of [-1, 1]) assert.equal(horizon.hidden(box(sign * (distance + 140), 7)), closed)
    }
  }
})

test('walls raise a settled horizon at their own distance in any order, including across several queries', () => {
  const wall = (x, top) => ({ top, ring: [[x, -18], [x + 8, -18], [x + 8, 18], [x, 18]] })
  const row = [wall(160, 126), wall(18, 6), wall(80, 40)]
  const targets = [[17, 3, false], [60, 7, true], [70, 22, false], [120, 32, true], [150, 90, false], [220, 125, true]]
  for (const houses of [row, row.toReversed()]) {
    const horizon = ridgeHorizon(new Int16Array(201 ** 2), houses)
    horizon.update(eye)
    for (const [x, y, hidden] of [...targets, ...targets.toReversed()]) {
      assert.equal(horizon.hidden(box(x, y)), hidden, 'at ' + x)
    }
    // Recycle the same table with the whole street now behind us.
    horizon.update({ ...eye, x: 290 })
    horizon.update({ ...eye, x: 200 })
    assert.ok(!horizon.hidden(box(320, 7)))
  }
})
