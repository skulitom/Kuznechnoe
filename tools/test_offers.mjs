import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { choose, focusPosition } from '../src/offers.js'
import { warePosition } from '../src/wares.js'

test('only the point of the winning action is projected, using its actual height', () => {
  const seat = { kind: 'seat', off: .12, at: { x: 3, y: 16, z: 2 } }
  const plant = { kind: 'plant', off: .01, at: { x: 4, y: 15.5, z: 1 } }
  const selected = choose([() => seat, () => plant])
  const project = (x, y, z) => {
    assert.deepEqual([x, y, z], [4, 15.5, 1])
    return [159.6, 89.1, .95]
  }
  assert.deepEqual(focusPosition(selected, project, 390, 844), [160, 89])
  assert.equal(focusPosition(null, project, 390, 844), undefined)
  assert.equal(focusPosition({ kind: 'seat', at: null }, project, 390, 844), undefined)
})

test('a target behind the camera, clipped or beyond the screen leaves no ring', () => {
  for (const point of [[150, 95, 1.05], [150, 95, -2], [5, 100, .5], [391, 90, .5], [90, 835, .5], [90, -3, .5]]) {
    assert.equal(focusPosition({ at: {} }, () => point, 390, 844), undefined)
  }
})

test('the ring follows the actual product on a rotated shop shelf', () => {
  const parent = new T.Group()
  parent.position.set(20, 12, -5)
  parent.rotation.y = Math.PI / 2
  parent.updateMatrixWorld()
  const ware = { x: 2, y: 1.25, z: -3 }
  const at = warePosition({ ware, shop: { parent } })
  assert.ok(at.distanceTo(new T.Vector3(17, 13.25, -7)) < 1e-8)
  assert.deepEqual(ware, { x: 2, y: 1.25, z: -3 })
})
