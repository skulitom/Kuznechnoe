import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { sunShop } from '../src/sunShop.js'

const boxes = []
class Batch {
  face() {}
  finish() { return { material: new T.MeshLambertMaterial() } }
}
const local = (x, y, z) => new T.Vector3(x, y, z)
const wall = new Batch()
sunShop({
  frame: () => ({ local, box: (...args) => boxes.push(args) }), rod() {}, H: () => 27.5,
  brick: wall, solid: wall, apron: wall, glass: wall, tops: { roof: wall }, assets: { foliage: new T.Texture() },
  scene: new T.Scene(), surface: () => new T.Texture(), Batch,
})

test('the sun board clears the roller housings and the upstairs drip edges', () => {
  const [l, r] = boxes.filter(([x, , , width]) => x === 6.04 && width > 2.19)
  const tops = boxes.filter(([, , , width, height]) => width > 1.7 && height === .276)
  const sills = boxes.filter(([, y, , , h]) => Math.abs(y - 3.491) < .001 && h === .072)
  assert.equal(tops.length, 3)
  assert.equal(sills.length, 4)
  assert.ok(tops.every(([, y, , , h]) => y + h / 2 < l[1] - l[4] / 2))
  assert.ok(sills.every(([, y, , , h]) => y - h / 2 > r[1] + r[4] / 2))
})
