import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { hospital } from '../src/hospital.js'
import { bay, bays, front, groundFloor, hospitalId, storey } from '../src/hospitalPlan.js'

const rear = [], braces = []
class Batch {
  face() {}
  finish() { return { material: { userData: {} }, geometry: { setAttribute() {} } } }
}
hospital({
  data: { buildings: [[hospitalId]] }, Batch, H: () => groundFloor - 2,
  plants: { grass: [], flowers: [], trees: [], shrubs: [] },
  tops: { face() {}, roof: { sheet() {}, awning() {} } }, asphalt: { vertices: [], uv: [], colours: [], index: [] }, solid: new Batch(),
  surface() {}, cable() {},
  frame: (x, y, z, angle) => ({
    box: (...args) => { if (angle === front.a + Math.PI) rear.push(args) },
    lamp() {},
    local: (u, h, d) => Object.assign(new Vector3(u, h, d), { angle }),
  }),
  rod: (a, b) => { if (a.angle === front.a + Math.PI) braces.push([a, b]) },
})

test('rear ward fanlights alternate with nine-pane stair windows above the cellar', () => {
  const posts = rear.filter(([, , d, w, h]) => d < -.08 && w < .3 && h > 1)
  let towers = 0
  for (let i = 0; i < bays; i++) {
    const x = (i + .5) * bay
    const uprights = posts.filter(([u]) => Math.abs(u - x) < 1)
    if (uprights.length === 4) {
      towers++
      const crossbars = rear.filter(([u, , d, w, h]) => Math.abs(u - x) < .01 && w >= 1.69 && h < .06 && d < -.08)
      assert.equal(crossbars.length, 4)
    } else {
      assert.equal(uprights.length, 2)
      assert.ok(Math.abs(uprights[1][1] - uprights[0][1] - storey) < 1e-6)
    }
  }
  assert.equal(towers, 4)
})

test('both rear hood braces sit on steel returns outside the service opening', () => {
  const supports = braces.filter(([a, b]) => b.z - a.z > .8)
  assert.equal(supports.length, 2)
  for (const point of supports.flat()) {
    assert.ok(Math.abs(point.x - 19.5 * bay) > .55)
    assert.ok(rear.some(([x, y, z, w, h, d]) =>
      Math.abs(x - point.x) <= w / 2 && Math.abs(y - point.y) <= h / 2 && Math.abs(z - point.z) <= d / 2))
  }
})
