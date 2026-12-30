import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { displayCrop, fillCrate } from '../src/shelfProduce.js'
import { bins } from '../src/gastronomStock.js'

test('each grocery crate reuses a distinct, coloured crop aligned to the offer', () => {
  const shapes = new Set(), samples = [], kit = { shape: (...args) => samples.push(args) }
  const sizes = [.042, .034, .05]
  for (const [id] of bins) {
    for (const n of [0, 1]) displayCrop(kit, id, 3, .58, 2, sizes, n)
    const [first, second] = samples.splice(0)
    const g = first[0]
    assert.equal(second[0], g)
    assert.notEqual(first[8], second[8])
    assert.deepEqual(first.slice(1, 4), [3, .58, 2])
    assert.equal(g.attributes.position.count, g.attributes.color.count)
    assert.ok(g.attributes.color.array.every(Number.isFinite))
    assert.ok(g.index.count / 3 <= (id === 'cabbage' ? 650 : 330), id)
    assert.ok(g.boundingBox.getSize(new T.Vector3()).distanceTo(new T.Vector3(2, 2, 2)) < .0001, id)
    shapes.add(g)
  }
  assert.equal(shapes.size, bins.length)
})

test('carrots and cucumbers follow the wooden slope and stay within their bins', () => {
  for (const [id, side, total] of [['carrot', false, 23], ['cucumber', false, 34], ['carrot', true, 17], ['cucumber', true, 22]]) {
    const width = side ? .272 : .57, depth = side ? .32 : .4, slope = side ? -.24 : -.22
    const samples = []
    const kit = {
      shape: (...sample) => samples.push(sample),
      panel() {}, mark() {}, since() {}, shop: { offer() {} },
    }
    fillCrate(kit, id, 0, 0, 0, width, depth, slope, side)
    assert.equal(samples.length, total)
    for (const [g, x, y, d, w, h, l, , yaw, tilt, roll] of samples) {
      const v = new T.Vector3(), angles = new T.Euler(tilt, yaw, roll, 'YXZ')
      for (let i = 0; i < g.attributes.position.count; i++) {
        v.fromBufferAttribute(g.attributes.position, i)
        v.set(v.x * w, v.y * h, v.z * l).applyEuler(angles)
        const along = side ? -x - v.x : d - v.z
        assert.ok(y + v.y >= along * Math.tan(slope) - .006, id)
        assert.ok(Math.abs(along) < depth / 2 + .003, id)
      }
    }
  }
})
