import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { bakedGood } from '../src/bakeryModel.js'
import { bakedDisplay, loafSize, standingLoaf } from '../src/loaves.js'

function sample(draw) {
  let item
  draw({
    shape(g, x, y, d, w, h, l, tint, angle, tilt = 0, roll = 0) {
      const rotation = new T.Quaternion().setFromEuler(new T.Euler(tilt, angle, roll, 'YXZ'))
      const matrix = new T.Matrix4().compose(new T.Vector3(x, y, -d), rotation, new T.Vector3(w, h, l))
      item = { g, matrix }
    },
  })
  return item
}

test('each bakery display shares a lightweight crust with the proportions of the whole food', () => {
  const pies = ['pirozhok', 'sloyka', 'cheburek', 'kalitka', 'chernichnik', 'slivochnaya', 'vatrushka', 'bulochka']
  for (const id of [...Object.keys(loafSize), ...pies]) {
    const { g } = sample(kit => bakedDisplay(kit, id, 0, 0, 0))
    assert.equal(g, sample(kit => bakedDisplay(kit, id, 1, 2, 3)).g)
    const full = bakedGood(id).stage(0, 0).skin
    full.computeBoundingBox()
    const size = g.boundingBox.getSize(new T.Vector3())
    const actual = full.boundingBox.getSize(new T.Vector3())
    assert.ok(size.distanceTo(actual) < .006, id)
    assert.ok(g.index.count < full.attributes.position.count * .6, id)
    assert.ok(g.attributes.position.count < g.index.count / 3, id)
    assert.equal(g.attributes.color.count, g.attributes.position.count)
    assert.equal(g.attributes.normal.count, g.attributes.position.count)
  }
})

test('bread touches the shelf when tilted on slats or leaning on end in the bin', () => {
  const vertex = new T.Vector3()
  function contact({ g, matrix }, slope = 0) {
    const p = g.attributes.position
    let lowest = Infinity
    for (let i = 0; i < p.count; i++) {
      vertex.fromBufferAttribute(p, i).applyMatrix4(matrix)
      lowest = Math.min(lowest, vertex.y + slope * vertex.x)
    }
    assert.ok(Math.abs(lowest - 1) < .00001)
  }
  for (const id of ['nareznoy', 'darnitsky']) {
    contact(sample(kit => standingLoaf(kit, id, 0, 1, 4)))
    contact(sample(kit => bakedDisplay(kit, id, 0, 1, 0, { angle: Math.PI / 2, tilt: Math.atan(.22) })), .22)
  }
})
