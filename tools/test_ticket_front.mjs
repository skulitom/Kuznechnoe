import test from 'node:test'
import assert from 'node:assert/strict'
import { platformWall, serviceDoors } from '../src/ticketOffice.js'
import { entry, sill } from '../src/ticketPlan.js'

const point = (...p) => p

test('the skirt and weatherboards stop at the open ticket entrance and glazing', () => {
  const boxes = []
  platformWall({ add() {} }, point, point, (...b) => boxes.push(b))
  const openings = [[entry.x, sill, sill + entry.height], [1.65, 1.72, 3.46], [3.93, 1.72, 3.46]]
  for (const [x, y, , w, h] of boxes) {
    for (const [centre, lo, hi] of openings) {
      if (y + h / 2 > lo + 1e-6 && y - h / 2 < hi - 1e-6)
        assert.ok(Math.abs(x - centre) >= (w + entry.width) / 2 - 1e-6)
    }
  }
  for (const side of [-1, 1]) {
    const boards = boxes.filter(([x, , d]) => d > 4 && (x - entry.x) * side > 0)
    assert.ok(boards.some(([, , , w, h]) => h > 1 && w < .2))
    assert.ok(boards.some(([, , , w, h]) => h < .16 && w > 1))
  }
})

test('the torn notices stay on the closed dark door and each grab bar has two mounts', () => {
  const boxes = [], rods = [], panels = []
  serviceDoors((...b) => boxes.push(b), (a, b) => rods.push([a, b]), point, { add: (...p) => panels.push(p) })
  for (const [x, , , w] of boxes) assert.ok(x - w / 2 >= entry.x + entry.width / 2 - 1e-6)
  assert.equal(panels.length, 1)
  const [[position, uv]] = panels
  const [x, y, z, w, h, d] = boxes.find(b => b[6] === 0x582924)
  for (const u of [0, 1]) for (const v of [0, 1]) {
    const [a, b, c] = position(u, v), [i, j] = uv(u, v)
    assert.ok(Math.abs(a - x) < w / 2 && Math.abs(b - y) < h / 2 && c > z + d / 2)
    assert.ok(i > 558 && i < 1024 && j > 614 && j < 1024)
  }
  const handles = rods.filter(([a, b]) => b[1] - a[1] > .18)
  assert.equal(handles.length, 2)
  for (const end of handles.flat()) assert.ok(rods.some(([a, b]) => a[2] < end[2] && b.every((n, i) => n === end[i])))
})
