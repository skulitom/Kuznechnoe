import test from 'node:test'
import assert from 'node:assert/strict'
import { churchFloor, churchPoint, memorial, porchStart, stepRise } from '../src/churchPlan.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const H = sampler(readHeights()), floor = (x, z) => churchFloor(x, z, H(x, z))
const p = walker(readTown(), {}, true, floor, H)
const at = (u, w, y) => {
  const [x, z] = churchPoint(u, w)
  return p.wallAt(x, y, z)
}

test('all six church downpipes stop a throw and leave the ground beyond each spout open', () => {
  for (const side of [-1, 1]) {
    for (const [u, w] of [[-8.83, side * 5.6], [-3.491, side * 6.21], [8.431, side * 6.21]]) {
      assert.ok(at(u, w, 28), [u, w])
      assert.ok(!at(u, w + side * .38, 28))
    }
    assert.ok(at(-9.09, side * 5.6 - .24, 26.49))
    assert.ok(!at(-9.09, side * 5.6 - .24, 27.49))
    assert.ok(!p.start(...churchPoint(-9.75, side * 5.6), 0).error)
  }
})

test('the square pier narrows to a round shaft and both edges of each tread support feet', () => {
  for (const side of [-1, 1]) {
    const corner = [-11.05 + .39, side * (1.56 + .39)]
    assert.ok(at(...corner, 27.7) && !at(...corner, 28.3) && at(...corner, 29.4))
    assert.ok(at(-11.05, side * 1.56, 28.3))
    for (let i = 0; i < 6; i++) {
      const u = porchStart + i * .314 + .15
      const [x, z] = churchPoint(u, 0)
      assert.ok(!p.start(x, z, 0).error)
      assert.equal(churchFloor(...churchPoint(u, side * 2.01), 25), 26.25 + stepRise * (i + 1))
      assert.equal(churchFloor(...churchPoint(u, side * 2.04), 25), 25)
    }
  }
})

test('the memorial has a low stone border, a narrow upright and space under both cross arms', () => {
  const [u, w] = memorial, base = H(...churchPoint(u, w))
  const hit = (a, b, h) => at(u + a, w + b, base + h)
  assert.ok(hit(.55, 0, .24) && !hit(.55, 0, .45))
  assert.ok(hit(0, 0, 1.1) && !hit(.32, 0, 1.1))
  for (const side of [-1, 1]) {
    assert.ok(!hit(0, side * .85, 1) && hit(0, side * .85, 1.94))
    assert.ok(!hit(0, side * .85, 2.75))
  }
  assert.ok(hit(.097, .62, 1.5) && !hit(.097, -.62, 1.5))
})
