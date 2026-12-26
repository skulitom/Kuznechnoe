import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { hallWing } from '../src/hallWing.js'
import { club, clubPoint } from '../src/plazas.js'

// Record the Gagarina elevation in metres from the front corner.
const boxes = [], rods = []
const H = (x, z) => club.floor - 0.012 * Math.hypot(x - club.x, z - club.z)
hallWing({
  frame: () => ({
    box: (...args) => boxes.push(args),
    local: (...args) => new Vector3(...args),
  }),
  rod: (a, b, r) => rods.push([a, b, r]), H,
  surface() {}, Batch: class { face() {} finish() {} },
  assets: { concrete_wall_004: {}, concrete_moss: {} },
  plants: { posts: [], meadow: [], trees: [] },
}, { add() {} }, () => {})

test('the two diamond grilles terminate on steel rails in front of the white sashes', () => {
  const grilles = rods.filter(([a, b]) => a.x > 30 && a.z === b.z && a.y !== b.y && a.x !== b.x)
  assert.equal(grilles.length, 44)
  for (const [a, b] of grilles)
    for (const p of [a, b]) {
      assert.ok(boxes.some(([x, y, z, w, h, d]) => z - d / 2 > 0.225 &&
        Math.abs(p.x - x) <= w / 2 && Math.abs(p.y - y) <= h / 2 && Math.abs(p.z - z) <= d / 2))
    }
})

test('three downpipes clear the sill edges and discharge above the sloping service apron', () => {
  const pipes = rods.filter(([a, b]) => b.y - a.y > 6)
  assert.equal(pipes.length, 3)
  for (const [a, , radius] of pipes) {
    for (const [x, , z, w, , d] of boxes)
      if (w >= 2 && d > 0.3 && z < 0.2)
        assert.ok(Math.abs(x - a.x) > w / 2 + radius)
    const [, outlet] = rods.find(([start, end]) => a.equals(start) && end.z > start.z)
    const apron = H(...clubPoint(club.width + outlet.z, -outlet.x)) + 0.064
    const gap = club.floor + outlet.y - radius - apron
    assert.ok(gap > 0.06 && gap < 0.14)
  }
})
